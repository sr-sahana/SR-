# TASKS.md

**Last Updated:** 2026-12-05

Statuses: `Not Started` | `In Progress` | `Blocked` | `Completed` | `Needs Verification`  
Priorities: `P0 (Critical)` | `P1 (High)` | `P2 (Medium)` | `P3 (Low)`

---

## Master Prompt Phase 1 – Alignment, Security Hygiene & Express Backend (`MP1-*`)

| Task ID | Title | Priority | Dependencies | Acceptance Criteria | Status |
|---|---|---|---|---|---|
| MP1-01 | Inspect repo, `ref/` assets, `src/`, and live Supabase schema/RPCs | P0 | None | Verified tables, 0 product rows, live RPCs (`is_admin`, `preview_checkout_quote`, `place_order`, `admin_adjust_variant_stock`) | Completed |
| MP1-02 | Protect `password.txt` & server secrets in `.gitignore` | P0 | MP1-01 | `password.txt`, `server/.env`, `server/.env.local` ignored | Completed |
| MP1-03 | Align `MANUAL_SUPABASE_SETUP.md`, `.env.example`, `ARCHITECTURE.md`, `DEPLOYMENT.md` | P0 | MP1-01 | Docs reference `database_setup_fixed.sql` & `server/` Express architecture | Completed |
| MP1-04 | Scaffold Node.js + Express.js backend in `server/` | P0 | MP1-03 | `helmet`, `cors`, JWT/RBAC middleware, `/api/health`, Phase 5 payment/shipping stubs | Completed |
| MP1-05 | Verify `server/` install, module check, `/api/health` + frontend lint/build | P0 | MP1-04 | `server/` loads & responds 200 on `/api/health`; `npm run lint` (0 errors) & `npm run build` pass | Completed |

---

## Master Prompt Phase 2 – Admin Completion (`MP2-*`)

| Task ID | Title | Priority | Dependencies | Acceptance Criteria | Status |
|---|---|---|---|---|---|
| MP2-01 | Core Admin Portal (15 pages) & Dark Editorial Luxury alignment | P0 | MP1-01 | Auth, Dashboard (verified revenue + charts), Products (filter/pagination/details/validation), Categories, Lines, Attributes, Suppliers, Inventory, Orders (date filter + refund status), Coupons, Customers, Staff Perms, CMS, Shipping, GST/Settings (`is_public`) | Completed |
| MP2-02 | Add Admin Review Moderation UI (`/admin/reviews`) | P1 | MP2-01 | Approve/reject moderated reviews & filter by status | Completed |
| MP2-03 | Add Admin Sales/Revenue/Order/Product Reports page (`/admin/reports`) | P1 | MP2-01 | Date-filtered revenue, order, product performance & CSV/print export | Completed |
| MP2-04 | Resolve 14 ESLint `react-hooks/exhaustive-deps` warnings in `src/pages/admin/*` | P2 | MP2-01 | `npm run lint` produces 0 errors and 0 warnings | Completed |

---

## Master Prompt Phase 3 – Customer Storefront (`MP3-*`)

| Task ID | Title | Priority | Dependencies | Acceptance Criteria | Status |
|---|---|---|---|---|---|
| MP3-01 | Dark Editorial Luxury Storefront & Account Portal | P0 | MP1-01 | `HomePage`, `ShopPage`, `ProductDetailPage`, `CartPage`, `CheckoutPage`, Customer Auth & `/account/*` | Completed |
| MP3-02 | Customer self-service order cancellation (pre-shipped) | P1 | MP3-01 | Atomic customer cancellation RPC + UI in `/account/orders/:orderNumber` | Not Started |
| MP3-03 | Expand departments (`accessories`, `footwear`), Trending & Combo offers (if confirmed) | P1 | Owner Confirmation | Non-destructive constraint update + Storefront UI | Blocked (Awaiting Confirmation) |

---

## Master Prompt Phase 4 – Staff Portal (`/staff/*`)

| Task ID | Title | Priority | Dependencies | Acceptance Criteria | Status |
|---|---|---|---|---|---|
| MP4-01 | Add Product Manager permission (`manage_products`) via migration | P0 | Owner Confirmation | Incremental SQL migration + RLS policies for permitted product/image updates | Not Started |
| MP4-02 | Implement `/staff/login` and permission-gated `/staff/*` routes | P0 | MP4-01 | Covers all 5 roles with backend RLS + Express middleware enforcement | Not Started |

---

## Master Prompt Phase 5 & 6 – Payments, GST, Shipping & Deployment

| Task ID | Title | Priority | Dependencies | Acceptance Criteria | Status |
|---|---|---|---|---|---|
| MP5-01 | Wire confirmed Razorpay / PayU endpoints in `server/` | P0 | Owner Credentials | Server-side order creation, signature & webhook verification | Needs Verification (Code & Test Keys Wired; `0004` SQL & `SUPABASE_SERVICE_ROLE_KEY` Pending) |
| MP5-02 | Wire confirmed Shiprocket / Delhivery / India Post in `server/` | P1 | Owner Credentials | Rate calculation, shipment creation, tracking sync | Blocked (Pending Courier Choice) |
| MP5-03 | Configure confirmed GSTIN, tax rates & HSN rules | P0 | Owner GST Details | Verified `tax_settings` values & GST invoice verification | Blocked (Pending GST Details) |
| MP6-01 | Live E2E, responsive, security, WCAG 2.2 AA QA & Deployment | P0 | MP2–MP5 | All user journeys & security checks verified and deployed | Not Started |
