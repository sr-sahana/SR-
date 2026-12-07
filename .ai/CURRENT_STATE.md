# CURRENT_STATE.md

**Last Updated:** 2026-12-07T13:05:00+05:30  
**Current Phase:** Phase 5 (Admin Dashboard Redesign + Multi-Port Isolation + Razorpay + Women's Collection)  
**Active Dev Ports:** Main Storefront `http://localhost:5173/` · Admin Portal `http://localhost:5174/` · Staff Portal `http://localhost:5175/` · Express API `http://localhost:5000/`

---

## 1. Completed in This Cycle

- **Admin Dashboard & Light Warm-Ivory Shell Redesign (`AdminLayout`, `AdminDashboardPage`, `tailwind.config.js`, `src/index.css`):**
  - Scoped `.admin-light` warm ivory/charcoal palette (`#FAF8F4` canvas, `#FFFFFF` cards & sidebar, `#18181B` active pills/CTAs) strictly to `apps/admin/AdminApp.jsx` while preserving Dark Editorial Luxury (`:root`) for Storefront (`:5173`) and Staff (`:5175`).
  - Upgraded `AdminLayout.jsx` with `ADMIN` badge header, live count badges (`Stock & Ledger`, `Orders`, `Reviews`), bottom `+ Add Product` shortcut CTA, topbar global search (`?q=` wired into `AdminProductsPage` & `AdminOrdersPage`), `Storefront` link, profile menu, and `Sign out` pill button.
  - Built `AdminDashboardPage.jsx` matching the reference layout: welcome banner with `Live PostgreSQL RLS`, `Refresh`, `+ New Product`, 4 pastel quick-action tiles, 3×2 KPI cards (`Total Sales`, `Orders`, `Average Order Value`, `Customers`, `Low Stock Alerts`, `Refunds Processed`), interactive IST `Sales Analytics` SVG chart (`Daily` / `Weekly` / `Monthly`), and `Store & Customer Insights` (`New Customers`, `Repeat Buyers`, `Live Catalog`, `Top Customers`).
- **Admin Portal Completion (`AdminProfilePage`, Login Recovery, Products Bulk & Gallery Ordering, Category Cycle Guard, Supplier Inspection):**
  - Added `/admin/profile` (`AdminProfilePage`) and `/reset-password` (`AdminResetPasswordPage`) in `apps/admin/AdminApp.jsx`, plus "Forgot password?" recovery flow in `AdminLoginPage.jsx` and clickable header profile menu + "My Profile" sidebar item in `AdminLayout.jsx`.
  - Upgraded `AdminProductsPage.jsx` & `productService.js` with multi-select bulk status actions (`Activate Selected`, `Move to Draft`, `Archive Selected` with active publish validation) and explicit gallery `sort_order` reordering (`Earlier`/`Later`) + `sort_order` sorting.
  - Added circular hierarchy prevention in `AdminCategoriesPage.jsx` excluding self and descendants from parent selection.
  - Added Supplier Inspect modal in `AdminSuppliersPage.jsx` displaying linked products (`products.supplier_id`) and recent supply/restock movements (`inventory_movements.supplier_id`).
  - Documented all Admin modules in `.ai/admin-modules.md`.
- **Admin Portal Reporting & Operations Modules (`AdminReportsPage`, `AdminPaymentsPage`, `AdminReviewsPage`, `AdminSupportPage`):**
  - Added `/admin/reports` (date-filtered verified revenue, payment channels, order distribution, daily trend, category & SKU velocity, CSV/print export), `/admin/payments` (payments + Razorpay `payment_sessions` ledger + CSV export), `/admin/reviews` (approve/reject/delete customer reviews), and `/admin/support` (returns/exchanges & support tickets desk).
- **Separate Folders & Dedicated Ports for Main, Admin & Staff (`apps/main`, `apps/admin`, `apps/staff`):**
  - Separated all three roles into isolated portal folders (`apps/main/` on `:5173`, `apps/admin/` on `:5174`, `apps/staff/` on `:5175`) via shared `vite.portal.config.js` and `scripts/devAll.mjs`.
  - Removed all Admin Panel / Admin Portal / Store Administration links from the Main Storefront (`StorefrontLayout.jsx`, `AccountLayout.jsx`, `AccountOverviewPage.jsx`) and removed `/admin` and `/staff` routes from `MainApp.jsx` / `src/App.jsx`.
  - Updated `server/.env` and `server/.env.example` `FRONTEND_ORIGIN` to allow `:5173`, `:5174`, and `:5175`.

- **20 Women's Products Seeded Live (`supabase/seed_women_20_products.sql`, `server/scripts/syncWomen20Products.mjs`):**
  - Added 4 new Women subcategories (`women-sarees`, `women-jeans`, `women-shirts`, `women-sportswear`) alongside `women-kurtis`, `FREE` size, and 5 colours (`Crimson Velvet`, `Emerald Silk`, `Indigo Denim`, `Dusty Rose`, `Olive Slate`).
  - Inserted 20 active Women's products (4 Sarees, 4 Kurtas, 4 Jeans, 4 Shirts, 4 Sportswear) and 63 active size × colour variants with initial stock movements into live Supabase (`totalActiveWomenProducts: 22`).
  - AI image generation was blocked (`429 RESOURCE_EXHAUSTED` quota + `0 GB` free on `C:`), so `product_images` was left clean (no broken paths) until images are placed in `public/catalog/` and synced via `cd server && node scripts/syncWomen20Products.mjs` (or uploaded via `/admin/products`).
- **Razorpay Payment Gateway Integration (`server/` + `src/` + `supabase/migrations/0004_razorpay_payment_integration.sql`):**
  - Configured `server/.env` using Razorpay test credentials from `rzp-key.csv` (`rzp_test_U91KbzSIRHJXuN`) and protected `rzp-key.csv` in `.gitignore`.
  - Added `server/src/lib/razorpayClient.js` and wired `GET /api/payments/config`, `POST /api/payments/create-order`, `POST /api/payments/verify`, `POST /api/payments/mark-failed`, and `POST /api/payments/webhook` in `server/src/routes/paymentRoutes.js` with HMAC-SHA256 signature verification, Razorpay API cross-check, and rawBody webhook verification.
  - Created `supabase/migrations/0004_razorpay_payment_integration.sql` adding `payment_sessions`, gateway metadata columns on `payments`, and `service_role`-only `place_razorpay_order` transactional RPC.
  - Integrated Razorpay Checkout (`src/lib/razorpay.js`, `src/services/paymentService.js`, `CheckoutPage.jsx`) and displayed gateway transaction IDs on confirmation, customer order details, admin order inspection, and printable receipts.
- **Product Catalog Seed & Editorial Imagery (`public/catalog/`, `supabase/seed_products.sql`):**
  - Generated 6 bespoke Dark Editorial Luxury apparel photos under `public/catalog/` (`mens-silk-shirt.jpg`, `mens-pima-tee.jpg`, `mens-wool-trousers.jpg`, `womens-obsidian-dress.jpg`, `womens-ivory-kurti.jpg`, `kids-heritage-set.jpg`).
  - Authored idempotent `supabase/seed_products.sql` creating 6 Men/Women/Kids apparel products, images, variants, and initial stock ledger rows.
- **Phase 3 Database Migration (`supabase/migrations/0003_phase3_staff_rbac_and_operations.sql`):**
  - Added RBAC templates & grant/deny overrides (`staff_role_templates`, `staff_role_permissions`, `user_role_templates`, `staff_permission_overrides`), `staff_order_assignments`, `shipment_events`, `staff_tasks`, private `staff_notifications`, `support_tickets`.
  - Hardened `profiles` (`guard_profile_sensitive_columns`), `staff_activity_logs`, scoped customer reads, and added `SECURITY DEFINER` operational RPCs (`get_my_staff_context`, `staff_update_order_workflow`, `staff_update_shipment`, `staff_cancel_order`, `staff_adjust_variant_stock`, `staff_update_return_request`, `staff_update_support_ticket`, `staff_update_task_status`, `staff_mark_notification_read`, `staff_record_auth_event`).
- **Staff Portal (`/staff/*`) & Admin RBAC Extensions (`/admin/staff`):**
  - Built `/staff/login`, `StaffProtectedRoute`, `PermissionGate`, `StaffLayout`, and all operational views (`Dashboard`, `Profile`, `Orders`, `OrderDetails`, `Packing`, `Shipments`, `Products`, `Inventory`, `Customers`, `Support`, `Returns`, `Tasks`, `Notifications`, `Activity`, `Reports`).
  - Upgraded `AdminStaffPage.jsx` with Role Templates, Grant/Deny Overrides, Task Delegation, Private Notifications, Password Recovery, and backend provisioning integration (`server/src/routes/staffRoutes.js`).

---

## 2. Manual Owner Actions Required in Supabase Dashboard

1. **Product Injection:** Run `supabase/seed_products.sql` in **Supabase Dashboard → SQL Editor** to populate the catalog.
2. **Phase 3 RBAC & Operations Schema:** Review and run `supabase/migrations/0003_phase3_staff_rbac_and_operations.sql` in **Supabase Dashboard → SQL Editor**.
3. **Phase 5 Razorpay Migration & Service Role Key:** Run `supabase/migrations/0004_razorpay_payment_integration.sql` in **Supabase Dashboard → SQL Editor**, and set `SUPABASE_SERVICE_ROLE_KEY` in `server/.env` (from **Supabase Dashboard → Project Settings → API → service_role**) so `POST /api/payments/verify` can execute `place_razorpay_order`.
4. **Create Admin / Staff Users:** Ensure `sahanasr@gmail.com` has a confirmed user + `'admin'` row in `user_roles`, then assign staff accounts from `/admin/staff`.
