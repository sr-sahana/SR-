-- =============================================================================
-- Migration 0004: Razorpay Payment Gateway Integration
-- Adds payment session tracking, gateway metadata columns on payments,
-- fixes unassigned record variables in place_order, and adds a service_role-only
-- transactional order placement RPC for verified Razorpay payments.
-- =============================================================================

-- 1. Extend public.payments with gateway verification metadata (idempotent)
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS gateway_signature text,
  ADD COLUMN IF NOT EXISTS gateway_method text,
  ADD COLUMN IF NOT EXISTS gateway_metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_payments_gateway_order_id
  ON public.payments (gateway_order_id)
  WHERE gateway_order_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_payments_gateway_payment_id
  ON public.payments (gateway_payment_id)
  WHERE gateway_payment_id IS NOT NULL;

-- 2. Server-side Razorpay Payment Sessions (for intent tracking & webhook recovery)
CREATE TABLE IF NOT EXISTS public.payment_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  gateway text NOT NULL DEFAULT 'razorpay' CHECK (gateway IN ('razorpay')),
  gateway_order_id text NOT NULL UNIQUE,
  gateway_payment_id text,
  amount_paise bigint NOT NULL CHECK (amount_paise > 0),
  amount_inr numeric(10,2) NOT NULL CHECK (amount_inr > 0),
  currency text NOT NULL DEFAULT 'INR',
  receipt text NOT NULL,
  checkout_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'paid', 'failed', 'expired')),
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  error_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payment_sessions_user_id ON public.payment_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_payment_sessions_gateway_payment_id
  ON public.payment_sessions (gateway_payment_id)
  WHERE gateway_payment_id IS NOT NULL;

ALTER TABLE public.payment_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "payment_sessions_select_own_or_admin" ON public.payment_sessions;
CREATE POLICY "payment_sessions_select_own_or_admin" ON public.payment_sessions
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "payment_sessions_admin_all" ON public.payment_sessions;
CREATE POLICY "payment_sessions_admin_all" ON public.payment_sessions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 3. Patch public.place_order so unassigned v_coupon / v_tax records never raise errors
CREATE OR REPLACE FUNCTION public.place_order(
  p_items jsonb,
  p_shipping_address jsonb,
  p_billing_address jsonb DEFAULT NULL,
  p_shipping_method_id uuid DEFAULT NULL,
  p_coupon_code text DEFAULT NULL,
  p_payment_method text DEFAULT 'cod',
  p_customer_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_profile record;
  v_item jsonb;
  v_variant_id uuid;
  v_qty integer;
  v_variant record;
  v_subtotal numeric(10,2) := 0;
  v_discount numeric(10,2) := 0;
  v_shipping_charge numeric(10,2) := 0;
  v_shipping record;
  v_coupon record;
  v_coupon_id uuid := NULL;
  v_coupon_code text := NULL;
  v_tax record;
  v_tax_found boolean := false;
  v_tax_enabled boolean := false;
  v_tax_inclusive boolean := true;
  v_default_gst_rate numeric(5,2) := 0;
  v_origin_state text := 'Karnataka';
  v_invoice_prefix text := 'SR-INV-';
  v_receipt_prefix text := 'SR-RCP-';
  v_tax_snapshot jsonb := '{}'::jsonb;
  v_taxable numeric(10,2) := 0;
  v_cgst numeric(10,2) := 0;
  v_sgst numeric(10,2) := 0;
  v_igst numeric(10,2) := 0;
  v_tax_total numeric(10,2) := 0;
  v_total numeric(10,2) := 0;
  v_same_state boolean := true;
  v_dest_state text;
  v_order_id uuid;
  v_order_number text;
  v_invoice_number text;
  v_order_status text := 'pending';
  v_payment_status text := 'cod_pending';
  v_is_simulated boolean := false;
  v_gateway_payment_id text := NULL;
  v_paid_at timestamptz := NULL;
  v_unit_price numeric(10,2);
  v_mrp_snapshot numeric(10,2);
  v_line_total numeric(10,2);
  v_item_tax_rate numeric(5,2);
  v_item_tax_amount numeric(10,2);
  v_new_stock integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Please sign in to place an order.';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_user_id;
  IF NOT FOUND OR NOT v_profile.is_active THEN
    RAISE EXCEPTION 'Your customer account is inactive or unavailable.';
  END IF;

  IF p_payment_method NOT IN (
    'cod', 'simulated_upi', 'simulated_gpay', 'simulated_phonepe',
    'simulated_card', 'simulated_netbanking'
  ) THEN
    RAISE EXCEPTION 'Selected payment method is not supported in this environment.';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Your bag is empty.';
  END IF;

  IF p_shipping_address IS NULL OR COALESCE(TRIM(p_shipping_address ->> 'address_line1'), '') = ''
     OR COALESCE(TRIM(p_shipping_address ->> 'city'), '') = ''
     OR COALESCE(TRIM(p_shipping_address ->> 'state'), '') = ''
     OR COALESCE(TRIM(p_shipping_address ->> 'postal_code'), '') = '' THEN
    RAISE EXCEPTION 'Please provide a complete shipping address.';
  END IF;

  -- Lock variants and calculate authoritative subtotal
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_variant_id := (v_item ->> 'variant_id')::uuid;
    v_qty := COALESCE((v_item ->> 'quantity')::integer, 0);
    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Invalid quantity specified.';
    END IF;

    SELECT pv.*, p.name AS product_name, p.selling_price, p.mrp_price, p.hsn_code,
           p.tax_rate_override, p.status AS product_status
    INTO v_variant
    FROM public.product_variants pv
    JOIN public.products p ON p.id = pv.product_id
    WHERE pv.id = v_variant_id
    FOR UPDATE OF pv;

    IF NOT FOUND OR NOT v_variant.is_active OR v_variant.product_status <> 'active' THEN
      RAISE EXCEPTION 'One or more selected items are no longer available.';
    END IF;

    IF v_variant.stock_quantity < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for % (SKU: %, available: %).', v_variant.product_name, v_variant.sku, v_variant.stock_quantity;
    END IF;

    v_unit_price := COALESCE(v_variant.price_override, v_variant.selling_price);
    v_subtotal := v_subtotal + ROUND(v_unit_price * v_qty, 2);
  END LOOP;

  -- Coupon validation & increment
  IF p_coupon_code IS NOT NULL AND TRIM(p_coupon_code) <> '' THEN
    SELECT * INTO v_coupon
    FROM public.coupons
    WHERE UPPER(code) = UPPER(TRIM(p_coupon_code))
      AND is_active = true
      AND now() BETWEEN valid_from AND valid_until
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Coupon code is invalid or expired.';
    END IF;

    IF v_coupon.usage_limit IS NOT NULL AND v_coupon.used_count >= v_coupon.usage_limit THEN
      RAISE EXCEPTION 'This coupon has reached its usage limit.';
    END IF;

    IF v_subtotal < v_coupon.min_order_amount THEN
      RAISE EXCEPTION 'Minimum order amount of INR % required for coupon %.', v_coupon.min_order_amount, v_coupon.code;
    END IF;

    IF v_coupon.discount_type = 'percentage' THEN
      v_discount := ROUND((v_subtotal * v_coupon.discount_value) / 100.0, 2);
      IF v_coupon.max_discount_amount IS NOT NULL AND v_discount > v_coupon.max_discount_amount THEN
        v_discount := v_coupon.max_discount_amount;
      END IF;
    ELSE
      v_discount := v_coupon.discount_value;
    END IF;

    IF v_discount > v_subtotal THEN
      v_discount := v_subtotal;
    END IF;

    v_coupon_id := v_coupon.id;
    v_coupon_code := v_coupon.code;

    UPDATE public.coupons
    SET used_count = used_count + 1
    WHERE id = v_coupon_id;
  END IF;

  v_taxable := GREATEST(0, v_subtotal - v_discount);

  -- Shipping validation
  IF p_shipping_method_id IS NULL THEN
    SELECT * INTO v_shipping
    FROM public.shipping_methods
    WHERE is_active = true
    ORDER BY charge ASC
    LIMIT 1;
  ELSE
    SELECT * INTO v_shipping
    FROM public.shipping_methods
    WHERE id = p_shipping_method_id AND is_active = true;
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No active shipping method found.';
  END IF;

  IF v_shipping.free_above_amount IS NOT NULL AND v_taxable >= v_shipping.free_above_amount THEN
    v_shipping_charge := 0;
  ELSE
    v_shipping_charge := v_shipping.charge;
  END IF;

  -- Tax calculation (safe scalar extraction)
  v_dest_state := COALESCE(p_shipping_address ->> 'state', 'Karnataka');
  SELECT * INTO v_tax FROM public.tax_settings LIMIT 1;
  IF FOUND THEN
    v_tax_found := true;
    v_tax_enabled := COALESCE(v_tax.is_gst_enabled, false);
    v_tax_inclusive := COALESCE(v_tax.tax_inclusive_pricing, true);
    v_default_gst_rate := COALESCE(v_tax.default_gst_rate, 0);
    v_origin_state := COALESCE(v_tax.origin_state, 'Karnataka');
    v_invoice_prefix := COALESCE(v_tax.invoice_prefix, 'SR-INV-');
    v_receipt_prefix := COALESCE(v_tax.receipt_prefix, 'SR-RCP-');
    v_tax_snapshot := jsonb_build_object(
      'is_gst_enabled', v_tax.is_gst_enabled,
      'gstin', v_tax.gstin,
      'legal_business_name', v_tax.legal_business_name,
      'origin_state', v_tax.origin_state,
      'default_gst_rate', v_tax.default_gst_rate,
      'tax_inclusive_pricing', v_tax.tax_inclusive_pricing,
      'receipt_footer_note', v_tax.receipt_footer_note
    );
  END IF;

  IF v_tax_found AND v_tax_enabled AND v_default_gst_rate > 0 THEN
    v_same_state := LOWER(TRIM(v_dest_state)) = LOWER(TRIM(v_origin_state));

    IF v_tax_inclusive THEN
      v_tax_total := ROUND(v_taxable - (v_taxable / (1 + (v_default_gst_rate / 100.0))), 2);
    ELSE
      v_tax_total := ROUND(v_taxable * (v_default_gst_rate / 100.0), 2);
    END IF;

    IF v_same_state THEN
      v_cgst := ROUND(v_tax_total / 2.0, 2);
      v_sgst := v_tax_total - v_cgst;
    ELSE
      v_igst := v_tax_total;
    END IF;
  END IF;

  IF v_tax_found AND v_tax_enabled AND NOT v_tax_inclusive THEN
    v_total := ROUND(v_taxable + v_shipping_charge + v_tax_total, 2);
  ELSE
    v_total := ROUND(v_taxable + v_shipping_charge, 2);
  END IF;

  -- Payment state
  IF p_payment_method = 'cod' THEN
    v_order_status := 'pending';
    v_payment_status := 'cod_pending';
    v_is_simulated := false;
  ELSE
    v_order_status := 'confirmed';
    v_payment_status := 'paid';
    v_is_simulated := true;
    v_gateway_payment_id := 'SIM-' || UPPER(SUBSTR(REPLACE(gen_random_uuid()::text, '-', ''), 1, 10));
    v_paid_at := now();
  END IF;

  v_order_number := 'SR-' || TO_CHAR(now(), 'YYYYMMDD') || '-' || UPPER(SUBSTR(REPLACE(gen_random_uuid()::text, '-', ''), 1, 6));
  IF v_tax_found AND v_tax_enabled THEN
    v_invoice_number := v_invoice_prefix || UPPER(SUBSTR(REPLACE(gen_random_uuid()::text, '-', ''), 1, 8));
  ELSE
    v_invoice_number := v_receipt_prefix || UPPER(SUBSTR(REPLACE(gen_random_uuid()::text, '-', ''), 1, 8));
  END IF;

  INSERT INTO public.orders (
    order_number, user_id, shipping_address_snapshot, billing_address_snapshot,
    shipping_method_id, shipping_method_name, coupon_id, coupon_code,
    subtotal, discount_amount, shipping_charge,
    cgst_amount, sgst_amount, igst_amount, tax_amount,
    tax_snapshot, is_gst_invoice, invoice_number, total_amount,
    order_status, customer_notes
  ) VALUES (
    v_order_number,
    v_user_id,
    p_shipping_address,
    COALESCE(p_billing_address, p_shipping_address),
    v_shipping.id,
    v_shipping.name,
    v_coupon_id,
    v_coupon_code,
    v_subtotal,
    v_discount,
    v_shipping_charge,
    v_cgst,
    v_sgst,
    v_igst,
    v_tax_total,
    v_tax_snapshot,
    v_tax_enabled,
    v_invoice_number,
    v_total,
    v_order_status,
    NULLIF(TRIM(COALESCE(p_customer_notes, '')), '')
  )
  RETURNING id INTO v_order_id;

  -- Insert order items, decrement stock, record inventory movements
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_variant_id := (v_item ->> 'variant_id')::uuid;
    v_qty := (v_item ->> 'quantity')::integer;

    SELECT pv.*, p.id AS prod_id, p.name AS product_name, p.selling_price, p.mrp_price,
           p.hsn_code, p.tax_rate_override,
           bl.name AS brand_line_name, sup.name AS supplier_name,
           s.label AS size_label, s.code AS size_code, c.name AS colour_name
    INTO v_variant
    FROM public.product_variants pv
    JOIN public.products p ON p.id = pv.product_id
    LEFT JOIN public.brand_lines bl ON bl.id = p.brand_line_id
    LEFT JOIN public.suppliers sup ON sup.id = p.supplier_id
    JOIN public.sizes s ON s.id = pv.size_id
    JOIN public.colours c ON c.id = pv.colour_id
    WHERE pv.id = v_variant_id;

    v_unit_price := COALESCE(v_variant.price_override, v_variant.selling_price);
    v_mrp_snapshot := COALESCE(v_variant.mrp_override, v_variant.mrp_price);
    v_line_total := ROUND(v_unit_price * v_qty, 2);

    IF v_tax_found AND v_tax_enabled THEN
      v_item_tax_rate := COALESCE(v_variant.tax_rate_override, v_default_gst_rate, 0);
      IF v_tax_inclusive THEN
        v_item_tax_amount := ROUND(v_line_total - (v_line_total / (1 + (v_item_tax_rate / 100.0))), 2);
      ELSE
        v_item_tax_amount := ROUND(v_line_total * (v_item_tax_rate / 100.0), 2);
      END IF;
    ELSE
      v_item_tax_rate := 0;
      v_item_tax_amount := 0;
    END IF;

    INSERT INTO public.order_items (
      order_id, product_id, variant_id, product_name, brand_line_name,
      supplier_name_snapshot, sku, hsn_code_snapshot, size_label, colour_name,
      mrp_price_snapshot, unit_price, tax_rate_snapshot, tax_amount_snapshot,
      quantity, line_total
    ) VALUES (
      v_order_id, v_variant.prod_id, v_variant.id, v_variant.product_name, v_variant.brand_line_name,
      v_variant.supplier_name, v_variant.sku, v_variant.hsn_code,
      COALESCE(v_variant.size_code, v_variant.size_label), v_variant.colour_name,
      v_mrp_snapshot, v_unit_price, v_item_tax_rate, v_item_tax_amount,
      v_qty, v_line_total
    );

    v_new_stock := v_variant.stock_quantity - v_qty;
    UPDATE public.product_variants
    SET stock_quantity = v_new_stock
    WHERE id = v_variant.id;

    INSERT INTO public.inventory_movements (
      variant_id, movement_type, quantity_change, previous_stock, new_stock,
      reference_order_id, reason, performed_by
    ) VALUES (
      v_variant.id, 'order_deduction', -v_qty, v_variant.stock_quantity, v_new_stock,
      v_order_id, 'Customer order ' || v_order_number, v_user_id
    );

    IF v_new_stock <= v_variant.low_stock_threshold THEN
      INSERT INTO public.admin_notifications (type, title, message, entity_type, entity_id)
      VALUES (
        'low_stock',
        'Low Stock Alert: ' || v_variant.product_name,
        format('SKU %s dropped to %s units after order %s.', v_variant.sku, v_new_stock, v_order_number),
        'product_variant',
        v_variant.id::text
      );
    END IF;
  END LOOP;

  -- Record payment
  INSERT INTO public.payments (
    order_id, payment_method, is_simulated, gateway_payment_id,
    amount, currency, status, paid_at
  ) VALUES (
    v_order_id, p_payment_method, v_is_simulated, v_gateway_payment_id,
    v_total, 'INR', v_payment_status, v_paid_at
  );

  -- Clear authenticated user's persisted cart items
  DELETE FROM public.cart_items ci
  USING public.carts c
  WHERE ci.cart_id = c.id AND c.user_id = v_user_id;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'total_amount', v_total,
    'order_status', v_order_status,
    'payment_status', v_payment_status,
    'is_simulated', v_is_simulated
  );
END;
$$;

-- 4. Trusted Server-Only RPC for Verified Razorpay Orders
-- Executed strictly by the Express backend using SUPABASE_SERVICE_ROLE_KEY after
-- HMAC-SHA256 signature verification and Razorpay API payment status confirmation.
CREATE OR REPLACE FUNCTION public.place_razorpay_order(
  p_user_id uuid,
  p_items jsonb,
  p_shipping_address jsonb,
  p_billing_address jsonb DEFAULT NULL,
  p_shipping_method_id uuid DEFAULT NULL,
  p_coupon_code text DEFAULT NULL,
  p_customer_notes text DEFAULT NULL,
  p_gateway_order_id text DEFAULT NULL,
  p_gateway_payment_id text DEFAULT NULL,
  p_gateway_signature text DEFAULT NULL,
  p_paid_amount_paise bigint DEFAULT 0,
  p_gateway_method text DEFAULT NULL,
  p_gateway_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile record;
  v_existing record;
  v_item jsonb;
  v_variant_id uuid;
  v_qty integer;
  v_variant record;
  v_subtotal numeric(10,2) := 0;
  v_discount numeric(10,2) := 0;
  v_shipping_charge numeric(10,2) := 0;
  v_shipping record;
  v_coupon record;
  v_coupon_id uuid := NULL;
  v_coupon_code text := NULL;
  v_tax record;
  v_tax_found boolean := false;
  v_tax_enabled boolean := false;
  v_tax_inclusive boolean := true;
  v_default_gst_rate numeric(5,2) := 0;
  v_origin_state text := 'Karnataka';
  v_invoice_prefix text := 'SR-INV-';
  v_receipt_prefix text := 'SR-RCP-';
  v_tax_snapshot jsonb := '{}'::jsonb;
  v_taxable numeric(10,2) := 0;
  v_cgst numeric(10,2) := 0;
  v_sgst numeric(10,2) := 0;
  v_igst numeric(10,2) := 0;
  v_tax_total numeric(10,2) := 0;
  v_total numeric(10,2) := 0;
  v_expected_paise bigint := 0;
  v_same_state boolean := true;
  v_dest_state text;
  v_order_id uuid;
  v_order_number text;
  v_invoice_number text;
  v_unit_price numeric(10,2);
  v_mrp_snapshot numeric(10,2);
  v_line_total numeric(10,2);
  v_item_tax_rate numeric(5,2);
  v_item_tax_amount numeric(10,2);
  v_new_stock integer;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'Authenticated user ID is required.';
  END IF;

  IF COALESCE(TRIM(p_gateway_order_id), '') = '' OR COALESCE(TRIM(p_gateway_payment_id), '') = '' THEN
    RAISE EXCEPTION 'Verified Razorpay order ID and payment ID are required.';
  END IF;

  -- Idempotency: return existing order if this Razorpay payment/order was already recorded
  SELECT o.id AS order_id, o.order_number, o.total_amount, o.order_status,
         p.status AS payment_status, p.is_simulated, p.gateway_order_id, p.gateway_payment_id
  INTO v_existing
  FROM public.payments p
  JOIN public.orders o ON o.id = p.order_id
  WHERE p.gateway_payment_id = p_gateway_payment_id
     OR (p.gateway_order_id = p_gateway_order_id AND p.status = 'paid')
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'order_id', v_existing.order_id,
      'order_number', v_existing.order_number,
      'total_amount', v_existing.total_amount,
      'order_status', v_existing.order_status,
      'payment_status', v_existing.payment_status,
      'is_simulated', v_existing.is_simulated,
      'gateway_order_id', v_existing.gateway_order_id,
      'gateway_payment_id', v_existing.gateway_payment_id,
      'already_processed', true
    );
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = p_user_id;
  IF NOT FOUND OR NOT v_profile.is_active THEN
    RAISE EXCEPTION 'Customer account is inactive or unavailable.';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Your bag is empty.';
  END IF;

  IF p_shipping_address IS NULL OR COALESCE(TRIM(p_shipping_address ->> 'address_line1'), '') = ''
     OR COALESCE(TRIM(p_shipping_address ->> 'city'), '') = ''
     OR COALESCE(TRIM(p_shipping_address ->> 'state'), '') = ''
     OR COALESCE(TRIM(p_shipping_address ->> 'postal_code'), '') = '' THEN
    RAISE EXCEPTION 'Please provide a complete shipping address.';
  END IF;

  -- Lock variants and compute authoritative subtotal
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_variant_id := (v_item ->> 'variant_id')::uuid;
    v_qty := COALESCE((v_item ->> 'quantity')::integer, 0);
    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Invalid quantity specified.';
    END IF;

    SELECT pv.*, p.name AS product_name, p.selling_price, p.mrp_price, p.hsn_code,
           p.tax_rate_override, p.status AS product_status
    INTO v_variant
    FROM public.product_variants pv
    JOIN public.products p ON p.id = pv.product_id
    WHERE pv.id = v_variant_id
    FOR UPDATE OF pv;

    IF NOT FOUND OR NOT v_variant.is_active OR v_variant.product_status <> 'active' THEN
      RAISE EXCEPTION 'One or more selected items are no longer available.';
    END IF;

    IF v_variant.stock_quantity < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for % (SKU: %, available: %).', v_variant.product_name, v_variant.sku, v_variant.stock_quantity;
    END IF;

    v_unit_price := COALESCE(v_variant.price_override, v_variant.selling_price);
    v_subtotal := v_subtotal + ROUND(v_unit_price * v_qty, 2);
  END LOOP;

  -- Coupon validation & increment
  IF p_coupon_code IS NOT NULL AND TRIM(p_coupon_code) <> '' THEN
    SELECT * INTO v_coupon
    FROM public.coupons
    WHERE UPPER(code) = UPPER(TRIM(p_coupon_code))
      AND is_active = true
      AND now() BETWEEN valid_from AND valid_until
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Coupon code is invalid or expired.';
    END IF;

    IF v_coupon.usage_limit IS NOT NULL AND v_coupon.used_count >= v_coupon.usage_limit THEN
      RAISE EXCEPTION 'This coupon has reached its usage limit.';
    END IF;

    IF v_subtotal < v_coupon.min_order_amount THEN
      RAISE EXCEPTION 'Minimum order amount of INR % required for coupon %.', v_coupon.min_order_amount, v_coupon.code;
    END IF;

    IF v_coupon.discount_type = 'percentage' THEN
      v_discount := ROUND((v_subtotal * v_coupon.discount_value) / 100.0, 2);
      IF v_coupon.max_discount_amount IS NOT NULL AND v_discount > v_coupon.max_discount_amount THEN
        v_discount := v_coupon.max_discount_amount;
      END IF;
    ELSE
      v_discount := v_coupon.discount_value;
    END IF;

    IF v_discount > v_subtotal THEN
      v_discount := v_subtotal;
    END IF;

    v_coupon_id := v_coupon.id;
    v_coupon_code := v_coupon.code;

    UPDATE public.coupons
    SET used_count = used_count + 1
    WHERE id = v_coupon_id;
  END IF;

  v_taxable := GREATEST(0, v_subtotal - v_discount);

  -- Shipping validation
  IF p_shipping_method_id IS NULL THEN
    SELECT * INTO v_shipping
    FROM public.shipping_methods
    WHERE is_active = true
    ORDER BY charge ASC
    LIMIT 1;
  ELSE
    SELECT * INTO v_shipping
    FROM public.shipping_methods
    WHERE id = p_shipping_method_id AND is_active = true;
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No active shipping method found.';
  END IF;

  IF v_shipping.free_above_amount IS NOT NULL AND v_taxable >= v_shipping.free_above_amount THEN
    v_shipping_charge := 0;
  ELSE
    v_shipping_charge := v_shipping.charge;
  END IF;

  -- Tax calculation (safe scalar extraction)
  v_dest_state := COALESCE(p_shipping_address ->> 'state', 'Karnataka');
  SELECT * INTO v_tax FROM public.tax_settings LIMIT 1;
  IF FOUND THEN
    v_tax_found := true;
    v_tax_enabled := COALESCE(v_tax.is_gst_enabled, false);
    v_tax_inclusive := COALESCE(v_tax.tax_inclusive_pricing, true);
    v_default_gst_rate := COALESCE(v_tax.default_gst_rate, 0);
    v_origin_state := COALESCE(v_tax.origin_state, 'Karnataka');
    v_invoice_prefix := COALESCE(v_tax.invoice_prefix, 'SR-INV-');
    v_receipt_prefix := COALESCE(v_tax.receipt_prefix, 'SR-RCP-');
    v_tax_snapshot := jsonb_build_object(
      'is_gst_enabled', v_tax.is_gst_enabled,
      'gstin', v_tax.gstin,
      'legal_business_name', v_tax.legal_business_name,
      'origin_state', v_tax.origin_state,
      'default_gst_rate', v_tax.default_gst_rate,
      'tax_inclusive_pricing', v_tax.tax_inclusive_pricing,
      'receipt_footer_note', v_tax.receipt_footer_note
    );
  END IF;

  IF v_tax_found AND v_tax_enabled AND v_default_gst_rate > 0 THEN
    v_same_state := LOWER(TRIM(v_dest_state)) = LOWER(TRIM(v_origin_state));

    IF v_tax_inclusive THEN
      v_tax_total := ROUND(v_taxable - (v_taxable / (1 + (v_default_gst_rate / 100.0))), 2);
    ELSE
      v_tax_total := ROUND(v_taxable * (v_default_gst_rate / 100.0), 2);
    END IF;

    IF v_same_state THEN
      v_cgst := ROUND(v_tax_total / 2.0, 2);
      v_sgst := v_tax_total - v_cgst;
    ELSE
      v_igst := v_tax_total;
    END IF;
  END IF;

  IF v_tax_found AND v_tax_enabled AND NOT v_tax_inclusive THEN
    v_total := ROUND(v_taxable + v_shipping_charge + v_tax_total, 2);
  ELSE
    v_total := ROUND(v_taxable + v_shipping_charge, 2);
  END IF;

  v_expected_paise := ROUND(v_total * 100)::bigint;
  IF p_paid_amount_paise IS NULL OR p_paid_amount_paise <> v_expected_paise THEN
    RAISE EXCEPTION 'Paid amount (% paise) does not match authoritative order total (% paise).', COALESCE(p_paid_amount_paise, 0), v_expected_paise;
  END IF;

  v_order_number := 'SR-' || TO_CHAR(now(), 'YYYYMMDD') || '-' || UPPER(SUBSTR(REPLACE(gen_random_uuid()::text, '-', ''), 1, 6));
  IF v_tax_found AND v_tax_enabled THEN
    v_invoice_number := v_invoice_prefix || UPPER(SUBSTR(REPLACE(gen_random_uuid()::text, '-', ''), 1, 8));
  ELSE
    v_invoice_number := v_receipt_prefix || UPPER(SUBSTR(REPLACE(gen_random_uuid()::text, '-', ''), 1, 8));
  END IF;

  INSERT INTO public.orders (
    order_number, user_id, shipping_address_snapshot, billing_address_snapshot,
    shipping_method_id, shipping_method_name, coupon_id, coupon_code,
    subtotal, discount_amount, shipping_charge,
    cgst_amount, sgst_amount, igst_amount, tax_amount,
    tax_snapshot, is_gst_invoice, invoice_number, total_amount,
    order_status, customer_notes
  ) VALUES (
    v_order_number,
    p_user_id,
    p_shipping_address,
    COALESCE(p_billing_address, p_shipping_address),
    v_shipping.id,
    v_shipping.name,
    v_coupon_id,
    v_coupon_code,
    v_subtotal,
    v_discount,
    v_shipping_charge,
    v_cgst,
    v_sgst,
    v_igst,
    v_tax_total,
    v_tax_snapshot,
    v_tax_enabled,
    v_invoice_number,
    v_total,
    'confirmed',
    NULLIF(TRIM(COALESCE(p_customer_notes, '')), '')
  )
  RETURNING id INTO v_order_id;

  -- Insert order items, decrement stock, record inventory movements
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_variant_id := (v_item ->> 'variant_id')::uuid;
    v_qty := (v_item ->> 'quantity')::integer;

    SELECT pv.*, p.id AS prod_id, p.name AS product_name, p.selling_price, p.mrp_price,
           p.hsn_code, p.tax_rate_override,
           bl.name AS brand_line_name, sup.name AS supplier_name,
           s.label AS size_label, s.code AS size_code, c.name AS colour_name
    INTO v_variant
    FROM public.product_variants pv
    JOIN public.products p ON p.id = pv.product_id
    LEFT JOIN public.brand_lines bl ON bl.id = p.brand_line_id
    LEFT JOIN public.suppliers sup ON sup.id = p.supplier_id
    JOIN public.sizes s ON s.id = pv.size_id
    JOIN public.colours c ON c.id = pv.colour_id
    WHERE pv.id = v_variant_id;

    v_unit_price := COALESCE(v_variant.price_override, v_variant.selling_price);
    v_mrp_snapshot := COALESCE(v_variant.mrp_override, v_variant.mrp_price);
    v_line_total := ROUND(v_unit_price * v_qty, 2);

    IF v_tax_found AND v_tax_enabled THEN
      v_item_tax_rate := COALESCE(v_variant.tax_rate_override, v_default_gst_rate, 0);
      IF v_tax_inclusive THEN
        v_item_tax_amount := ROUND(v_line_total - (v_line_total / (1 + (v_item_tax_rate / 100.0))), 2);
      ELSE
        v_item_tax_amount := ROUND(v_line_total * (v_item_tax_rate / 100.0), 2);
      END IF;
    ELSE
      v_item_tax_rate := 0;
      v_item_tax_amount := 0;
    END IF;

    INSERT INTO public.order_items (
      order_id, product_id, variant_id, product_name, brand_line_name,
      supplier_name_snapshot, sku, hsn_code_snapshot, size_label, colour_name,
      mrp_price_snapshot, unit_price, tax_rate_snapshot, tax_amount_snapshot,
      quantity, line_total
    ) VALUES (
      v_order_id, v_variant.prod_id, v_variant.id, v_variant.product_name, v_variant.brand_line_name,
      v_variant.supplier_name, v_variant.sku, v_variant.hsn_code,
      COALESCE(v_variant.size_code, v_variant.size_label), v_variant.colour_name,
      v_mrp_snapshot, v_unit_price, v_item_tax_rate, v_item_tax_amount,
      v_qty, v_line_total
    );

    v_new_stock := v_variant.stock_quantity - v_qty;
    UPDATE public.product_variants
    SET stock_quantity = v_new_stock
    WHERE id = v_variant.id;

    INSERT INTO public.inventory_movements (
      variant_id, movement_type, quantity_change, previous_stock, new_stock,
      reference_order_id, reason, performed_by
    ) VALUES (
      v_variant.id, 'order_deduction', -v_qty, v_variant.stock_quantity, v_new_stock,
      v_order_id, 'Razorpay verified order ' || v_order_number, p_user_id
    );

    IF v_new_stock <= v_variant.low_stock_threshold THEN
      INSERT INTO public.admin_notifications (type, title, message, entity_type, entity_id)
      VALUES (
        'low_stock',
        'Low Stock Alert: ' || v_variant.product_name,
        format('SKU %s dropped to %s units after order %s.', v_variant.sku, v_new_stock, v_order_number),
        'product_variant',
        v_variant.id::text
      );
    END IF;
  END LOOP;

  -- Record verified Razorpay payment (non-simulated)
  INSERT INTO public.payments (
    order_id, payment_method, is_simulated,
    gateway_order_id, gateway_payment_id, gateway_signature,
    gateway_method, gateway_metadata,
    amount, currency, status, paid_at
  ) VALUES (
    v_order_id, 'razorpay', false,
    p_gateway_order_id, p_gateway_payment_id, p_gateway_signature,
    NULLIF(TRIM(COALESCE(p_gateway_method, '')), ''), COALESCE(p_gateway_metadata, '{}'::jsonb),
    v_total, 'INR', 'paid', now()
  );

  -- Notify admin of new verified paid order
  INSERT INTO public.admin_notifications (type, title, message, entity_type, entity_id)
  VALUES (
    'new_order',
    'New Paid Order: ' || v_order_number,
    format('Razorpay payment %s verified for INR %s.', p_gateway_payment_id, v_total),
    'order',
    v_order_id::text
  );

  -- Mark matching payment_session as paid
  UPDATE public.payment_sessions
  SET status = 'paid',
      gateway_payment_id = p_gateway_payment_id,
      order_id = v_order_id,
      updated_at = now()
  WHERE gateway_order_id = p_gateway_order_id;

  -- Clear authenticated user's persisted cart items
  DELETE FROM public.cart_items ci
  USING public.carts c
  WHERE ci.cart_id = c.id AND c.user_id = p_user_id;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'total_amount', v_total,
    'order_status', 'confirmed',
    'payment_status', 'paid',
    'is_simulated', false,
    'gateway_order_id', p_gateway_order_id,
    'gateway_payment_id', p_gateway_payment_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.place_razorpay_order(
  uuid, jsonb, jsonb, jsonb, uuid, text, text, text, text, text, bigint, text, jsonb
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.place_razorpay_order(
  uuid, jsonb, jsonb, jsonb, uuid, text, text, text, text, text, bigint, text, jsonb
) TO service_role;
