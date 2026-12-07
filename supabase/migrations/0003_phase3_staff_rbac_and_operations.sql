-- =============================================================================
-- Migration 0003: Phase 3 — Staff Panel RBAC, Operations, Tasks & Security
-- =============================================================================
-- Safe incremental migration for existing SR Clothing Supabase databases.
-- Preserves all 29 existing tables, seed records, Admin Panel, and Customer flows.
-- Review and run manually in Supabase Dashboard -> SQL Editor.
-- =============================================================================

-- 1. Expand staff_permissions CHECK constraint cleanly (drop old static 7-key check)
DO $$
DECLARE
  v_con record;
BEGIN
  FOR v_con IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.staff_permissions'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%permission_key%'
  LOOP
    EXECUTE format('ALTER TABLE public.staff_permissions DROP CONSTRAINT IF EXISTS %I', v_con.conname);
  END LOOP;
END $$;

-- 2. RBAC Role Templates & Grant/Deny Precedence Tables
CREATE TABLE IF NOT EXISTS public.staff_role_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  is_system boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.staff_role_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.staff_role_templates(id) ON DELETE CASCADE,
  permission_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (template_id, permission_key)
);

CREATE TABLE IF NOT EXISTS public.user_role_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  template_id uuid NOT NULL REFERENCES public.staff_role_templates(id) ON DELETE CASCADE,
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, template_id)
);

CREATE TABLE IF NOT EXISTS public.staff_permission_overrides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  permission_key text NOT NULL,
  effect text NOT NULL CHECK (effect IN ('grant', 'deny')),
  reason text NOT NULL DEFAULT '',
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, permission_key)
);

-- 3. Staff Order Assignments, Shipment Timeline, Tasks, Private Notifications & Support Tickets
CREATE TABLE IF NOT EXISTS public.staff_order_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE,
  staff_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'in_progress', 'completed', 'reassigned')),
  notes text NOT NULL DEFAULT '',
  assigned_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.shipment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  shipping_status text NOT NULL CHECK (shipping_status IN ('not_shipped', 'dispatched', 'in_transit', 'out_for_delivery', 'delivered')),
  courier_name text,
  tracking_number text,
  note text NOT NULL DEFAULT '',
  recorded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.staff_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  instructions text NOT NULL DEFAULT '',
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
  assigned_to uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  related_order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  due_at timestamptz,
  completion_notes text NOT NULL DEFAULT '',
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.staff_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN (
    'order_assigned', 'order_reassigned', 'task_assigned', 'task_deadline',
    'task_completed', 'support_assigned', 'return_assigned', 'low_stock', 'announcement'
  )),
  title text NOT NULL,
  message text NOT NULL,
  entity_type text,
  entity_id text,
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number text NOT NULL UNIQUE,
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  return_request_id uuid REFERENCES public.return_requests(id) ON DELETE SET NULL,
  subject text NOT NULL,
  description text NOT NULL DEFAULT '',
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'awaiting_customer', 'resolved', 'closed')),
  assigned_staff_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  internal_notes text NOT NULL DEFAULT '',
  resolution_summary text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_staff_order_assignments_staff ON public.staff_order_assignments(staff_id, status);
CREATE INDEX IF NOT EXISTS idx_shipment_events_order ON public.shipment_events(order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_staff_tasks_assigned ON public.staff_tasks(assigned_to, status);
CREATE INDEX IF NOT EXISTS idx_staff_notifications_recipient ON public.staff_notifications(recipient_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON public.support_tickets(status, assigned_staff_id, created_at DESC);

-- Attach updated_at triggers
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'staff_role_templates', 'staff_permission_overrides',
    'staff_order_assignments', 'staff_tasks', 'support_tickets'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_trigger WHERE tgname = 'set_' || t || '_updated_at'
    ) THEN
      EXECUTE format(
        'CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();',
        'set_' || t || '_updated_at', t
      );
    END IF;
  END LOOP;
END $$;

-- 4. Profile Column Protection Trigger (prevents non-admins modifying is_active or email)
CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      RAISE EXCEPTION 'Only an administrator can change account activation status.';
    END IF;
    IF NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Account email cannot be modified directly on profiles.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_sensitive_columns ON public.profiles;
CREATE TRIGGER trg_guard_profile_sensitive_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_sensitive_columns();

-- 5. Upgraded Permission Resolution (Strict Precedence: Admin > Active Check > Explicit Deny > Grant/Template)
CREATE OR REPLACE FUNCTION public.has_staff_permission(p_permission text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_admin() OR (
    public.is_staff()
    AND NOT EXISTS (
      SELECT 1
      FROM public.staff_permission_overrides spo
      WHERE spo.user_id = auth.uid()
        AND spo.permission_key = p_permission
        AND spo.effect = 'deny'
    )
    AND (
      EXISTS (
        SELECT 1
        FROM public.staff_permission_overrides spo
        WHERE spo.user_id = auth.uid()
          AND spo.permission_key = p_permission
          AND spo.effect = 'grant'
      )
      OR EXISTS (
        SELECT 1
        FROM public.staff_permissions sp
        WHERE sp.user_id = auth.uid()
          AND sp.permission_key = p_permission
      )
      OR EXISTS (
        SELECT 1
        FROM public.user_role_templates urt
        JOIN public.staff_role_templates srt ON srt.id = urt.template_id AND srt.is_active = true
        JOIN public.staff_role_permissions srp ON srp.template_id = srt.id
        WHERE urt.user_id = auth.uid()
          AND srp.permission_key = p_permission
      )
    )
  );
$$;

-- Helper: return complete resolved permission context for current authenticated session
CREATE OR REPLACE FUNCTION public.get_my_staff_context()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text;
  v_is_active boolean;
  v_templates jsonb;
  v_permissions text[];
  v_denied text[];
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('authenticated', false, 'role', null, 'is_active', false, 'templates', '[]'::jsonb, 'permissions', ARRAY[]::text[]);
  END IF;

  SELECT ur.role, COALESCE(p.is_active, false)
  INTO v_role, v_is_active
  FROM public.profiles p
  LEFT JOIN public.user_roles ur ON ur.user_id = p.id
  WHERE p.id = auth.uid();

  IF v_role IS NULL OR NOT v_is_active THEN
    RETURN jsonb_build_object('authenticated', true, 'role', COALESCE(v_role, 'customer'), 'is_active', COALESCE(v_is_active, false), 'templates', '[]'::jsonb, 'permissions', ARRAY[]::text[]);
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object('id', srt.id, 'name', srt.name, 'slug', srt.slug)), '[]'::jsonb)
  INTO v_templates
  FROM public.user_role_templates urt
  JOIN public.staff_role_templates srt ON srt.id = urt.template_id
  WHERE urt.user_id = auth.uid() AND srt.is_active = true;

  SELECT COALESCE(array_agg(DISTINCT spo.permission_key), ARRAY[]::text[])
  INTO v_denied
  FROM public.staff_permission_overrides spo
  WHERE spo.user_id = auth.uid() AND spo.effect = 'deny';

  SELECT COALESCE(array_agg(DISTINCT perm ORDER BY perm), ARRAY[]::text[])
  INTO v_permissions
  FROM (
    SELECT sp.permission_key AS perm
    FROM public.staff_permissions sp
    WHERE sp.user_id = auth.uid()
    UNION
    SELECT spo.permission_key AS perm
    FROM public.staff_permission_overrides spo
    WHERE spo.user_id = auth.uid() AND spo.effect = 'grant'
    UNION
    SELECT srp.permission_key AS perm
    FROM public.user_role_templates urt
    JOIN public.staff_role_templates srt ON srt.id = urt.template_id AND srt.is_active = true
    JOIN public.staff_role_permissions srp ON srp.template_id = srt.id
    WHERE urt.user_id = auth.uid()
  ) q
  WHERE NOT (q.perm = ANY(COALESCE(v_denied, ARRAY[]::text[])));

  RETURN jsonb_build_object(
    'authenticated', true,
    'role', v_role,
    'is_active', v_is_active,
    'templates', v_templates,
    'permissions', COALESCE(v_permissions, ARRAY[]::text[]),
    'denied_permissions', COALESCE(v_denied, ARRAY[]::text[])
  );
END;
$$;

-- Helper: check whether staff may access a specific order (either view_orders OR assigned + view_assigned_orders)
CREATE OR REPLACE FUNCTION public.can_staff_access_order(p_order_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_admin()
    OR public.has_staff_permission('view_orders')
    OR (
      public.has_staff_permission('view_assigned_orders')
      AND EXISTS (
        SELECT 1 FROM public.staff_order_assignments soa
        WHERE soa.order_id = p_order_id AND soa.staff_id = auth.uid()
      )
    );
$$;

-- 6. Trusted Staff Operational RPCs (State-validated & Audit-logged)

-- 6.1 Order workflow & packing transitions (never alters payments or financial snapshots)
CREATE OR REPLACE FUNCTION public.staff_update_order_workflow(
  p_order_id uuid,
  p_order_status text DEFAULT NULL,
  p_packing_status text DEFAULT NULL,
  p_note text DEFAULT NULL
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders;
  v_next_order_status text;
  v_next_packing text;
  v_allowed boolean := false;
BEGIN
  IF NOT (public.is_admin() OR public.is_staff()) THEN
    RAISE EXCEPTION 'Staff or Admin session required.';
  END IF;

  IF NOT public.can_staff_access_order(p_order_id) THEN
    RAISE EXCEPTION 'You are not authorized to access this order.';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  IF p_packing_status IS NOT NULL AND p_packing_status IS DISTINCT FROM v_order.packing_status THEN
    IF NOT (public.is_admin() OR public.has_staff_permission('update_packing')) THEN
      RAISE EXCEPTION 'Missing permission: update_packing.';
    END IF;
    IF v_order.order_status IN ('cancelled', 'returned') THEN
      RAISE EXCEPTION 'Cannot update packing on a cancelled or returned order.';
    END IF;
  END IF;

  v_next_order_status := COALESCE(NULLIF(TRIM(p_order_status), ''), v_order.order_status);
  v_next_packing := COALESCE(NULLIF(TRIM(p_packing_status), ''), v_order.packing_status);

  IF v_next_order_status IS DISTINCT FROM v_order.order_status THEN
    IF v_next_order_status = 'cancelled' THEN
      RAISE EXCEPTION 'Use staff_cancel_order for cancellations.';
    END IF;

    IF v_next_order_status = 'packed' THEN
      IF NOT (public.is_admin() OR public.has_staff_permission('update_packing') OR public.has_staff_permission('process_orders')) THEN
        RAISE EXCEPTION 'Missing permission: update_packing or process_orders.';
      END IF;
    ELSIF v_next_order_status IN ('shipped', 'delivered') THEN
      IF NOT (public.is_admin() OR public.has_staff_permission('update_shipping')) THEN
        RAISE EXCEPTION 'Missing permission: update_shipping.';
      END IF;
    ELSE
      IF NOT (public.is_admin() OR public.has_staff_permission('process_orders') OR public.has_staff_permission('update_order_status')) THEN
        RAISE EXCEPTION 'Missing permission: process_orders.';
      END IF;
    END IF;

    -- Validate transition map
    v_allowed := (
      (v_order.order_status = 'pending' AND v_next_order_status IN ('confirmed', 'processing')) OR
      (v_order.order_status = 'confirmed' AND v_next_order_status IN ('processing', 'packed')) OR
      (v_order.order_status = 'processing' AND v_next_order_status IN ('packed', 'shipped')) OR
      (v_order.order_status = 'packed' AND v_next_order_status IN ('shipped')) OR
      (v_order.order_status = 'shipped' AND v_next_order_status IN ('delivered'))
    );
    IF NOT v_allowed AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Invalid order status transition from % to %.', v_order.order_status, v_next_order_status;
    END IF;
  END IF;

  IF p_note IS NOT NULL AND TRIM(p_note) <> '' THEN
    IF NOT (public.is_admin() OR public.has_staff_permission('process_orders') OR public.has_staff_permission('update_packing') OR public.has_staff_permission('assist_customers')) THEN
      RAISE EXCEPTION 'Missing permission to add internal order notes.';
    END IF;
  END IF;

  UPDATE public.orders
  SET order_status = v_next_order_status,
      packing_status = CASE WHEN v_next_order_status = 'packed' THEN 'packed' ELSE v_next_packing END,
      admin_notes = CASE
        WHEN p_note IS NOT NULL AND TRIM(p_note) <> '' THEN
          TRIM(BOTH FROM COALESCE(admin_notes || E'\n', '') || '[Staff] ' || TRIM(p_note))
        ELSE admin_notes
      END
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  PERFORM public.log_admin_activity(
    CASE
      WHEN p_packing_status IS NOT NULL AND p_order_status IS NULL THEN 'staff_packing_update'
      WHEN p_packing_status IS NOT NULL AND p_order_status IS NOT NULL THEN 'staff_order_workflow_update'
      ELSE 'staff_order_status_update'
    END,
    'order',
    p_order_id::text,
    jsonb_build_object(
      'order_number', v_order.order_number,
      'order_status', v_order.order_status,
      'packing_status', v_order.packing_status,
      'note', COALESCE(p_note, '')
    )
  );

  RETURN v_order;
END;
$$;

-- 6.2 Staff shipment & courier dispatch update + shipment_events ledger
CREATE OR REPLACE FUNCTION public.staff_update_shipment(
  p_order_id uuid,
  p_shipping_status text,
  p_courier_name text DEFAULT NULL,
  p_tracking_number text DEFAULT NULL,
  p_note text DEFAULT ''
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders;
  v_next_order_status text;
BEGIN
  IF NOT (
    public.is_admin()
    OR public.has_staff_permission('update_shipping')
    OR public.has_staff_permission('assign_courier')
    OR public.has_staff_permission('update_tracking')
  ) THEN
    RAISE EXCEPTION 'Missing shipping permission.';
  END IF;

  IF NOT public.can_staff_access_order(p_order_id) THEN
    RAISE EXCEPTION 'You are not authorized to update shipping for this order.';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  IF v_order.order_status IN ('cancelled', 'returned') THEN
    RAISE EXCEPTION 'Cannot update shipment on a cancelled or returned order.';
  END IF;

  v_next_order_status := v_order.order_status;
  IF p_shipping_status IN ('dispatched', 'in_transit', 'out_for_delivery') AND v_order.order_status IN ('confirmed', 'processing', 'packed') THEN
    v_next_order_status := 'shipped';
  ELSIF p_shipping_status = 'delivered' THEN
    v_next_order_status := 'delivered';
  END IF;

  UPDATE public.orders
  SET shipping_status = COALESCE(NULLIF(TRIM(p_shipping_status), ''), shipping_status),
      courier_name = COALESCE(NULLIF(TRIM(p_courier_name), ''), courier_name),
      tracking_number = COALESCE(NULLIF(TRIM(p_tracking_number), ''), tracking_number),
      order_status = v_next_order_status
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  INSERT INTO public.shipment_events (
    order_id, shipping_status, courier_name, tracking_number, note, recorded_by
  ) VALUES (
    p_order_id, v_order.shipping_status, v_order.courier_name, v_order.tracking_number, COALESCE(p_note, ''), auth.uid()
  );

  PERFORM public.log_admin_activity(
    'staff_shipment_update',
    'order',
    p_order_id::text,
    jsonb_build_object(
      'order_number', v_order.order_number,
      'shipping_status', v_order.shipping_status,
      'courier_name', v_order.courier_name,
      'tracking_number', v_order.tracking_number
    )
  );

  RETURN v_order;
END;
$$;

-- 6.3 Permission-gated order cancellation (Admin OR cancel_orders permission)
CREATE OR REPLACE FUNCTION public.staff_cancel_order(
  p_order_id uuid,
  p_restock boolean DEFAULT true,
  p_reason text DEFAULT 'Cancelled by authorized staff'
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
  IF NOT (public.is_admin() OR public.has_staff_permission('cancel_orders')) THEN
    RAISE EXCEPTION 'Missing cancel_orders permission.';
  END IF;

  IF NOT public.can_staff_access_order(p_order_id) THEN
    RAISE EXCEPTION 'Order access denied.';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  IF v_order.order_status IN ('shipped', 'delivered') AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Shipped or delivered orders can only be cancelled by an administrator.';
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
          v_variant.id, 'order_cancellation', v_item.quantity,
          v_variant.stock_quantity, v_variant.stock_quantity + v_item.quantity,
          p_order_id, COALESCE(p_reason, 'Order cancellation restock'), auth.uid()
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

-- 6.4 Permission-gated stock adjustment / restock
CREATE OR REPLACE FUNCTION public.staff_adjust_variant_stock(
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
  v_can_restock boolean;
  v_can_adjust boolean;
BEGIN
  v_can_adjust := public.is_admin() OR public.has_staff_permission('update_inventory');
  v_can_restock := public.has_staff_permission('restock_inventory') AND p_delta > 0 AND p_movement_type = 'restock';

  IF NOT (v_can_adjust OR v_can_restock) THEN
    RAISE EXCEPTION 'Missing inventory modification permission.';
  END IF;

  IF p_delta = 0 THEN
    RAISE EXCEPTION 'Stock delta must be non-zero.';
  END IF;

  SELECT * INTO v_variant FROM public.product_variants WHERE id = p_variant_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Variant not found.';
  END IF;

  v_new_stock := v_variant.stock_quantity + p_delta;
  IF v_new_stock < 0 THEN
    RAISE EXCEPTION 'Stock cannot become negative (current: %, delta: %).', v_variant.stock_quantity, p_delta;
  END IF;

  UPDATE public.product_variants
  SET stock_quantity = v_new_stock
  WHERE id = p_variant_id
  RETURNING * INTO v_variant;

  INSERT INTO public.inventory_movements (
    variant_id, supplier_id, movement_type, quantity_change,
    previous_stock, new_stock, unit_cost, reason, performed_by
  ) VALUES (
    p_variant_id, p_supplier_id, p_movement_type, p_delta,
    v_variant.stock_quantity - p_delta, v_new_stock,
    CASE WHEN public.is_admin() THEN p_unit_cost ELSE NULL END,
    COALESCE(p_reason, ''), auth.uid()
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

-- 6.5 Staff return request & support ticket operations
CREATE OR REPLACE FUNCTION public.staff_update_return_request(
  p_return_id uuid,
  p_status text,
  p_note text DEFAULT ''
)
RETURNS public.return_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.return_requests;
BEGIN
  IF NOT (public.is_admin() OR public.has_staff_permission('manage_returns')) THEN
    RAISE EXCEPTION 'Missing manage_returns permission.';
  END IF;

  UPDATE public.return_requests
  SET status = p_status,
      reviewed_by = auth.uid(),
      admin_notes = CASE
        WHEN p_note IS NOT NULL AND TRIM(p_note) <> '' THEN
          TRIM(BOTH FROM COALESCE(admin_notes || E'\n', '') || '[Staff] ' || TRIM(p_note))
        ELSE admin_notes
      END
  WHERE id = p_return_id
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Return request not found.';
  END IF;

  PERFORM public.log_admin_activity(
    'staff_return_update',
    'return_request',
    p_return_id::text,
    jsonb_build_object('status', p_status, 'note', COALESCE(p_note, ''))
  );

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.staff_update_support_ticket(
  p_ticket_id uuid,
  p_status text DEFAULT NULL,
  p_internal_note text DEFAULT NULL,
  p_resolution_summary text DEFAULT NULL
)
RETURNS public.support_tickets
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ticket public.support_tickets;
BEGIN
  IF NOT (
    public.is_admin()
    OR public.has_staff_permission('manage_support_tickets')
    OR public.has_staff_permission('respond_to_support')
  ) THEN
    RAISE EXCEPTION 'Missing support ticket permission.';
  END IF;

  SELECT * INTO v_ticket FROM public.support_tickets WHERE id = p_ticket_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Support ticket not found.';
  END IF;

  IF NOT public.is_admin()
     AND v_ticket.assigned_staff_id IS NOT NULL
     AND v_ticket.assigned_staff_id <> auth.uid()
     AND NOT public.has_staff_permission('manage_support_tickets') THEN
    RAISE EXCEPTION 'Ticket is assigned to another staff member.';
  END IF;

  UPDATE public.support_tickets
  SET status = COALESCE(NULLIF(TRIM(p_status), ''), status),
      internal_notes = CASE
        WHEN p_internal_note IS NOT NULL AND TRIM(p_internal_note) <> '' THEN
          TRIM(BOTH FROM COALESCE(internal_notes || E'\n', '') || TRIM(p_internal_note))
        ELSE internal_notes
      END,
      resolution_summary = COALESCE(p_resolution_summary, resolution_summary)
  WHERE id = p_ticket_id
  RETURNING * INTO v_ticket;

  PERFORM public.log_admin_activity(
    'staff_support_ticket_update',
    'support_ticket',
    p_ticket_id::text,
    jsonb_build_object('ticket_number', v_ticket.ticket_number, 'status', v_ticket.status)
  );

  RETURN v_ticket;
END;
$$;

-- 6.6 Staff task update & notification read RPCs
CREATE OR REPLACE FUNCTION public.staff_update_task_status(
  p_task_id uuid,
  p_status text,
  p_completion_notes text DEFAULT NULL
)
RETURNS public.staff_tasks
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_task public.staff_tasks;
BEGIN
  IF NOT (public.is_admin() OR public.is_staff()) THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_task FROM public.staff_tasks WHERE id = p_task_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Task not found.';
  END IF;

  IF NOT public.is_admin() THEN
    IF v_task.assigned_to <> auth.uid() THEN
      RAISE EXCEPTION 'You can only update tasks assigned to you.';
    END IF;
    IF p_status = 'completed' AND NOT (public.has_staff_permission('complete_tasks') OR public.has_staff_permission('view_tasks')) THEN
      RAISE EXCEPTION 'Missing complete_tasks permission.';
    END IF;
  END IF;

  UPDATE public.staff_tasks
  SET status = p_status,
      completion_notes = COALESCE(p_completion_notes, completion_notes),
      completed_at = CASE WHEN p_status = 'completed' THEN COALESCE(completed_at, now()) ELSE NULL END
  WHERE id = p_task_id
  RETURNING * INTO v_task;

  PERFORM public.log_admin_activity(
    'staff_task_' || p_status,
    'staff_task',
    p_task_id::text,
    jsonb_build_object('title', v_task.title, 'status', p_status)
  );

  RETURN v_task;
END;
$$;

CREATE OR REPLACE FUNCTION public.staff_mark_notification_read(
  p_notification_id uuid DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT (public.is_admin() OR public.has_staff_permission('mark_staff_notifications_read') OR public.has_staff_permission('view_staff_notifications')) THEN
    RAISE EXCEPTION 'Missing notification permission.';
  END IF;

  IF p_notification_id IS NULL THEN
    UPDATE public.staff_notifications
    SET is_read = true, read_at = now()
    WHERE recipient_id = auth.uid() AND is_read = false;
  ELSE
    UPDATE public.staff_notifications
    SET is_read = true, read_at = now()
    WHERE id = p_notification_id AND recipient_id = auth.uid();
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.staff_record_auth_event(p_action text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_action NOT IN ('staff_login', 'staff_logout') THEN
    RAISE EXCEPTION 'Invalid auth audit action.';
  END IF;
  IF public.is_admin() OR public.is_staff() THEN
    PERFORM public.log_admin_activity(p_action, 'auth_session', auth.uid()::text, '{}'::jsonb);
  END IF;
END;
$$;

-- 7. Row Level Security Hardening & Narrow Staff Policies
ALTER TABLE public.staff_role_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_role_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_permission_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_order_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

-- Role templates & overrides (Admin manages; active staff reads own mapping only)
DROP POLICY IF EXISTS "staff_role_templates_admin_all" ON public.staff_role_templates;
CREATE POLICY "staff_role_templates_admin_all" ON public.staff_role_templates
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "staff_role_templates_staff_read" ON public.staff_role_templates;
CREATE POLICY "staff_role_templates_staff_read" ON public.staff_role_templates
  FOR SELECT USING (public.is_staff() AND is_active = true);

DROP POLICY IF EXISTS "staff_role_permissions_admin_all" ON public.staff_role_permissions;
CREATE POLICY "staff_role_permissions_admin_all" ON public.staff_role_permissions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "staff_role_permissions_staff_read" ON public.staff_role_permissions;
CREATE POLICY "staff_role_permissions_staff_read" ON public.staff_role_permissions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.user_role_templates urt
      WHERE urt.template_id = staff_role_permissions.template_id AND urt.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "user_role_templates_select" ON public.user_role_templates;
CREATE POLICY "user_role_templates_select" ON public.user_role_templates
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "user_role_templates_admin_all" ON public.user_role_templates;
CREATE POLICY "user_role_templates_admin_all" ON public.user_role_templates
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "staff_permission_overrides_select" ON public.staff_permission_overrides;
CREATE POLICY "staff_permission_overrides_select" ON public.staff_permission_overrides
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "staff_permission_overrides_admin_all" ON public.staff_permission_overrides;
CREATE POLICY "staff_permission_overrides_admin_all" ON public.staff_permission_overrides
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Lock staff_activity_logs against arbitrary client inserts & allow own activity read
DROP POLICY IF EXISTS "activity_logs_admin_insert" ON public.staff_activity_logs;
CREATE POLICY "activity_logs_admin_insert" ON public.staff_activity_logs
  FOR INSERT WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "activity_logs_staff_read_own" ON public.staff_activity_logs;
CREATE POLICY "activity_logs_staff_read_own" ON public.staff_activity_logs
  FOR SELECT USING (
    public.is_admin() OR (actor_id = auth.uid() AND public.has_staff_permission('view_own_activity'))
  );

-- Narrow profiles read so assist_customers/view_customers only sees customer profiles (+ own)
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (
    id = auth.uid()
    OR public.is_admin()
    OR (
      (public.has_staff_permission('assist_customers') OR public.has_staff_permission('view_customers'))
      AND EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = profiles.id AND ur.role = 'customer')
    )
  );

-- Orders, order_items, addresses & shipment_events (permission + assignment scoped)
DROP POLICY IF EXISTS "orders_select_policy" ON public.orders;
CREATE POLICY "orders_select_policy" ON public.orders
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.can_staff_access_order(id)
    OR public.has_staff_permission('view_customer_orders')
  );

DROP POLICY IF EXISTS "order_items_select_policy" ON public.order_items;
CREATE POLICY "order_items_select_policy" ON public.order_items
  FOR SELECT USING (
    public.can_staff_access_order(order_id)
    OR public.has_staff_permission('view_customer_orders')
    OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "addresses_own_or_admin" ON public.addresses;
CREATE POLICY "addresses_own_or_admin" ON public.addresses
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.is_admin()
    OR public.has_staff_permission('view_customer_contact')
    OR public.has_staff_permission('assist_customers')
  );
DROP POLICY IF EXISTS "addresses_own_write" ON public.addresses;
CREATE POLICY "addresses_own_write" ON public.addresses
  FOR ALL USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "staff_order_assignments_select" ON public.staff_order_assignments;
CREATE POLICY "staff_order_assignments_select" ON public.staff_order_assignments
  FOR SELECT USING (public.is_admin() OR staff_id = auth.uid());
DROP POLICY IF EXISTS "staff_order_assignments_admin_all" ON public.staff_order_assignments;
CREATE POLICY "staff_order_assignments_admin_all" ON public.staff_order_assignments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "shipment_events_select" ON public.shipment_events;
CREATE POLICY "shipment_events_select" ON public.shipment_events
  FOR SELECT USING (
    public.can_staff_access_order(order_id)
    OR public.has_staff_permission('view_shipments')
    OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid())
  );
DROP POLICY IF EXISTS "shipment_events_admin_all" ON public.shipment_events;
CREATE POLICY "shipment_events_admin_all" ON public.shipment_events
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Products, Images, Variants & Inventory Movements (staff permission-gated read)
DROP POLICY IF EXISTS "products_public_read" ON public.products;
CREATE POLICY "products_public_read" ON public.products
  FOR SELECT USING (
    status = 'active'
    OR public.is_admin()
    OR public.has_staff_permission('view_inventory')
    OR public.has_staff_permission('view_products')
  );

DROP POLICY IF EXISTS "product_variants_public_read" ON public.product_variants;
CREATE POLICY "product_variants_public_read" ON public.product_variants
  FOR SELECT USING (
    public.is_admin()
    OR public.has_staff_permission('view_inventory')
    OR public.has_staff_permission('view_products')
    OR (
      is_active = true AND EXISTS (
        SELECT 1 FROM public.products p WHERE p.id = product_id AND p.status = 'active'
      )
    )
  );

DROP POLICY IF EXISTS "product_images_public_read" ON public.product_images;
CREATE POLICY "product_images_public_read" ON public.product_images
  FOR SELECT USING (
    public.is_admin()
    OR public.has_staff_permission('view_products')
    OR public.has_staff_permission('view_inventory')
    OR EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.status = 'active')
  );

DROP POLICY IF EXISTS "inventory_movements_admin_all" ON public.inventory_movements;
CREATE POLICY "inventory_movements_admin_all" ON public.inventory_movements
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "inventory_movements_staff_read" ON public.inventory_movements;
CREATE POLICY "inventory_movements_staff_read" ON public.inventory_movements
  FOR SELECT USING (
    public.is_admin() OR public.has_staff_permission('view_inventory_movements')
  );

-- Staff Tasks, Private Staff Notifications, Support Tickets
DROP POLICY IF EXISTS "staff_tasks_select" ON public.staff_tasks;
CREATE POLICY "staff_tasks_select" ON public.staff_tasks
  FOR SELECT USING (
    public.is_admin()
    OR (assigned_to = auth.uid() AND (public.has_staff_permission('view_tasks') OR public.has_staff_permission('view_assigned_tasks')))
  );
DROP POLICY IF EXISTS "staff_tasks_admin_all" ON public.staff_tasks;
CREATE POLICY "staff_tasks_admin_all" ON public.staff_tasks
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "staff_notifications_select" ON public.staff_notifications;
CREATE POLICY "staff_notifications_select" ON public.staff_notifications
  FOR SELECT USING (
    public.is_admin()
    OR (recipient_id = auth.uid() AND public.has_staff_permission('view_staff_notifications'))
  );
DROP POLICY IF EXISTS "staff_notifications_admin_all" ON public.staff_notifications;
CREATE POLICY "staff_notifications_admin_all" ON public.staff_notifications
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "support_tickets_select" ON public.support_tickets;
CREATE POLICY "support_tickets_select" ON public.support_tickets
  FOR SELECT USING (
    customer_id = auth.uid()
    OR public.is_admin()
    OR public.has_staff_permission('view_support')
    OR (assigned_staff_id = auth.uid() AND public.has_staff_permission('manage_support_tickets'))
  );
DROP POLICY IF EXISTS "support_tickets_customer_insert" ON public.support_tickets;
CREATE POLICY "support_tickets_customer_insert" ON public.support_tickets
  FOR INSERT WITH CHECK (customer_id = auth.uid());
DROP POLICY IF EXISTS "support_tickets_admin_all" ON public.support_tickets;
CREATE POLICY "support_tickets_admin_all" ON public.support_tickets
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 8. Suggested Default Role Templates (Idempotent seed)
INSERT INTO public.staff_role_templates (name, slug, description, is_system) VALUES
  ('Order Manager', 'order_manager', 'Oversees order verification, confirmation, processing, and packing.', true),
  ('Inventory Manager', 'inventory_manager', 'Monitors catalog SKUs, restocks inventory, and audits stock movements.', true),
  ('Customer Support', 'customer_support', 'Assists customers, reviews orders, and handles returns and support tickets.', true),
  ('Shipping Coordinator', 'shipping_coordinator', 'Manages packing, courier assignment, tracking numbers, and dispatch status.', true),
  ('General Staff', 'general_staff', 'Minimal baseline workspace with explicit Admin-assigned operational permissions.', true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.staff_role_permissions (template_id, permission_key)
SELECT srt.id, v.perm
FROM (VALUES
  ('order_manager', 'view_staff_dashboard'),
  ('order_manager', 'view_orders'),
  ('order_manager', 'process_orders'),
  ('order_manager', 'update_packing'),
  ('order_manager', 'view_tasks'),
  ('order_manager', 'complete_tasks'),
  ('order_manager', 'view_staff_notifications'),
  ('order_manager', 'mark_staff_notifications_read'),
  ('order_manager', 'view_own_activity'),
  ('order_manager', 'manage_own_profile'),

  ('inventory_manager', 'view_staff_dashboard'),
  ('inventory_manager', 'view_products'),
  ('inventory_manager', 'view_inventory'),
  ('inventory_manager', 'update_inventory'),
  ('inventory_manager', 'restock_inventory'),
  ('inventory_manager', 'view_inventory_movements'),
  ('inventory_manager', 'view_tasks'),
  ('inventory_manager', 'complete_tasks'),
  ('inventory_manager', 'view_staff_notifications'),
  ('inventory_manager', 'mark_staff_notifications_read'),
  ('inventory_manager', 'view_own_activity'),
  ('inventory_manager', 'manage_own_profile'),

  ('customer_support', 'view_staff_dashboard'),
  ('customer_support', 'view_orders'),
  ('customer_support', 'view_customers'),
  ('customer_support', 'view_customer_contact'),
  ('customer_support', 'assist_customers'),
  ('customer_support', 'view_customer_orders'),
  ('customer_support', 'view_support'),
  ('customer_support', 'manage_support_tickets'),
  ('customer_support', 'respond_to_support'),
  ('customer_support', 'manage_returns'),
  ('customer_support', 'view_tasks'),
  ('customer_support', 'complete_tasks'),
  ('customer_support', 'view_staff_notifications'),
  ('customer_support', 'mark_staff_notifications_read'),
  ('customer_support', 'view_own_activity'),
  ('customer_support', 'manage_own_profile'),

  ('shipping_coordinator', 'view_staff_dashboard'),
  ('shipping_coordinator', 'view_orders'),
  ('shipping_coordinator', 'update_packing'),
  ('shipping_coordinator', 'view_shipments'),
  ('shipping_coordinator', 'update_shipping'),
  ('shipping_coordinator', 'assign_courier'),
  ('shipping_coordinator', 'update_tracking'),
  ('shipping_coordinator', 'view_tasks'),
  ('shipping_coordinator', 'complete_tasks'),
  ('shipping_coordinator', 'view_staff_notifications'),
  ('shipping_coordinator', 'mark_staff_notifications_read'),
  ('shipping_coordinator', 'view_own_activity'),
  ('shipping_coordinator', 'manage_own_profile'),

  ('general_staff', 'view_staff_dashboard'),
  ('general_staff', 'view_assigned_tasks'),
  ('general_staff', 'complete_tasks'),
  ('general_staff', 'view_staff_notifications'),
  ('general_staff', 'mark_staff_notifications_read'),
  ('general_staff', 'view_own_activity'),
  ('general_staff', 'manage_own_profile')
) AS v(slug, perm)
JOIN public.staff_role_templates srt ON srt.slug = v.slug
ON CONFLICT (template_id, permission_key) DO NOTHING;
