# ARCHITECTURE.md

**Last Updated:** 2026-12-05  
**Architecture Status:** Phase 1 Aligned (React + Vite Frontend + Node.js/Express Trusted API + Supabase PostgreSQL/Auth/Storage)

---

## 1. High-Level System Architecture

SR Clothing follows a **three-portal React Single-Page Application (SPA)** backed by **Supabase** (PostgreSQL + Auth + Storage + RLS + Transactional RPCs) and a **trusted Node.js + Express.js REST API (`server/`)** for server-side payment verification, webhooks, courier integrations, and privileged orchestration:

```text
+-------------------------------------------------------------------+
|                   React + Tailwind CSS Frontend                   |
|  +--------------------+  +------------------+  +---------------+  |
|  | Customer Storefront|  |  Admin Portal    |  | Staff Portal  |  |
|  | / , /shop, /product|  |  /admin/*        |  | /staff/*      |  |
|  | /cart, /checkout   |  |  Full Store Ctrl |  | (Phase 4)     |  |
|  | /account/*         |  +------------------+  +---------------+  |
+-------------------------------------------------------------------+
        | HTTPS (Anon/Publishable + JWT)        | HTTPS (JWT Bearer)
        v                                       v
+-------------------------------+   +-------------------------------+
|       Supabase Platform       |   |  Node.js + Express API        |
|  PostgreSQL + RLS + RPCs      |   |  server/src/*                 |
|  Supabase Auth + Storage      |<->|  Payments / Webhooks /        |
|  (product-media, site-assets) |   |  Courier APIs (Phase 5)       |
+-------------------------------+   +-------------------------------+
```

---

## 2. Repository Structure

```text
d:\E-commercesite\
├── .ai/                          # Permanent 13-file AI project memory
├── ref/                          # Reference documents & mockup image (DESIGN.md, PROJECT_OVERVIEW.md)
├── public/                       # Static public assets (favicon, sr-logo.png)
├── supabase/
│   └── migrations/               # database_setup_fixed.sql & incremental 0002_*.sql
├── server/                       # Trusted Node.js + Express.js REST API
│   ├── src/
│   │   ├── config/               # Environment & integration readiness config
│   │   ├── lib/                  # Supabase server clients (anon & service-role)
│   │   ├── middleware/           # JWT auth, role/permission RBAC, error handling
│   │   ├── routes/               # /api/health, /api/payments (Phase 5 stubs), /api/shipping (Phase 5 stubs)
│   │   ├── app.js                # Express app setup (helmet, cors, json, routes)
│   │   └── index.js              # HTTP server entry point
│   ├── .env.example
│   └── package.json
├── src/                          # React + Vite + Tailwind SPA
│   ├── components/
│   │   ├── ui/                   # Admin UI primitives (sr.* tokens)
│   │   ├── admin/                # AdminGuard, AdminLayout
│   │   └── storefront/           # StorefrontLayout, EditorialPrimitives, ProductCard, ProductGallery, VariantSelector, SizeGuideModal
│   ├── context/                  # AuthContext, CartContext, WishlistContext, StoreSettingsContext, ToastContext
│   ├── lib/                      # supabaseClient, formatters, csvExport, invoiceRenderer, recentlyViewed
│   ├── pages/
│   │   ├── storefront/           # HomePage, ShopPage, ProductDetailPage, CartPage, CheckoutPage, SupportPages
│   │   ├── customer/             # CustomerAuthPages, CustomerGuard, AccountLayout, AccountOverviewPage, AccountOrdersPage, AccountWishlistAndRecentPages
│   │   └── admin/                # AdminLoginPage + 15 Admin management pages
│   ├── services/                 # Supabase data access layer
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css                 # Tailwind directives + Admin (sr.*) & Storefront (ed.*) tokens
├── .env.example
├── index.html
├── MANUAL_SUPABASE_SETUP.md
├── package.json
├── tailwind.config.js
└── vite.config.js
```

---

## 3. Authentication & Role-Based Authorization (RBAC)

### Roles (`user_roles.role`)
1. `customer` — Default role assigned automatically via `handle_new_user()` trigger on `auth.users` insert.
2. `staff` — Assigned only by `admin`. Capabilities restricted by rows in `staff_permissions`.
3. `admin` — Full store authority. Bootstrapped only via secure SQL, never via public signup.

### Security Boundaries
1. **PostgreSQL RLS & `SECURITY DEFINER` RPCs:** All table access and checkout calculations (`preview_checkout_quote`, `place_order`, `admin_adjust_variant_stock`, `admin_cancel_order`) are enforced inside PostgreSQL.
2. **Trusted Express API (`server/`):** Verifies Supabase user JWTs via `supabase.auth.getUser(token)`, checks `user_roles` + `profiles.is_active` + `staff_permissions`, and holds server-only secrets (`SUPABASE_SERVICE_ROLE_KEY`, future Razorpay/PayU/Shiprocket/Delhivery secrets) strictly on the backend.
3. **No Exposed Secrets:** Frontend uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.

---

## 4. API Design (`server/`)

- `GET /api/health` — Returns service health, Supabase config status, and Phase 5 gateway/courier readiness booleans (no secrets).
- `POST /api/payments/create-order`, `POST /api/payments/verify`, `POST /api/payments/webhook` — Authenticated / signed endpoints (Phase 5 stubs returning `501` until Razorpay/PayU credentials are confirmed).
- `GET /api/shipping/rates`, `POST /api/shipping/shipments` — Courier integration endpoints (Phase 5 stubs returning `501` until Shiprocket/Delhivery/India Post credentials are confirmed).
