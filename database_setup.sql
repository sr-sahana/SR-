-- =============================================================================
-- SR CLOTHING — CONSOLIDATED SUPABASE POSTGRESQL DATABASE SETUP
-- =============================================================================
-- File: database_setup.sql
-- Brand: SR Clothing (Single-Brand Luxury Fashion E-Commerce, India)
-- Target Platform: Supabase (PostgreSQL 15+)
--
-- EXECUTION PATHS & SAFETY WARNING:
--   1. FRESH DATABASE INSTALLATION:
--      Run this entire script in Supabase Dashboard -> SQL Editor -> New query.
--   2. EXISTING DATABASE UPGRADE (e.g. if supabase/migrations/database_setup_fixed.sql
--      was already executed):
--      - DO NOT drop tables or reset the Supabase project.
--      - All CREATE TABLE / CREATE INDEX / CREATE OR REPLACE FUNCTION / ON CONFLICT
--        DO NOTHING statements here are idempotent and preserve existing data.
--      - Review Section 28 (RLS Policies) before re-running if you customized policies
--        in the Dashboard, because DROP POLICY IF EXISTS + CREATE POLICY will sync them.
--      - Never run without taking a Supabase backup/snapshot first.
--   3. NEVER invent GSTIN numbers, tax rates, or fake customers/orders/reviews.
-- =============================================================================


-- =============================================================================
-- SECTION 1: HEADER, PREREQUISITES & EXECUTION NOTES
-- =============================================================================
-- Prerequisites:
--   - Hosted Supabase project with PostgreSQL 15+ and Supabase Auth enabled.
--   - Storage enabled for public buckets ('product-media', 'site-assets').


-- =============================================================================
-- SECTION 2: EXTENSIONS & POSTGRESQL CAPABILITIES
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;


-- =============================================================================
-- SECTION 3: IDENTITY & PROFILES
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  email text NOT NULL,
  phone text,
  avatar_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);


-- =============================================================================
-- SECTION 4: ADMIN ROLES & GRANULAR STAFF PERMISSION DEFINITIONS
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'customer'
    CHECK (role IN ('customer', 'staff', 'admin')),
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.staff_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  permission_key text NOT NULL
    CHECK (permission_key IN (
      'view_orders',
      'process_orders',
      'update_packing',
      'update_shipping',
      'view_inventory',
      'assist_customers',
      'view_support'
    )),
  granted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, permission_key)
);


-- =============================================================================
-- SECTION 5: ADMIN NOTIFICATIONS & IMMUTABLE ACTIVITY LOGS
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.staff_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_email text,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('low_stock', 'new_order', 'return_request', 'system')),
  title text NOT NULL,
  message text NOT NULL,
  entity_type text,
  entity_id text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);


-- =============================================================================
-- SECTION 6: BRAND LINES / INTERNAL HOUSE COLLECTIONS
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.brand_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  description text,
  logo_url text,
  storage_path text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);


-- =============================================================================
-- SECTION 7: CATEGORIES & SUBCATEGORIES
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  department text NOT NULL CHECK (department IN ('men', 'women', 'kids', 'unisex')),
  parent_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  description text,
  image_url text,
  storage_path text,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);


-- =============================================================================
-- SECTION 8: SUPPLIERS & DEALERS
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  contact_person text,
  phone text,
  email text,
  address text,
  city text,
  state text,
  gstin text,
  notes text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);


-- =============================================================================
-- SECTION 9: SIZES & COLOURS
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.sizes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  label text NOT NULL,
  department text NOT NULL DEFAULT 'all'
    CHECK (department IN ('men', 'women', 'kids', 'all')),
  measurements jsonb NOT NULL DEFAULT '{}'::jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.colours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  hex_code text NOT NULL CHECK (hex_code ~ '^#[0-9A-Fa-f]{6}$'),
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);


-- =============================================================================
-- SECTION 10: PRODUCTS
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  base_sku text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  brand_line_id uuid REFERENCES public.brand_lines(id) ON DELETE SET NULL,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  supplier_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,
  department text NOT NULL CHECK (department IN ('men', 'women', 'kids', 'unisex')),
  fabric text,
  fit text,
  pattern text,
  care_instructions text,
  size_chart_notes text,
  hsn_code text,
  mrp_price numeric(10,2) CHECK (mrp_price IS NULL OR mrp_price >= 0),
  selling_price numeric(10,2) NOT NULL CHECK (selling_price >= 0),
  tax_rate_override numeric(5,2) CHECK (tax_rate_override IS NULL OR (tax_rate_override >= 0 AND tax_rate_override <= 100)),
  is_featured boolean NOT NULL DEFAULT false,
  is_new_arrival boolean NOT NULL DEFAULT false,
  is_best_seller boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (mrp_price IS NULL OR mrp_price >= selling_price)
);


-- =============================================================================
-- SECTION 11: PRODUCT IMAGES
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  colour_id uuid REFERENCES public.colours(id) ON DELETE SET NULL,
  image_url text NOT NULL,
  storage_path text,
  alt_text text NOT NULL DEFAULT '',
  is_primary boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);


-- =============================================================================
-- SECTION 12: PRODUCT VARIANTS (SIZE x COLOUR MATRIX)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  size_id uuid NOT NULL REFERENCES public.sizes(id) ON DELETE RESTRICT,
  colour_id uuid NOT NULL REFERENCES public.colours(id) ON DELETE RESTRICT,
  sku text NOT NULL UNIQUE,
  mrp_override numeric(10,2) CHECK (mrp_override IS NULL OR mrp_override >= 0),
  price_override numeric(10,2) CHECK (price_override IS NULL OR price_override >= 0),
  stock_quantity integer NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  low_stock_threshold integer NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, size_id, colour_id),
  CHECK (mrp_override IS NULL OR price_override IS NULL OR mrp_override >= price_override)
);


-- =============================================================================
-- SECTION 13: INVENTORY MOVEMENTS & CUSTOMER COMMERCE SUPPORT TABLES
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  supplier_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,
  movement_type text NOT NULL CHECK (movement_type IN (
    'initial_stock',
    'restock',
    'order_deduction',
    'order_cancellation',
    'return_restock',
    'manual_adjustment'
  )),
  quantity_change integer NOT NULL,
  previous_stock integer NOT NULL CHECK (previous_stock >= 0),
  new_stock integer NOT NULL CHECK (new_stock >= 0),
  unit_cost numeric(10,2) CHECK (unit_cost IS NULL OR unit_cost >= 0),
  reference_order_id uuid,
  reason text NOT NULL DEFAULT '',
  performed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text NOT NULL,
  address_line1 text NOT NULL,
  address_line2 text,
  city text NOT NULL,
  state text NOT NULL,
  postal_code text NOT NULL,
  country text NOT NULL DEFAULT 'India',
  address_type text NOT NULL DEFAULT 'home' CHECK (address_type IN ('home', 'work', 'other')),
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.wishlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.wishlist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wishlist_id uuid NOT NULL REFERENCES public.wishlists(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (wishlist_id, product_id)
);

CREATE TABLE IF NOT EXISTS public.carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id uuid NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cart_id, variant_id)
);


-- =============================================================================
-- SECTION 14: COUPONS
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  description text,
  discount_type text NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value numeric(10,2) NOT NULL CHECK (discount_value > 0),
  min_order_amount numeric(10,2) NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
  max_discount_amount numeric(10,2) CHECK (max_discount_amount IS NULL OR max_discount_amount > 0),
  usage_limit integer CHECK (usage_limit IS NULL OR usage_limit > 0),
  used_count integer NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  valid_from timestamptz NOT NULL,
  valid_until timestamptz NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (valid_until > valid_from)
);


-- =============================================================================
-- SECTION 15: SHIPPING METHODS
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.shipping_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  description text,
  charge numeric(10,2) NOT NULL DEFAULT 0 CHECK (charge >= 0),
  free_above_amount numeric(10,2) CHECK (free_above_amount IS NULL OR free_above_amount >= 0),
  estimated_days_min integer CHECK (estimated_days_min IS NULL OR estimated_days_min >= 0),
  estimated_days_max integer CHECK (estimated_days_max IS NULL OR estimated_days_max >= 0),
  serviceable_zones jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);


-- =============================================================================
-- SECTION 16: TAX SETTINGS (CONFIGURABLE GST / CGST / SGST / IGST)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.tax_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  is_gst_enabled boolean NOT NULL DEFAULT false,
  gst_registration_status text NOT NULL DEFAULT 'unconfirmed'
    CHECK (gst_registration_status IN ('unconfirmed', 'registered', 'composition', 'exempt')),
  gstin text,
  legal_business_name text,
  origin_state text NOT NULL DEFAULT 'Karnataka',
  origin_state_code text DEFAULT '29',
  default_gst_rate numeric(5,2) NOT NULL DEFAULT 0 CHECK (default_gst_rate >= 0 AND default_gst_rate <= 100),
  cgst_rate numeric(5,2) NOT NULL DEFAULT 0 CHECK (cgst_rate >= 0 AND cgst_rate <= 100),
  sgst_rate numeric(5,2) NOT NULL DEFAULT 0 CHECK (sgst_rate >= 0 AND sgst_rate <= 100),
  igst_rate numeric(5,2) NOT NULL DEFAULT 0 CHECK (igst_rate >= 0 AND igst_rate <= 100),
  tax_inclusive_pricing boolean NOT NULL DEFAULT true,
  invoice_prefix text NOT NULL DEFAULT 'SR-INV-',
  receipt_prefix text NOT NULL DEFAULT 'SR-RCP-',
  receipt_footer_note text DEFAULT 'Computer-generated document. GST registration subject to business configuration.',
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);


-- =============================================================================
-- SECTION 17: BUSINESS SETTINGS (PUBLIC / PRIVATE SPLIT VIA is_public)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.business_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_public boolean NOT NULL DEFAULT false,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);


-- =============================================================================
-- SECTION 18: WEBSITE CONTENT & BANNERS
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.site_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key text NOT NULL UNIQUE,
  section_type text NOT NULL DEFAULT 'banner'
    CHECK (section_type IN ('announcement', 'hero', 'collection_banner', 'promo_banner', 'story', 'policy', 'other')),
  title text,
  subtitle text,
  body text,
  image_url text,
  storage_path text,
  cta_label text,
  cta_link text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);


-- =============================================================================
-- SECTION 19: ORDERS (IMMUTABLE ADDRESS & TAX SNAPSHOTS)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  shipping_address_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  billing_address_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  shipping_method_id uuid REFERENCES public.shipping_methods(id) ON DELETE SET NULL,
  shipping_method_name text NOT NULL DEFAULT '',
  coupon_id uuid REFERENCES public.coupons(id) ON DELETE SET NULL,
  coupon_code text,
  subtotal numeric(10,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  discount_amount numeric(10,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  shipping_charge numeric(10,2) NOT NULL DEFAULT 0 CHECK (shipping_charge >= 0),
  cgst_amount numeric(10,2) NOT NULL DEFAULT 0 CHECK (cgst_amount >= 0),
  sgst_amount numeric(10,2) NOT NULL DEFAULT 0 CHECK (sgst_amount >= 0),
  igst_amount numeric(10,2) NOT NULL DEFAULT 0 CHECK (igst_amount >= 0),
  tax_amount numeric(10,2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  tax_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_gst_invoice boolean NOT NULL DEFAULT false,
  invoice_number text,
  total_amount numeric(10,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  order_status text NOT NULL DEFAULT 'pending'
    CHECK (order_status IN ('pending', 'confirmed', 'processing', 'packed', 'shipped', 'delivered', 'cancelled', 'returned')),
  packing_status text NOT NULL DEFAULT 'unpacked'
    CHECK (packing_status IN ('unpacked', 'packing', 'packed')),
  shipping_status text NOT NULL DEFAULT 'not_shipped'
    CHECK (shipping_status IN ('not_shipped', 'dispatched', 'in_transit', 'out_for_delivery', 'delivered')),
  tracking_number text,
  courier_name text,
  customer_notes text,
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);


-- =============================================================================
-- SECTION 20: ORDER ITEM SNAPSHOTS (IMMUTABLE LINE RECORDS)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  brand_line_name text,
  supplier_name_snapshot text,
  sku text NOT NULL,
  hsn_code_snapshot text,
  size_label text NOT NULL,
  colour_name text NOT NULL,
  mrp_price_snapshot numeric(10,2),
  unit_price numeric(10,2) NOT NULL CHECK (unit_price >= 0),
  tax_rate_snapshot numeric(5,2) NOT NULL DEFAULT 0,
  tax_amount_snapshot numeric(10,2) NOT NULL DEFAULT 0,
  quantity integer NOT NULL CHECK (quantity > 0),
  line_total numeric(10,2) NOT NULL CHECK (line_total >= 0)
);


-- =============================================================================
-- SECTION 21: PAYMENT RECORDS (COD, SIMULATED TEST, FUTURE GATEWAY)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  payment_method text NOT NULL CHECK (payment_method IN (
    'cod',
    'simulated_upi',
    'simulated_gpay',
    'simulated_phonepe',
    'simulated_card',
    'simulated_netbanking',
    'razorpay'
  )),
  is_simulated boolean NOT NULL DEFAULT false,
  gateway_order_id text,
  gateway_payment_id text,
  amount numeric(10,2) NOT NULL CHECK (amount >= 0),
  currency text NOT NULL DEFAULT 'INR',
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'failed', 'refunded', 'cod_pending', 'cod_collected')),
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);


-- =============================================================================
-- SECTION 22: RETURNS & REVIEWS
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.return_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  order_item_id uuid REFERENCES public.order_items(id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  request_type text NOT NULL CHECK (request_type IN ('return', 'exchange')),
  reason text NOT NULL,
  condition_notes text,
  status text NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'under_review', 'approved', 'rejected', 'completed')),
  admin_notes text,
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title text,
  comment text NOT NULL,
  is_verified_purchase boolean NOT NULL DEFAULT false,
  moderation_status text NOT NULL DEFAULT 'pending'
    CHECK (moderation_status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, user_id)
);


-- =============================================================================
-- SECTION 23: DEFERRED FOREIGN KEYS & CONSTRAINTS
-- =============================================================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_inventory_movements_order'
  ) THEN
    ALTER TABLE public.inventory_movements
      ADD CONSTRAINT fk_inventory_movements_order
      FOREIGN KEY (reference_order_id) REFERENCES public.orders(id) ON DELETE SET NULL;
  END IF;
END $$;


-- =============================================================================
-- SECTION 24: INDEXES
-- =============================================================================

CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles(role);
CREATE INDEX IF NOT EXISTS idx_staff_permissions_user_id ON public.staff_permissions(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON public.staff_activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_read ON public.admin_notifications(is_read, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_categories_department ON public.categories(department);
CREATE INDEX IF NOT EXISTS idx_categories_parent ON public.categories(parent_id);

CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_brand_line ON public.products(brand_line_id);
CREATE INDEX IF NOT EXISTS idx_products_supplier ON public.products(supplier_id);
CREATE INDEX IF NOT EXISTS idx_products_department_status ON public.products(department, status);

CREATE INDEX IF NOT EXISTS idx_product_images_product ON public.product_images(product_id, sort_order);
CREATE UNIQUE INDEX IF NOT EXISTS idx_product_images_one_primary
  ON public.product_images(product_id) WHERE is_primary = true;

CREATE INDEX IF NOT EXISTS idx_variants_product ON public.product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_variants_low_stock ON public.product_variants(stock_quantity) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_inventory_movements_variant ON public.inventory_movements(variant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_user ON public.orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(order_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_order ON public.payments(order_id);
CREATE INDEX IF NOT EXISTS idx_return_requests_order ON public.return_requests(order_id, status);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON public.reviews(product_id, moderation_status);


-- =============================================================================
-- SECTION 25: UPDATED_AT FUNCTIONS & TRIGGERS
-- =============================================================================

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles', 'user_roles', 'brand_lines', 'categories', 'suppliers',
    'sizes', 'colours', 'products', 'product_variants', 'addresses',
    'carts', 'cart_items', 'coupons', 'shipping_methods', 'tax_settings',
    'business_settings', 'site_content', 'orders', 'return_requests'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', t, t);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();',
      t, t
    );
  END LOOP;
END $$;


-- =============================================================================
-- SECTION 26: BUSINESS LOGIC, RBAC & ATOMIC TRANSACTION FUNCTIONS
-- =============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(COALESCE(NEW.email, ''), '@', 1)),
    COALESCE(NEW.email, '')
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = auth.uid()
      AND ur.role = 'admin'
      AND p.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = auth.uid()
      AND ur.role = 'staff'
      AND p.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.has_staff_permission(p_permission text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_admin() OR EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    JOIN public.staff_permissions sp ON sp.user_id = ur.user_id
    WHERE ur.user_id = auth.uid()
      AND ur.role = 'staff'
      AND p.is_active = true
      AND sp.permission_key = p_permission
  );
$$;

CREATE OR REPLACE FUNCTION public.log_admin_activity(
  p_action text,
  p_entity_type text,
  p_entity_id text DEFAULT NULL,
  p_details jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text;
BEGIN
  IF NOT (public.is_admin() OR public.is_staff()) THEN
    RAISE EXCEPTION 'Unauthorized activity log attempt';
  END IF;

  SELECT email INTO v_email FROM public.profiles WHERE id = auth.uid();

  INSERT INTO public.staff_activity_logs (actor_id, actor_email, action, entity_type, entity_id, details)
  VALUES (auth.uid(), v_email, p_action, p_entity_type, p_entity_id, COALESCE(p_details, '{}'::jsonb));
END;
$$;

CREATE OR REPLACE FUNCTION public.set_primary_product_image(
  p_product_id uuid,
  p_image_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin privileges required';
  END IF;

  UPDATE public.product_images
  SET is_primary = false
  WHERE product_id = p_product_id AND is_primary = true;

  UPDATE public.product_images
  SET is_primary = true
  WHERE id = p_image_id AND product_id = p_product_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_adjust_variant_stock(
  p_variant_id uuid,
  p_delta integer,
  p_movement_type text,
  p_reason text DEFAULT '',
  p_supplier_id uuid DEFAULT NULL,
  p_unit_cost numeric DEFAULT NULL
)
RETURNS public.product_variants
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_variant public.product_variants;
  v_product_name text;
  v_new_stock integer;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin privileges required to adjust stock';
  END IF;

  SELECT * INTO v_variant
  FROM public.product_variants
  WHERE id = p_variant_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Variant not found';
  END IF;

  v_new_stock := v_variant.stock_quantity + p_delta;
  IF v_new_stock < 0 THEN
    RAISE EXCEPTION 'Stock cannot become negative (current: %, delta: %)', v_variant.stock_quantity, p_delta;
  END IF;

  UPDATE public.product_variants
  SET stock_quantity = v_new_stock
  WHERE id = p_variant_id
  RETURNING * INTO v_variant;

  INSERT INTO public.inventory_movements (
    variant_id, supplier_id, movement_type, quantity_change,
    previous_stock, new_stock, unit_cost, reason, performed_by
  ) VALUES (
    p_variant_id,
    p_supplier_id,
    p_movement_type,
    p_delta,
    v_variant.stock_quantity - p_delta,
    v_new_stock,
    p_unit_cost,
    COALESCE(p_reason, ''),
    auth.uid()
  );

  IF v_new_stock <= v_variant.low_stock_threshold THEN
    SELECT name INTO v_product_name FROM public.products WHERE id = v_variant.product_id;
    INSERT INTO public.admin_notifications (type, title, message, entity_type, entity_id)
    VALUES (
      'low_stock',
      'Low Stock Alert: ' || COALESCE(v_product_name, v_variant.sku),
      format('SKU %s is at %s units (threshold: %s).', v_variant.sku, v_new_stock, v_variant.low_stock_threshold),
      'product_variant',
      v_variant.id::text
    );
  END IF;

  PERFORM public.log_admin_activity(
    'stock_adjustment',
    'product_variant',
    v_variant.id::text,
    jsonb_build_object(
      'sku', v_variant.sku,
      'delta', p_delta,
      'new_stock', v_new_stock,
      'movement_type', p_movement_type,
      'reason', p_reason
    )
  );

  RETURN v_variant;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_cancel_order(
  p_order_id uuid,
  p_restock boolean DEFAULT true,
  p_reason text DEFAULT 'Cancelled by administrator'
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders;
  v_item record;
  v_variant public.product_variants;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin privileges required to cancel orders';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF v_order.order_status = 'cancelled' THEN
    RETURN v_order;
  END IF;

  UPDATE public.orders
  SET order_status = 'cancelled',
      admin_notes = TRIM(BOTH FROM COALESCE(admin_notes || E'\n', '') || COALESCE(p_reason, ''))
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  IF p_restock THEN
    FOR v_item IN
      SELECT variant_id, quantity FROM public.order_items WHERE order_id = p_order_id AND variant_id IS NOT NULL
    LOOP
      SELECT * INTO v_variant FROM public.product_variants WHERE id = v_item.variant_id FOR UPDATE;
      IF FOUND THEN
        UPDATE public.product_variants
        SET stock_quantity = stock_quantity + v_item.quantity
        WHERE id = v_variant.id;

        INSERT INTO public.inventory_movements (
          variant_id, movement_type, quantity_change,
          previous_stock, new_stock, reference_order_id, reason, performed_by
        ) VALUES (
          v_variant.id,
          'order_cancellation',
          v_item.quantity,
          v_variant.stock_quantity,
          v_variant.stock_quantity + v_item.quantity,
          p_order_id,
          COALESCE(p_reason, 'Order cancellation restock'),
          auth.uid()
        );
      END IF;
    END LOOP;
  END IF;

  PERFORM public.log_admin_activity(
    'order_cancelled',
    'order',
    p_order_id::text,
    jsonb_build_object('order_number', v_order.order_number, 'restocked', p_restock, 'reason', p_reason)
  );

  RETURN v_order;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_on_new_order()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.admin_notifications (type, title, message, entity_type, entity_id)
  VALUES (
    'new_order',
    'New Order ' || NEW.order_number,
    format('Order %s placed for INR %s.', NEW.order_number, NEW.total_amount),
    'order',
    NEW.id::text
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_new_order ON public.orders;
CREATE TRIGGER trg_notify_new_order
  AFTER INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_new_order();

CREATE OR REPLACE FUNCTION public.notify_on_return_request()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.admin_notifications (type, title, message, entity_type, entity_id)
  VALUES (
    'return_request',
    'New ' || INITCAP(NEW.request_type) || ' Request',
    format('A %s request was submitted for order %s.', NEW.request_type, NEW.order_id),
    'return_request',
    NEW.id::text
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_return_request ON public.return_requests;
CREATE TRIGGER trg_notify_return_request
  AFTER INSERT ON public.return_requests
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_return_request();

CREATE OR REPLACE FUNCTION public.preview_checkout_quote(
  p_items jsonb,
  p_shipping_method_id uuid DEFAULT NULL,
  p_coupon_code text DEFAULT NULL,
  p_destination_state text DEFAULT 'Karnataka'
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item jsonb;
  v_variant_id uuid;
  v_qty integer;
  v_variant record;
  v_subtotal numeric(10,2) := 0;
  v_discount numeric(10,2) := 0;
  v_shipping_charge numeric(10,2) := 0;
  v_shipping record;
  v_coupon record;
  v_coupon_message text := NULL;
  v_tax record;
  v_taxable numeric(10,2) := 0;
  v_cgst numeric(10,2) := 0;
  v_sgst numeric(10,2) := 0;
  v_igst numeric(10,2) := 0;
  v_tax_total numeric(10,2) := 0;
  v_total numeric(10,2) := 0;
  v_same_state boolean := true;
  v_item_count integer := 0;
  v_unit_price numeric(10,2);
  v_line_total numeric(10,2);
BEGIN
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cart is empty.';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_variant_id := (v_item ->> 'variant_id')::uuid;
    v_qty := COALESCE((v_item ->> 'quantity')::integer, 0);
    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Invalid item quantity.';
    END IF;

    SELECT pv.id, pv.sku, pv.price_override, pv.stock_quantity, pv.is_active,
           p.name AS product_name, p.selling_price, p.status AS product_status
    INTO v_variant
    FROM public.product_variants pv
    JOIN public.products p ON p.id = pv.product_id
    WHERE pv.id = v_variant_id;

    IF NOT FOUND OR NOT v_variant.is_active OR v_variant.product_status <> 'active' THEN
      RAISE EXCEPTION 'Selected product variant is currently unavailable.';
    END IF;

    IF v_variant.stock_quantity < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for % (SKU: %, available: %).', v_variant.product_name, v_variant.sku, v_variant.stock_quantity;
    END IF;

    v_unit_price := COALESCE(v_variant.price_override, v_variant.selling_price);
    v_line_total := ROUND(v_unit_price * v_qty, 2);
    v_subtotal := v_subtotal + v_line_total;
    v_item_count := v_item_count + v_qty;
  END LOOP;

  IF p_coupon_code IS NOT NULL AND TRIM(p_coupon_code) <> '' THEN
    SELECT * INTO v_coupon
    FROM public.coupons
    WHERE UPPER(code) = UPPER(TRIM(p_coupon_code))
      AND is_active = true
      AND now() BETWEEN valid_from AND valid_until;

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
    v_coupon_message := format('Coupon %s applied.', v_coupon.code);
  END IF;

  v_taxable := GREATEST(0, v_subtotal - v_discount);

  IF p_shipping_method_id IS NOT NULL THEN
    SELECT * INTO v_shipping
    FROM public.shipping_methods
    WHERE id = p_shipping_method_id AND is_active = true;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Selected shipping method is not available.';
    END IF;

    IF v_shipping.free_above_amount IS NOT NULL AND v_taxable >= v_shipping.free_above_amount THEN
      v_shipping_charge := 0;
    ELSE
      v_shipping_charge := v_shipping.charge;
    END IF;
  END IF;

  SELECT * INTO v_tax FROM public.tax_settings LIMIT 1;
  IF FOUND AND v_tax.is_gst_enabled = true AND v_tax.default_gst_rate > 0 THEN
    v_same_state := LOWER(TRIM(COALESCE(p_destination_state, ''))) = LOWER(TRIM(COALESCE(v_tax.origin_state, 'Karnataka')));

    IF v_tax.tax_inclusive_pricing THEN
      v_tax_total := ROUND(v_taxable - (v_taxable / (1 + (v_tax.default_gst_rate / 100.0))), 2);
    ELSE
      v_tax_total := ROUND(v_taxable * (v_tax.default_gst_rate / 100.0), 2);
    END IF;

    IF v_same_state THEN
      v_cgst := ROUND(v_tax_total / 2.0, 2);
      v_sgst := v_tax_total - v_cgst;
    ELSE
      v_igst := v_tax_total;
    END IF;
  END IF;

  IF FOUND AND v_tax.is_gst_enabled = true AND NOT v_tax.tax_inclusive_pricing THEN
    v_total := ROUND(v_taxable + v_shipping_charge + v_tax_total, 2);
  ELSE
    v_total := ROUND(v_taxable + v_shipping_charge, 2);
  END IF;

  RETURN jsonb_build_object(
    'item_count', v_item_count,
    'subtotal', v_subtotal,
    'discount_amount', v_discount,
    'shipping_charge', v_shipping_charge,
    'cgst_amount', v_cgst,
    'sgst_amount', v_sgst,
    'igst_amount', v_igst,
    'tax_amount', v_tax_total,
    'is_gst_enabled', COALESCE(v_tax.is_gst_enabled, false),
    'tax_inclusive_pricing', COALESCE(v_tax.tax_inclusive_pricing, true),
    'total_amount', v_total,
    'coupon_message', v_coupon_message
  );
END;
$$;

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
  v_tax record;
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

    UPDATE public.coupons
    SET used_count = used_count + 1
    WHERE id = v_coupon.id;
  END IF;

  v_taxable := GREATEST(0, v_subtotal - v_discount);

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

  v_dest_state := COALESCE(p_shipping_address ->> 'state', 'Karnataka');
  SELECT * INTO v_tax FROM public.tax_settings LIMIT 1;

  IF FOUND AND v_tax.is_gst_enabled = true AND v_tax.default_gst_rate > 0 THEN
    v_same_state := LOWER(TRIM(v_dest_state)) = LOWER(TRIM(COALESCE(v_tax.origin_state, 'Karnataka')));

    IF v_tax.tax_inclusive_pricing THEN
      v_tax_total := ROUND(v_taxable - (v_taxable / (1 + (v_tax.default_gst_rate / 100.0))), 2);
    ELSE
      v_tax_total := ROUND(v_taxable * (v_tax.default_gst_rate / 100.0), 2);
    END IF;

    IF v_same_state THEN
      v_cgst := ROUND(v_tax_total / 2.0, 2);
      v_sgst := v_tax_total - v_cgst;
    ELSE
      v_igst := v_tax_total;
    END IF;
  END IF;

  IF FOUND AND v_tax.is_gst_enabled = true AND NOT v_tax.tax_inclusive_pricing THEN
    v_total := ROUND(v_taxable + v_shipping_charge + v_tax_total, 2);
  ELSE
    v_total := ROUND(v_taxable + v_shipping_charge, 2);
  END IF;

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
  IF FOUND AND v_tax.is_gst_enabled = true THEN
    v_invoice_number := COALESCE(v_tax.invoice_prefix, 'SR-INV-') || UPPER(SUBSTR(REPLACE(gen_random_uuid()::text, '-', ''), 1, 8));
  ELSE
    v_invoice_number := COALESCE(v_tax.receipt_prefix, 'SR-RCP-') || UPPER(SUBSTR(REPLACE(gen_random_uuid()::text, '-', ''), 1, 8));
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
    v_coupon.id,
    v_coupon.code,
    v_subtotal,
    v_discount,
    v_shipping_charge,
    v_cgst,
    v_sgst,
    v_igst,
    v_tax_total,
    CASE WHEN v_tax.id IS NOT NULL THEN jsonb_build_object(
      'is_gst_enabled', v_tax.is_gst_enabled,
      'gstin', v_tax.gstin,
      'legal_business_name', v_tax.legal_business_name,
      'origin_state', v_tax.origin_state,
      'default_gst_rate', v_tax.default_gst_rate,
      'tax_inclusive_pricing', v_tax.tax_inclusive_pricing,
      'receipt_footer_note', v_tax.receipt_footer_note
    ) ELSE '{}'::jsonb END,
    COALESCE(v_tax.is_gst_enabled, false),
    v_invoice_number,
    v_total,
    v_order_status,
    NULLIF(TRIM(COALESCE(p_customer_notes, '')), '')
  )
  RETURNING id INTO v_order_id;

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

    IF v_tax.id IS NOT NULL AND v_tax.is_gst_enabled = true THEN
      v_item_tax_rate := COALESCE(v_variant.tax_rate_override, v_tax.default_gst_rate, 0);
      IF v_tax.tax_inclusive_pricing THEN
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

  INSERT INTO public.payments (
    order_id, payment_method, is_simulated, gateway_payment_id,
    amount, currency, status, paid_at
  ) VALUES (
    v_order_id, p_payment_method, v_is_simulated, v_gateway_payment_id,
    v_total, 'INR', v_payment_status, v_paid_at
  );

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

CREATE OR REPLACE FUNCTION public.enforce_review_integrity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_verified boolean := false;
BEGIN
  IF NOT public.is_admin() THEN
    NEW.moderation_status := 'pending';
    SELECT EXISTS (
      SELECT 1
      FROM public.orders o
      JOIN public.order_items oi ON oi.order_id = o.id
      WHERE o.user_id = NEW.user_id
        AND o.order_status IN ('confirmed', 'processing', 'packed', 'shipped', 'delivered')
        AND oi.product_id = NEW.product_id
    ) INTO v_verified;
    NEW.is_verified_purchase := v_verified;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_review_integrity ON public.reviews;
CREATE TRIGGER trg_enforce_review_integrity
  BEFORE INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.enforce_review_integrity();


-- =============================================================================
-- SECTION 27: ROW LEVEL SECURITY (RLS) ENABLEMENT
-- =============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sizes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.colours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tax_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.return_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;


-- =============================================================================
-- SECTION 28: ROW LEVEL SECURITY (RLS) POLICIES
-- =============================================================================

DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_admin() OR public.has_staff_permission('assist_customers'));
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());
DROP POLICY IF EXISTS "profiles_admin_all" ON public.profiles;
CREATE POLICY "profiles_admin_all" ON public.profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "user_roles_select_own_or_admin" ON public.user_roles;
CREATE POLICY "user_roles_select_own_or_admin" ON public.user_roles
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "user_roles_admin_all" ON public.user_roles;
CREATE POLICY "user_roles_admin_all" ON public.user_roles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "staff_permissions_select_own_or_admin" ON public.staff_permissions;
CREATE POLICY "staff_permissions_select_own_or_admin" ON public.staff_permissions
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "staff_permissions_admin_all" ON public.staff_permissions;
CREATE POLICY "staff_permissions_admin_all" ON public.staff_permissions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "activity_logs_admin_select" ON public.staff_activity_logs;
CREATE POLICY "activity_logs_admin_select" ON public.staff_activity_logs
  FOR SELECT USING (public.is_admin());
DROP POLICY IF EXISTS "activity_logs_admin_insert" ON public.staff_activity_logs;
CREATE POLICY "activity_logs_admin_insert" ON public.staff_activity_logs
  FOR INSERT WITH CHECK (public.is_admin() OR public.is_staff());

DROP POLICY IF EXISTS "admin_notifications_admin_all" ON public.admin_notifications;
CREATE POLICY "admin_notifications_admin_all" ON public.admin_notifications
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "brand_lines_public_read" ON public.brand_lines;
CREATE POLICY "brand_lines_public_read" ON public.brand_lines
  FOR SELECT USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS "brand_lines_admin_all" ON public.brand_lines;
CREATE POLICY "brand_lines_admin_all" ON public.brand_lines
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "categories_public_read" ON public.categories;
CREATE POLICY "categories_public_read" ON public.categories
  FOR SELECT USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS "categories_admin_all" ON public.categories;
CREATE POLICY "categories_admin_all" ON public.categories
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "suppliers_admin_all" ON public.suppliers;
CREATE POLICY "suppliers_admin_all" ON public.suppliers
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "sizes_public_read" ON public.sizes;
CREATE POLICY "sizes_public_read" ON public.sizes
  FOR SELECT USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS "sizes_admin_all" ON public.sizes;
CREATE POLICY "sizes_admin_all" ON public.sizes
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "colours_public_read" ON public.colours;
CREATE POLICY "colours_public_read" ON public.colours
  FOR SELECT USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS "colours_admin_all" ON public.colours;
CREATE POLICY "colours_admin_all" ON public.colours
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "products_public_read" ON public.products;
CREATE POLICY "products_public_read" ON public.products
  FOR SELECT USING (status = 'active' OR public.is_admin() OR public.has_staff_permission('view_inventory'));
DROP POLICY IF EXISTS "products_admin_all" ON public.products;
CREATE POLICY "products_admin_all" ON public.products
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "product_images_public_read" ON public.product_images;
CREATE POLICY "product_images_public_read" ON public.product_images
  FOR SELECT USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.products p WHERE p.id = product_id AND p.status = 'active'
    )
  );
DROP POLICY IF EXISTS "product_images_admin_all" ON public.product_images;
CREATE POLICY "product_images_admin_all" ON public.product_images
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "product_variants_public_read" ON public.product_variants;
CREATE POLICY "product_variants_public_read" ON public.product_variants
  FOR SELECT USING (
    public.is_admin() OR public.has_staff_permission('view_inventory') OR (
      is_active = true AND EXISTS (
        SELECT 1 FROM public.products p WHERE p.id = product_id AND p.status = 'active'
      )
    )
  );
DROP POLICY IF EXISTS "product_variants_admin_all" ON public.product_variants;
CREATE POLICY "product_variants_admin_all" ON public.product_variants
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "inventory_movements_admin_all" ON public.inventory_movements;
CREATE POLICY "inventory_movements_admin_all" ON public.inventory_movements
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "addresses_own_or_admin" ON public.addresses;
CREATE POLICY "addresses_own_or_admin" ON public.addresses
  FOR ALL USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "wishlists_own_or_admin" ON public.wishlists;
CREATE POLICY "wishlists_own_or_admin" ON public.wishlists
  FOR ALL USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "wishlist_items_own_or_admin" ON public.wishlist_items;
CREATE POLICY "wishlist_items_own_or_admin" ON public.wishlist_items
  FOR ALL USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.wishlists w WHERE w.id = wishlist_id AND w.user_id = auth.uid()
    )
  ) WITH CHECK (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.wishlists w WHERE w.id = wishlist_id AND w.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "carts_own_or_admin" ON public.carts;
CREATE POLICY "carts_own_or_admin" ON public.carts
  FOR ALL USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "cart_items_own_or_admin" ON public.cart_items;
CREATE POLICY "cart_items_own_or_admin" ON public.cart_items
  FOR ALL USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid()
    )
  ) WITH CHECK (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "coupons_admin_all" ON public.coupons;
CREATE POLICY "coupons_admin_all" ON public.coupons
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "coupons_active_read" ON public.coupons;
CREATE POLICY "coupons_active_read" ON public.coupons
  FOR SELECT USING (is_active = true AND now() BETWEEN valid_from AND valid_until);

DROP POLICY IF EXISTS "shipping_methods_public_read" ON public.shipping_methods;
CREATE POLICY "shipping_methods_public_read" ON public.shipping_methods
  FOR SELECT USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS "shipping_methods_admin_all" ON public.shipping_methods;
CREATE POLICY "shipping_methods_admin_all" ON public.shipping_methods
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "tax_settings_admin_all" ON public.tax_settings;
CREATE POLICY "tax_settings_admin_all" ON public.tax_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "business_settings_public_read" ON public.business_settings;
CREATE POLICY "business_settings_public_read" ON public.business_settings
  FOR SELECT USING (is_public = true OR public.is_admin());
DROP POLICY IF EXISTS "business_settings_admin_all" ON public.business_settings;
CREATE POLICY "business_settings_admin_all" ON public.business_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "site_content_public_read" ON public.site_content;
CREATE POLICY "site_content_public_read" ON public.site_content
  FOR SELECT USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS "site_content_admin_all" ON public.site_content;
CREATE POLICY "site_content_admin_all" ON public.site_content
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "orders_select_policy" ON public.orders;
CREATE POLICY "orders_select_policy" ON public.orders
  FOR SELECT USING (
    user_id = auth.uid() OR public.is_admin() OR public.has_staff_permission('view_orders')
  );
DROP POLICY IF EXISTS "orders_admin_all" ON public.orders;
CREATE POLICY "orders_admin_all" ON public.orders
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "order_items_select_policy" ON public.order_items;
CREATE POLICY "order_items_select_policy" ON public.order_items
  FOR SELECT USING (
    public.is_admin()
    OR public.has_staff_permission('view_orders')
    OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid())
  );
DROP POLICY IF EXISTS "order_items_admin_all" ON public.order_items;
CREATE POLICY "order_items_admin_all" ON public.order_items
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "payments_select_policy" ON public.payments;
CREATE POLICY "payments_select_policy" ON public.payments
  FOR SELECT USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid())
  );
DROP POLICY IF EXISTS "payments_admin_all" ON public.payments;
CREATE POLICY "payments_admin_all" ON public.payments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "return_requests_own_or_admin" ON public.return_requests;
CREATE POLICY "return_requests_own_or_admin" ON public.return_requests
  FOR SELECT USING (
    user_id = auth.uid() OR public.is_admin() OR public.has_staff_permission('view_support')
  );
DROP POLICY IF EXISTS "return_requests_customer_insert" ON public.return_requests;
CREATE POLICY "return_requests_customer_insert" ON public.return_requests
  FOR INSERT WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "return_requests_admin_all" ON public.return_requests;
CREATE POLICY "return_requests_admin_all" ON public.return_requests
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "reviews_public_read" ON public.reviews;
CREATE POLICY "reviews_public_read" ON public.reviews
  FOR SELECT USING (moderation_status = 'approved' OR user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "reviews_customer_insert" ON public.reviews;
CREATE POLICY "reviews_customer_insert" ON public.reviews
  FOR INSERT WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "reviews_admin_all" ON public.reviews;
CREATE POLICY "reviews_admin_all" ON public.reviews
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());


-- =============================================================================
-- SECTION 29: STORAGE BUCKETS
-- =============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-media', 'product-media', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('site-assets', 'site-assets', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
ON CONFLICT (id) DO NOTHING;


-- =============================================================================
-- SECTION 30: STORAGE OBJECT POLICIES
-- =============================================================================

DROP POLICY IF EXISTS "Public read product-media and site-assets" ON storage.objects;
CREATE POLICY "Public read product-media and site-assets"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('product-media', 'site-assets'));

DROP POLICY IF EXISTS "Admin upload product-media and site-assets" ON storage.objects;
CREATE POLICY "Admin upload product-media and site-assets"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id IN ('product-media', 'site-assets') AND public.is_admin());

DROP POLICY IF EXISTS "Admin update product-media and site-assets" ON storage.objects;
CREATE POLICY "Admin update product-media and site-assets"
  ON storage.objects FOR UPDATE
  USING (bucket_id IN ('product-media', 'site-assets') AND public.is_admin())
  WITH CHECK (bucket_id IN ('product-media', 'site-assets') AND public.is_admin());

DROP POLICY IF EXISTS "Admin delete product-media and site-assets" ON storage.objects;
CREATE POLICY "Admin delete product-media and site-assets"
  ON storage.objects FOR DELETE
  USING (bucket_id IN ('product-media', 'site-assets') AND public.is_admin());


-- =============================================================================
-- SECTION 31: INITIAL CONFIGURATION & NON-SENSITIVE SEED DATA (IDEMPOTENT)
-- =============================================================================

INSERT INTO public.tax_settings (
  is_gst_enabled, gst_registration_status, origin_state, origin_state_code,
  default_gst_rate, cgst_rate, sgst_rate, igst_rate, tax_inclusive_pricing
)
SELECT false, 'unconfirmed', 'Karnataka', '29', 0, 0, 0, 0, true
WHERE NOT EXISTS (SELECT 1 FROM public.tax_settings);

INSERT INTO public.business_settings (key, value, is_public) VALUES
  ('store_profile', '{"brand_name":"SR Clothing","tagline":"Style beyond seasons.","location":"India","currency":"INR","currency_symbol":"₹","support_email":"","support_phone":"","address":""}'::jsonb, true),
  ('return_policy', '{"returns_enabled":false,"return_window_days":0,"exchange_enabled":false,"condition_requirements":"Pending final SR Clothing policy confirmation.","refund_process":"Pending final SR Clothing policy confirmation."}'::jsonb, true),
  ('social_links', '{"instagram":"","facebook":"","youtube":"","whatsapp":""}'::jsonb, true)
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.brand_lines (name, slug, description, sort_order) VALUES
  ('SR Signature', 'sr-signature', 'Elevated tailoring and luxury modern silhouettes.', 1),
  ('SR Essentials', 'sr-essentials', 'Refined everyday wardrobe foundations.', 2)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.categories (name, slug, department, display_order) VALUES
  ('Men', 'men', 'men', 1),
  ('Women', 'women', 'women', 2),
  ('Kids', 'kids', 'kids', 3)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.categories (name, slug, department, parent_id, display_order)
SELECT v.name, v.slug, v.dept, c.id, v.ord
FROM (VALUES
  ('Men Shirts', 'men-shirts', 'men', 'men', 1),
  ('Men T-Shirts', 'men-t-shirts', 'men', 'men', 2),
  ('Men Trousers', 'men-trousers', 'men', 'men', 3),
  ('Women Dresses', 'women-dresses', 'women', 'women', 1),
  ('Women Kurtis', 'women-kurtis', 'women', 'women', 2),
  ('Women Tops', 'women-tops', 'women', 'women', 3),
  ('Kids Essentials', 'kids-essentials', 'kids', 'kids', 1)
) AS v(name, slug, dept, parent_slug, ord)
JOIN public.categories c ON c.slug = v.parent_slug
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.sizes (code, label, department, sort_order) VALUES
  ('XS', 'Extra Small', 'all', 1),
  ('S', 'Small', 'all', 2),
  ('M', 'Medium', 'all', 3),
  ('L', 'Large', 'all', 4),
  ('XL', 'Extra Large', 'all', 5),
  ('XXL', 'Double Extra Large', 'all', 6),
  ('4Y', '4 Years', 'kids', 7),
  ('6Y', '6 Years', 'kids', 8),
  ('8Y', '8 Years', 'kids', 9)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.colours (name, hex_code, sort_order) VALUES
  ('Onyx Black', '#171717', 1),
  ('Warm Ivory', '#F4F0E9', 2),
  ('Champagne Gold', '#C99A58', 3),
  ('Pure White', '#FFFFFF', 4),
  ('Midnight Navy', '#1B263B', 5),
  ('Charcoal', '#2A2826', 6)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.shipping_methods (name, code, description, charge, estimated_days_min, estimated_days_max, is_active) VALUES
  ('Standard Shipping', 'standard', 'Configurable standard apparel delivery across India.', 0, 4, 7, true),
  ('Express Shipping', 'express', 'Configurable priority delivery.', 0, 1, 3, true)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.site_content (section_key, section_type, title, subtitle, cta_label, cta_link, display_order) VALUES
  ('announcement_bar', 'announcement', 'SR Clothing — Dark Editorial Luxury', 'Refined garments for Men, Women & Kids', 'Explore Collections', '/shop', 1),
  ('hero_main', 'hero', 'STYLE THAT DEFINES YOU.', 'Discover timeless fashion, modern essentials and refined everyday clothing.', 'Shop Collection', '/shop', 2),
  ('brand_story', 'story', 'Modern Tailoring & Quiet Luxury', 'Designed with breathable fabrics, tailored fits, and enduring silhouettes for Men, Women, and Kids.', 'Our Story', '/about', 3)
ON CONFLICT (section_key) DO NOTHING;


-- =============================================================================
-- SECTION 32: MANUAL ADMIN BOOTSTRAP INSTRUCTIONS
-- =============================================================================
-- 1. Create your first user in Supabase Dashboard -> Authentication -> Users.
-- 2. Replace 'admin@srclothing.example' below and run ONLY that UPDATE statement:
--
--   UPDATE public.user_roles
--   SET role = 'admin', updated_at = now()
--   WHERE user_id = (SELECT id FROM auth.users WHERE email = 'admin@srclothing.example');


-- =============================================================================
-- SECTION 33: VERIFICATION QUERIES (RUN IN SUPABASE SQL EDITOR)
-- =============================================================================
-- 1. Check all SR Clothing tables exist:
--   SELECT table_name FROM information_schema.tables
--   WHERE table_schema = 'public' ORDER BY table_name;
--
-- 2. Verify Row Level Security is enabled on every public table:
--   SELECT tablename, rowsecurity FROM pg_tables
--   WHERE schemaname = 'public' ORDER BY tablename;
--
-- 3. Verify Storage buckets:
--   SELECT id, name, public, file_size_limit FROM storage.buckets;
--
-- 4. Verify Admin role assignment:
--   SELECT p.email, ur.role, p.is_active
--   FROM public.profiles p
--   JOIN public.user_roles ur ON ur.user_id = p.id;


-- =============================================================================
-- SECTION 34: MANUAL SUPABASE DASHBOARD CONFIGURATION NOTES
-- =============================================================================
-- - Authentication -> URL Configuration: set Site URL & Redirect URLs for local dev
--   (http://localhost:5173/**) and production domain.
-- - Storage: if SQL bucket insertion was restricted by role, manually create public
--   buckets 'product-media' and 'site-assets' (5 MB limit) in Storage -> New bucket.
-- - Backups: take a manual snapshot before executing upgrade runs against live data.
