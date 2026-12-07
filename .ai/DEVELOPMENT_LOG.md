# DEVELOPMENT_LOG.md

Chronological engineering log. Record date, phase, task, changes, affected files, DB changes, commands executed, and observed results.

---

## 2026-12-03 — Phase 1: Workspace Inspection, Audit & `.ai/` Memory Setup

- **Phase / Task:** Phase 1 (`P1-01` to `P1-04`)
- **Summary of Changes:** Audited `d:\E-commercesite`, `ref/` files, and local toolchain; created `.ai/` with all 13 project memory files.

---

## 2026-12-03 — Phase 1 (Step 5 Scope): Consolidated Database Script & Complete Admin Panel

- **Phase / Task:** Phase 1 (`P1-06`, `P1-07`, and Admin Panel Modules)
- **Summary of Changes:**
  - Scaffolded Vite + React 18 + Tailwind CSS + JavaScript project (`package.json`, `vite.config.js`, `tailwind.config.js`, `postcss.config.js`, `eslint.config.js`, `index.html`, `.env.example`, `public/sr-logo.png`).
  - Authored single consolidated `database_setup.sql` (12 sections: extensions, RBAC/audit/notifications, brand_lines/categories/suppliers/sizes/colours, products/images/variants/movements, customer commerce/coupons/shipping/tax_settings/business_settings/site_content, orders/order_items snapshots/payments/returns/reviews, indexes, triggers/RPCs, RLS policies, storage buckets/policies, initial safe seeds, admin bootstrap & verification queries).
  - Created `MANUAL_SUPABASE_SETUP.md` documenting manual Supabase SQL Editor execution and verification steps.
  - Built reusable UI primitives, `AuthContext` (with backend `user_roles` check), `ToastContext`, modular Supabase services, printable Receipt/Tax Invoice renderer, CSV export, and all 15 Admin Panel pages (`/admin/login` and `/admin/*`).
- **Database Changes:** `database_setup.sql` authored; manual execution in Supabase pending user action.
- **Env Config Update (15:24):** Added `.env.local` (ignored via `.gitignore`) and updated `src/lib/supabaseClient.js` + `.env.example` + `.ai/DEPLOYMENT.md` to support `VITE_SUPABASE_PUBLISHABLE_KEY` alongside `VITE_SUPABASE_ANON_KEY`.

---

## 2026-12-05 — Phase 2: `ref/DESIGN.md` Integration & Customer Storefront Implementation

- **Phase / Task:** Phase 2 (Customer Storefront, Checkout RPCs & Customer Account)
- **Summary of Changes:**
  - Saved `ref/DESIGN.md` (Dark Editorial Luxury blueprint) and added `ed.*` design tokens/gradients to `tailwind.config.js` and `src/index.css` while preserving Admin Portal `sr.*` tokens.
  - Added `preview_checkout_quote`, `place_order`, and `enforce_review_integrity` in `supabase/migrations/0002_storefront_place_order_and_customer_rpcs.sql` and synchronized `database_setup.sql` (Sections 8.9–8.10).
  - Implemented `src/services/storefrontService.js`, `src/context/StoreSettingsContext.jsx`, `src/context/CartContext.jsx`, `src/context/WishlistContext.jsx`, `src/lib/recentlyViewed.js`, and customer auth methods in `src/context/AuthContext.jsx`.
  - Built Dark Editorial Luxury Storefront UI components (`EditorialPrimitives.jsx`, `ProductCard.jsx`, `ProductGallery.jsx`, `VariantSelector.jsx`, `SizeGuideModal.jsx`, `StorefrontLayout.jsx`), Storefront pages (`HomePage`, `ShopPage`, `ProductDetailPage`, `CartPage`, `CheckoutPage`, `SupportPages`), and Customer Auth/Account pages (`CustomerAuthPages`, `CustomerGuard`, `AccountLayout`, `AccountOverviewPage`, `AccountOrdersPage`, `AccountWishlistAndRecentPages`).
  - Wired all routes in `src/App.jsx` and updated `index.html` and `.ai/` documentation.
- **Verification:** `npm run lint` passed with 0 errors (14 pre-existing `react-hooks/exhaustive-deps` warnings in `src/pages/admin/*`); `npm run build` succeeded cleanly (`dist/assets/index-Bs3c2hYW.css` 41.23 kB, `dist/assets/index-BnxyAVTJ.js` 713.80 kB).
- **Requirements Sync:** Saved owner-provided SR Clothing requirements to `ref/PROJECT_OVERVIEW.md` and updated `FILE_MAP.md`, `PROJECT_CONTEXT.md`, and `DECISIONS.md` (DEC-008).

---

## 2026-12-05 — Master Prompt Phase 1: Alignment, Security Hygiene & Express Backend Scaffold

- **Phase / Task:** Master Prompt Phase 1 (after owner confirmation)
- **Summary of Changes:**
  - Inspected live Supabase tables and RPCs read-only (`is_admin`, `preview_checkout_quote`, `place_order`, `admin_adjust_variant_stock` confirmed live; `products` has 0 rows).
  - Protected `password.txt` and `server/.env*` in `.gitignore`; aligned `MANUAL_SUPABASE_SETUP.md`, `.env.example`, `.ai/ARCHITECTURE.md`, and `.ai/DEPLOYMENT.md`.
  - Scaffolded Node.js + Express.js backend in `server/` (`package.json`, `.env.example`, `src/config/env.js`, `src/lib/supabaseAdmin.js`, `src/middleware/auth.js`, `src/middleware/errorHandler.js`, `src/routes/healthRoutes.js`, `paymentRoutes.js`, `shippingRoutes.js`, `src/app.js`, `src/index.js`).
- **Verification:** `server/` installed 81 packages cleanly; `npm run check` passed; `/api/health` returned HTTP 200 `{ status: 'ok' }`.

---

## 2026-12-05 — Phase 1 Master Prompt Alignment: Admin Dark Editorial Luxury, Revenue Integrity & 34-Section `database_setup.sql`

- **Phase / Task:** Phase 1 Master Prompt Execution (Steps 1A–1E after owner `confirm`)
- **Summary of Changes:**
  - Authored consolidated 34-section `database_setup.sql` (non-destructive, idempotent, preserving live tables & `place_order` RPCs) and updated `MANUAL_SUPABASE_SETUP.md` + `.ai/DATABASE_SCHEMA.md`.
  - Restyled `src/components/ui/*`, `src/components/admin/*`, `src/context/ToastContext.jsx` (memoized `toast`), and all 15 `src/pages/admin/*` pages to Dark Editorial Luxury (`ed.*` tokens) with header breadcrumbs and neutral store location copy.
  - Updated `dashboardService.getDashboardOverview()` in `src/services/marketingAndSettingsService.js` to compute verified paid non-simulated revenue only, and added Draft Products, Out-of-Stock Variants, Order Status Distribution, and Inventory Health breakdowns in `AdminDashboardPage.jsx`.
  - Added status filter, pagination, View Details modal, and publish validation to `AdminProductsPage.jsx`; added date range filters and payment/refund status controls to `AdminOrdersPage.jsx`; added `is_public` visibility toggles to `AdminSettingsPage.jsx`; fixed all 14 `react-hooks/exhaustive-deps` warnings.
- **Verification:** `npm run lint` passed with **0 errors, 0 warnings**; `npm run build` succeeded (`dist/assets/index-DXxukgfA.css` 36.50 kB, `dist/assets/index-BKgvjBsW.js` 731.33 kB); legacy light-theme scan across Admin files returned 0 matches.

---

## 2026-12-07 — Phase 5: Razorpay Payment Gateway Integration

- **Phase / Task:** Phase 5 (`MP5-01`)
- **Summary of Changes:**
  - Read Razorpay test credentials from `rzp-key.csv`, configured `server/.env` (keeping secrets out of frontend `VITE_*` variables), added `VITE_API_BASE_URL=http://localhost:5000` to `.env.local`, and ignored `rzp-key.csv` in `.gitignore`.
  - Authored `supabase/migrations/0004_razorpay_payment_integration.sql` adding `payment_sessions`, `payments.gateway_signature` / `gateway_method` / `gateway_metadata`, and `service_role`-only `place_razorpay_order(...)` RPC with idempotency and exact paise verification.
  - Updated `server/src/app.js` (capturing `req.rawBody` for webhook HMAC verification), `server/src/config/env.js`, `server/src/lib/supabaseAdmin.js` (Node 20 WebSocket transport stub + `createSupabaseUserClient`), `server/src/middleware/auth.js`, and created `server/src/lib/razorpayClient.js` + full `server/src/routes/paymentRoutes.js` (`GET /config`, `POST /create-order`, `POST /verify`, `POST /mark-failed`, `POST /webhook`).
  - Integrated Razorpay Checkout into `src/pages/storefront/CheckoutPage.jsx` via `src/lib/razorpay.js` and `src/services/paymentService.js`, and updated `AccountOrdersPage.jsx`, `AdminOrdersPage.jsx`, `invoiceRenderer.js`, and `staffRbacService.js`.
- **Verification:**
  - Razorpay live test API smoke test (`createRazorpayOrder`) created order `order_U91TO6O3ny2GoZ` (`100` paise `INR`).
  - `cd server && npm run check` passed; HTTP check verified `/api/health` (`razorpayConfigured: true`), `/api/payments/config` (`mode: test`), `401` on unauthenticated `/create-order` & `/verify`, and HMAC-SHA256 valid/tampered signature checks.
  - Frontend `npm run lint` (0 errors, 0 warnings) and `npm run build` succeeded (`dist/assets/index-D5KU3xrs.js` 844.51 kB).

---

## 2026-12-07 — Women's Collection Expansion (20 Products)

- **Summary of Changes:**
  - Authored [supabase/seed_women_20_products.sql](file:///d:/E-commercesite/supabase/seed_women_20_products.sql) and [server/scripts/syncWomen20Products.mjs](file:///d:/E-commercesite/server/scripts/syncWomen20Products.mjs) adding 4 subcategories (`women-sarees`, `women-jeans`, `women-shirts`, `women-sportswear`), `FREE` size, 5 luxury colours, 20 active Women's products (4 each across Sarees, Kurtis/Kurtas, Jeans, Shirts, Sportswear), 63 size × colour variants, and initial `inventory_movements`.
  - Attempted AI image generation via `image-generator` subagents across all 5 categories; all failed with `429 RESOURCE_EXHAUSTED` (quota resets in ~122h52m) and `C:` drive reported `0 GB` free. Left `product_images` unattached rather than inserting broken image paths.
- **Verification:** `cd server && node scripts/syncWomen20Products.mjs` exited `0` and reported `{"insertedProducts":20,"attachedImages":0,"insertedVariants":63,"totalActiveWomenProducts":22}`.

---

## 2026-12-07 — Multi-Port Portal Isolation (`apps/main`, `apps/admin`, `apps/staff`) & Admin Removal from Storefront

- **Summary of Changes:**
  - Created separate portal folders `apps/main/` (port `5173`), `apps/admin/` (port `5174`), and `apps/staff/` (port `5175`), backed by `vite.portal.config.js` and `scripts/devAll.mjs`.
  - Removed all Admin Panel / Portal / Store Administration buttons and links from `StorefrontLayout.jsx`, `AccountLayout.jsx`, and `AccountOverviewPage.jsx`, and isolated `MainApp.jsx` / `src/App.jsx` strictly to customer storefront & account routes.
  - Updated `AdminLayout.jsx`, `StaffProtectedRoute.jsx`, `StaffLoginPage.jsx`, `tailwind.config.js`, `eslint.config.js`, `package.json`, `.env.local`, `.env.example`, `server/.env`, and `server/.env.example` (allowing CORS for `5173`, `5174`, `5175`).
- **Verification:** `npm run lint` (`eslint src apps`) passed with 0 errors/warnings; `npm run build` cleanly built `dist/main/`, `dist/admin/`, and `dist/staff/`. Zero `/admin` references remain in Main Storefront files.

---

## 2026-12-07 — Admin Portal Completion (Reports, Payments, Reviews, Support)

- **Summary of Changes:**
  - Created `src/services/adminExtendedService.js` and 4 new Admin pages: `AdminReportsPage.jsx` (`/admin/reports`), `AdminPaymentsPage.jsx` (`/admin/payments`), `AdminReviewsPage.jsx` (`/admin/reviews`), and `AdminSupportPage.jsx` (`/admin/support`).
  - Wired all 4 routes in `apps/admin/AdminApp.jsx`, added sidebar navigation items in `src/components/admin/AdminLayout.jsx`, added quick action in `AdminDashboardPage.jsx`, and extended `STATUS_TONE_MAP` in `src/components/ui/Display.jsx`.
- **Verification:** `npm run lint` (`eslint src apps`) passed with 0 errors/warnings; `npm run build` cleanly built `dist/main`, `dist/admin`, and `dist/staff`.

---

## 2026-12-07 — Admin Portal Completion (Profile, Recovery, Bulk Products, Gallery Sort, Cycle Guard, Supplier Inspect)

- **Summary of Changes:**
  - Created `src/pages/admin/AdminProfilePage.jsx` (`AdminProfilePage` for profile details + password update, and `AdminResetPasswordPage` for `/reset-password` callback on `:5174`), wired routes in `apps/admin/AdminApp.jsx`, added "Forgot password?" toggle in `src/pages/admin/AdminLoginPage.jsx`, and added "My Profile" sidebar item + header profile dropdown in `src/components/admin/AdminLayout.jsx`.
  - Added `bulkUpdateProductStatus`, `reorderProductImages`, and `sort_order` sorting in `src/services/productService.js`; added multi-select bulk status bar (with active publish validation) and explicit gallery image ordering (`Earlier`/`Later`) in `src/pages/admin/AdminProductsPage.jsx`.
  - Added descendant-exclusion circular hierarchy guard (`getDescendantIds`) in `src/pages/admin/AdminCategoriesPage.jsx`.
  - Added Supplier Inspect modal in `src/pages/admin/AdminSuppliersPage.jsx` displaying linked `products` and recent `inventory_movements`.
  - Created `.ai/admin-modules.md` and updated `.ai/CURRENT_STATE.md`, `.ai/FILE_MAP.md`, and `.ai/DEVELOPMENT_LOG.md`.
- **Verification:** `npm run lint` (`eslint src apps`) exited `0` with 0 errors/warnings; `npm run build` built `dist/main/assets/index-i6YY_HfD.js` (577.56 kB), `dist/admin/assets/index-DWAtzRTF.js` (661.81 kB), and `dist/staff/assets/index-DFcaK56i.js` (503.53 kB).

---

## 2026-12-07 — Admin Dashboard & Light Warm-Ivory Shell Redesign

- **Summary of Changes:**
  - Converted `ed.*` colors in [tailwind.config.js](file:///d:/E-commercesite/tailwind.config.js) and [index.css](file:///d:/E-commercesite/src/index.css) to CSS RGB channel variables so `.admin-light` (wrapped around [AdminApp.jsx](file:///d:/E-commercesite/apps/admin/AdminApp.jsx)) renders the light warm-ivory/charcoal theme across the Admin Portal (`:5174`) without affecting Dark Editorial Luxury on Main (`:5173`) or Staff (`:5175`).
  - Updated [Display.jsx](file:///d:/E-commercesite/src/components/ui/Display.jsx), expanded `dashboardService.getDashboardOverview()` and added `dashboardService.getSidebarCounts()` in [marketingAndSettingsService.js](file:///d:/E-commercesite/src/services/marketingAndSettingsService.js), redesigned [AdminLayout.jsx](file:///d:/E-commercesite/src/components/admin/AdminLayout.jsx), redesigned [AdminDashboardPage.jsx](file:///d:/E-commercesite/src/pages/admin/AdminDashboardPage.jsx), and wired `?q=` / `?new=1` query params into [AdminProductsPage.jsx](file:///d:/E-commercesite/src/pages/admin/AdminProductsPage.jsx) and [AdminOrdersPage.jsx](file:///d:/E-commercesite/src/pages/admin/AdminOrdersPage.jsx).
- **Verification:** `npm run lint` (`eslint src apps`) exited `0` with 0 errors/warnings; `npm run build` exited `0`, building `dist/main` (`index-De1HlywV.js` 577.56 kB), `dist/admin` (`index-CiA7rido.js` 678.05 kB), and `dist/staff` (`index-CMyO8g6-.js` 503.53 kB).
