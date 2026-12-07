# SECURITY.md

**Last Updated:** 2026-12-05

---

## 1. Access Control & RBAC Precedence
1. **Strict Separation of Portals:** Customer (`/account/*`), Admin (`/admin/*`), and Staff (`/staff/*`) routes validate database-backed roles (`user_roles.role`) and active account status (`profiles.is_active = true`) on every session load.
2. **Permission Resolution Precedence (`public.has_staff_permission` in Migration 0003):**
   - `public.is_admin()` returns `true` (Administrator privileges cannot be granted through staff templates or overrides).
   - Active `staff` check (`user_roles.role = 'staff' AND profiles.is_active = true`). Suspended or deactivated accounts lose access immediately.
   - Explicit `'deny'` rows in `staff_permission_overrides` override all template/direct grants.
   - Explicit `'grant'` overrides, direct `staff_permissions` rows, or mapped `staff_role_templates` grant the remaining permitted keys.

## 2. Database Hardening (Migration 0003)
- `guard_profile_sensitive_columns()` `BEFORE UPDATE` trigger prevents non-admins from mutating `profiles.is_active` or `profiles.email` via direct PostgREST requests.
- `staff_activity_logs` rejects direct client `INSERT` from staff; audit events are written exclusively via `SECURITY DEFINER` RPCs (`log_admin_activity`, `staff_record_auth_event`, operational transition RPCs). Staff with `view_own_activity` can read only `actor_id = auth.uid()`.
- Staff mutations (`staff_update_order_workflow`, `staff_update_shipment`, `staff_cancel_order`, `staff_adjust_variant_stock`, `staff_update_return_request`, `staff_update_support_ticket`, `staff_update_task_status`) validate permissions, valid state transitions, positive/non-negative stock bounds, and never alter financial snapshots or `payments`.
- `staff_notifications` enforces `recipient_id = auth.uid() OR is_admin()`.
- `profiles` customer-support reads are scoped to customer accounts (`user_roles.role = 'customer'`) rather than Admin or sibling staff accounts.

## 3. Credential Hygiene
- Browser code uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
- `SUPABASE_SERVICE_ROLE_KEY` stays strictly in backend-only configuration (`server/.env`) and backs `/api/admin/staff` (`requireAuth` + `requireRole(['admin'])`).
