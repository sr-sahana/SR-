# PROGRESS.md

**Last Updated:** 2026-12-05

Track phase-wise completion across all development phases. Never mark incomplete work as done.

---

## Phase 1 – Project Setup, Security Hygiene, Architecture & Express Backend
- [x] Inspect project root, `ref/` assets (`DESIGN.md`, `PROJECT_OVERVIEW.md`, `.jfif` mockup), `src/`, and live Supabase tables/RPCs
- [x] Harden `.gitignore` (`password.txt`, `server/.env`, `.env.local`) and align `MANUAL_SUPABASE_SETUP.md`, `.env.example`, `ARCHITECTURE.md`, `DEPLOYMENT.md`
- [x] Scaffold trusted Node.js + Express.js backend (`server/` with `helmet`, `cors`, Supabase JWT + RBAC auth middleware, `/api/health`, Phase 5 payment/shipping stubs)
- [x] Verify `server/` install, module load, and `/api/health` response

## Phase 2 – Complete Admin Panel (Phase 1 Master Prompt Alignment)
- [x] Restyle Admin shell, UI primitives, `ToastContext`, and all 15 Admin pages to Dark Editorial Luxury (`ed.*`) with header breadcrumbs
- [x] Fix Dashboard revenue rule to count strictly verified paid non-simulated payments; add Draft Products, Out-of-Stock Variants, Order Status Distribution, and Inventory Health
- [x] Add Product status filter, pagination, View Details modal & publish validation; add Order date range filters & payment/refund status control; add `is_public` visibility controls & neutral location defaults
- [x] Author 34-section consolidated `database_setup.sql` & update `MANUAL_SUPABASE_SETUP.md`
- [x] Resolve all 14 ESLint `react-hooks/exhaustive-deps` warnings (`0 errors, 0 warnings`)
- [x] Add dedicated Admin Review Moderation (`/admin/reviews`), Sales/Revenue/Product Reports (`/admin/reports`), Payments & Razorpay Ledger (`/admin/payments`), and Returns & Support Desk (`/admin/support`) views

## Phase 3 – Customer Storefront (`ref/DESIGN.md`)
- [x] Dark Editorial Luxury storefront (`HomePage`, `ShopPage`, `ProductDetailPage`, `CartPage`, `CheckoutPage`, `SupportPages`, Customer Auth & `/account/*`)
- [x] Server-verified `preview_checkout_quote`, `place_order`, and `enforce_review_integrity` deployed in live Supabase
- [ ] Confirm & add `Accessories`/`Footwear` departments, Combo offers, and Customer order self-cancellation (awaiting approval)

## Phase 4 – Staff Panel & Permissions (`/staff/*`)
- [x] Author incremental RBAC & operational migration `supabase/migrations/0003_phase3_staff_rbac_and_operations.sql` (templates, grant/deny overrides, assignments, shipment events, tasks, private staff notifications, support tickets, `profiles` guard, append-only activity logs, trusted RPCs — awaiting owner manual SQL Editor execution)
- [x] Implement `/staff/login`, `AuthContext` RBAC loader, `StaffProtectedRoute`, `PermissionGate`, and responsive `StaffLayout`
- [x] Implement all `/staff/*` modules: Dashboard, Profile, Orders, Order Details, Packing, Shipments, Products, Inventory, Customers, Support Tickets, Return Requests, Tasks, Notifications, Activity, Performance Reports
- [x] Upgrade Admin `/admin/staff` with Role Templates, Grant/Deny Overrides, Password Recovery trigger, Task Assignment, Private Notifications, and optional Express `/api/admin/staff` provisioning endpoint
- [x] Generate 6 Dark Editorial catalog images in `public/catalog/` and author idempotent `supabase/seed_products.sql` (awaiting owner manual SQL Editor execution)
- [ ] Verify live Supabase execution of `0003_phase3_staff_rbac_and_operations.sql` & `seed_products.sql` and run multi-role live QA tests

## Phase 5 – Payment, GST & Shipping Integrations
- [x] Wire Razorpay payment gateway endpoints in `server/` (`create-order`, `verify`, `webhook`, `config`, `mark-failed`), `0004_razorpay_payment_integration.sql`, and Storefront Checkout (`rzp-key.csv` test credentials configured in `server/.env`) — pending manual SQL execution of `0004` and `SUPABASE_SERVICE_ROLE_KEY` in `server/.env` for live DB order capture
- [ ] Configure confirmed Shiprocket / Delhivery / India Post endpoints in `server/src/routes/shippingRoutes.js`
- [ ] Apply confirmed GSTIN / tax rates in `tax_settings`

## Phase 6 – Testing, Security & Deployment
- [ ] Live browser E2E, responsive, WCAG 2.2 AA, security audit, and Vercel / Node / GitHub deployment
