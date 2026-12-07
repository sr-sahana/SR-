# DECISIONS.md

Record every architectural decision and reference conflict resolution.

---

## DEC-001: Greenfield Build Instead of Existing Codebase Transformation
- **Date:** 2026-12-03
- **Decision:** Initialize SR Clothing as a clean greenfield React + Vite + Tailwind CSS + JavaScript + Supabase application rather than refactoring an existing smartphone repo.
- **Context:** Workspace inspection confirmed `d:\E-commercesite` contained only `ref/`.
- **Consequences:** Scaffolded `package.json`, `vite.config.js`, `tailwind.config.js`, and `src/` cleanly for SR Clothing.

## DEC-002: Conflict Resolution — Brand, Category & Visual Theme
- **Date:** 2026-12-03
- **Decision:** Supersede all smartphone identity, crimson/burgundy tech palette, Space Grotesk font, and smartphone comparison features in `ref/OVERVIEW.md` and `ref/DESIGN_Technology.md` with SR Clothing's luxury fashion direction (`#171717`, `#F7F4EF`, `#D6B76A`, `#FFFFFF`, `Playfair Display`, `DM Sans`/`Inter`).

## DEC-003: `ref/DESIGN.md` Supplied & Adopted (Dark Editorial Luxury)
- **Date:** 2026-12-03 (Updated 2026-12-05)
- **Decision:** Initially `ref/DESIGN.md` was absent. On 2026-12-05 the user provided the complete SR Clothing Dark Editorial Luxury specification (`ref/DESIGN.md`). Saved to `ref/DESIGN.md` and adopted its exact Dark Editorial Luxury tokens (`ed.*`: `#171717` canvas, `#222120` surface, `#2A2826` raised, `#F4F0E9` ivory primary text, `#C99A58` / `#E0B978` champagne gold accents) for the Customer Storefront while preserving `sr.*` light-ivory workspace tokens for `/admin/*`.

## DEC-004: Consolidated `database_setup.sql` & Expanded 29-Table Schema
- **Date:** 2026-12-03
- **Decision:** Consolidate the entire PostgreSQL schema, functions, triggers, RLS policies, Storage buckets/policies, and initial configuration seeds into a single ordered `database_setup.sql` file for manual Supabase SQL Editor execution, expanding to 29 tables (`brand_lines`, `suppliers`, `tax_settings`, `admin_notifications`, `staff_activity_logs`, `shipping_methods`, `business_settings`, plus all 22 core commerce tables).
- **Context:** Step 5 Admin Panel + Database specification requires single-file manual setup plus house line/brand management, supplier/dealer procurement tracking, configurable GST/CGST/SGST/IGST, and admin notifications.
- **Reason:** Single ordered SQL file simplifies manual execution in Supabase SQL Editor while maintaining full normalization and historical snapshots in `orders` and `order_items`.

## DEC-005: Single-Brand Adaptation for Brand & Supplier Modules
- **Date:** 2026-12-03
- **Decision:** Adapt "Brand Management" to **House Lines / Sub-Collections** (`brand_lines`, e.g., *SR Signature*, *SR Essentials*) and "Dealer/Supplier Management" to backend garment/fabric procurement (`suppliers`) rather than creating a multi-brand/multi-vendor marketplace.
- **Reason:** Preserves SR Clothing's confirmed single-brand identity while delivering full procurement and collection management capabilities.

## DEC-006: Unconfirmed Business Policies & GST Guardrail
- **Date:** 2026-12-03
- **Decision:** Default `tax_settings` to `is_gst_enabled = false`, `gst_registration_status = 'unconfirmed'`, `0%` tax rates, and no GSTIN. Printable documents display **ORDER RECEIPT** unless Admin explicitly enables GST and provides a verified GSTIN.

## DEC-007: Storefront Server-Side Quote & Atomic `place_order` RPC
- **Date:** 2026-12-05
- **Decision:** Added `preview_checkout_quote`, `place_order`, and `enforce_review_integrity` to both `supabase/migrations/0002_storefront_place_order_and_customer_rpcs.sql` and `database_setup.sql` (Sections 8.9–8.10). Checkout calculates subtotal, coupon discount, shipping, GST, stock deduction, `inventory_movements`, and simulated payment records atomically in PostgreSQL `SECURITY DEFINER` transactions.

## DEC-008: `ref/PROJECT_OVERVIEW.md` Recorded & Pending Confirmations Tracked
- **Date:** 2026-12-05
- **Decision:** Saved the owner-supplied SR Clothing Project Overview to `ref/PROJECT_OVERVIEW.md` (superseding the legacy smartphone `ref/OVERVIEW.md` file). Pending business decisions (Accessories/Footwear categories, 5 Staff roles `/staff/*`, Node.js + Express.js API layer, Razorpay/PayU strategy, Shiprocket/Delhivery/India Post strategy, GST tax rates/GSTIN details, and customer order cancellation) remain tracked in `PROJECT_CONTEXT.md` pending owner confirmation before altering existing schema/backend architecture.

## DEC-009: Phase 1 Node.js + Express.js Trusted Backend Scaffold (`server/`)
- **Date:** 2026-12-05
- **Decision:** Scaffolded an isolated Node.js + Express.js ESM backend inside `server/` (`server/package.json`, `helmet`, `cors`, Supabase JWT + `user_roles` / `staff_permissions` middleware, `/api/health`, and `501` Phase 5 payment/shipping stubs) rather than mixing server dependencies into the Vite frontend `package.json`.
- **Consequences:** Preserves clean frontend/backend separation, supports Supabase JWT verification + future `SUPABASE_SERVICE_ROLE_KEY` operations without exposing secrets to Vite, and unblocks Phase 5 Razorpay/PayU/Shiprocket/Delhivery integrations.

## DEC-010: Phase 1 Master Prompt Reconciliation (Admin Theme, Revenue Rule, Location & SQL Strategy)
- **Date:** 2026-12-05
- **Decision:** Identified four reconciliation items from the Phase 1 Master Development Prompt before modifying any Admin code:
  1. **Admin Design System:** Admin Portal (`AdminLayout.jsx`, `components/ui/*`, `pages/admin/*`) currently uses light ivory (`sr.*`), whereas Phase 1 Master Prompt §6 specifies Dark Editorial Luxury (`ed.*`: `#171717`, `#222120`, `#2A2826`, `#F4F0E9`, `#C99A58`). Pending owner sign-off to convert Admin UI to Dark Editorial Luxury.
  2. **Dashboard Revenue Calculation:** `dashboardService.getDashboardOverview()` currently sums all non-cancelled orders instead of strictly verified paid non-simulated orders (`payments.status IN ('paid','cod_collected') AND is_simulated = false`) per §8.
  3. **Unconfirmed "Udupi" Location Copy:** `AdminLayout.jsx` (`Udupi Atelier · INR (₹)`) and `AdminSettingsPage.jsx` fallback (`Udupi, Karnataka, India`) assume an older unconfirmed location; must be neutral (`SR Clothing · INR`) until confirmed.
  4. **Existing Storefront Preservation:** Customer Storefront (`src/pages/storefront/*`, `src/pages/customer/*`) already exists from prior turns; per §3/§37 ("preserve existing working code"), keep it intact while focusing Phase 1 upgrades strictly on the Admin Panel and non-destructive DB alignment.
