# Admin Portal Modules Reference (`apps/admin`, Port `5174`)

**Last Updated:** 2026-12-07  
**Portal Entry:** `apps/admin/AdminApp.jsx` (`http://localhost:5174/`)  
**Access Control:** `AdminGuard` (`user_roles.role === 'admin'` and `profiles.is_active === true`), backed by Supabase Auth + PostgreSQL RLS (`is_admin()`).

---

## Authentication & Account Routes

| Route | Component | Purpose | Primary Tables / Auth |
|---|---|---|---|
| `/admin/login` | `AdminLoginPage` | Admin email/password sign-in + Forgot Password recovery email trigger (`requestPasswordReset`) | Supabase Auth, `user_roles`, `profiles` |
| `/reset-password` | `AdminResetPasswordPage` | Handles password recovery callback on Admin Portal origin (`:5174`) | Supabase Auth (`updateUser`) |
| `/admin/profile` | `AdminProfilePage` | View role/status, edit `full_name` & `phone`, change password | `profiles`, Supabase Auth |

---

## Core Admin Dashboard Modules (`/admin/*`)

| Route | Component | Capabilities | Primary Tables / RPCs |
|---|---|---|---|
| `/admin` | `AdminDashboardPage` | Live KPIs, verified paid revenue, order status breakdown, low-stock & out-of-stock variants, recent orders, activity | `orders`, `payments`, `product_variants`, `inventory_movements`, `admin_activity_logs` |
| `/admin/products` | `AdminProductsPage` | Full product CRUD, detail inspection, bulk selection & bulk status transitions (with publish validation), multi-image gallery upload/primary selection/`sort_order` ordering, Size × Colour variant matrix | `products`, `product_images`, `product_variants`, `set_primary_product_image` |
| `/admin/categories` | `AdminCategoriesPage` | Department-scoped hierarchical categories & subcategories with circular-parent prevention, image upload, display order | `categories` |
| `/admin/brands` | `AdminBrandsPage` | House lines / brands CRUD, logo upload, delete protection when linked to products | `brand_lines` |
| `/admin/attributes` | `AdminAttributesPage` | Garment Sizes & Colours (`hex_code`) CRUD | `sizes`, `colours` |
| `/admin/suppliers` | `AdminSuppliersPage` | Supplier/dealer directory CRUD + inspect modal showing linked products & recent stock movements | `suppliers`, `products`, `inventory_movements` |
| `/admin/inventory` | `AdminInventoryPage` | Variant stock tracking, restock/adjust RPC with movement reason & unit cost, ledger export | `product_variants`, `inventory_movements`, `admin_adjust_variant_stock` |
| `/admin/orders` | `AdminOrdersPage` | Order list, date/status filters, detail inspection, workflow/tracking updates, payment/refund state, cancellation RPC, printable GST receipt | `orders`, `order_items`, `payments`, `shipments`, `admin_cancel_order` |
| `/admin/payments` | `AdminPaymentsPage` | Verified payments ledger, Razorpay `payment_sessions` reconciliation, refund/COD state management, CSV export | `payments`, `payment_sessions`, `orders` |
| `/admin/reports` | `AdminReportsPage` | Date-range analytics (verified revenue, GST collected, channel split, daily trend, top SKUs & categories), CSV & print exports | `orders`, `order_items`, `payments`, `products` |
| `/admin/coupons` | `AdminCouponsPage` | Promo code creation, min order, percentage/flat rules, active windows & usage counts | `coupons` |
| `/admin/customers` | `AdminCustomersPage` | Registered customer directory, order history, spend summary | `profiles`, `orders`, `addresses` |
| `/admin/staff` | `AdminStaffPage` | Role templates, per-staff grant/deny overrides, task delegation, staff notifications, password recovery | `user_roles`, `staff_role_templates`, `user_role_templates`, `staff_permission_overrides`, `staff_tasks` |
| `/admin/support` | `AdminSupportPage` | Return/exchange review (`approve`/`reject`/`complete`) & customer support tickets desk | `return_requests`, `support_tickets` |
| `/admin/reviews` | `AdminReviewsPage` | Product review moderation (approve/reject/delete, verified-purchase indicators) | `reviews` |
| `/admin/content` | `AdminContentPage` | Homepage hero, editorial banners, brand highlights & store CMS blocks | `site_content` |
| `/admin/shipping` | `AdminShippingPage` | Shipping methods, flat/threshold rates, estimated delivery windows | `shipping_methods` |
| `/admin/settings` | `AdminSettingsPage` | GST slabs & HSN defaults + public/private store configuration keys | `tax_settings`, `business_settings` |
| `/admin/activity` | `AdminActivityPage` | Notifications center + immutable `admin_activity_logs` audit viewer | `notifications`, `admin_activity_logs` |
