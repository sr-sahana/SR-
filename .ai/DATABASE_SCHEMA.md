# DATABASE_SCHEMA.md

**Last Updated:** 2026-12-05  
**Database Engine:** PostgreSQL (via Supabase)  
**Consolidated Script:** `database_setup.sql` (34 ordered sections; mirrored in `supabase/migrations/database_setup_fixed.sql`)

> **Database Protection Rule:** Live Supabase tables, seeds, and RPCs are already deployed. Never re-run full setup blindly, drop tables, or overwrite RLS policies without inspecting live state first.

---

## 1. Entity Overview (29 Tables in `database_setup.sql`)

1. `profiles` — Extended user profile linked 1:1 to `auth.users`
2. `user_roles` — Role assignment (`customer`, `staff`, `admin`)
3. `staff_permissions` — Granular permissions per staff user
4. `staff_activity_logs` — Audit trail for admin/staff actions
5. `admin_notifications` — Alert center (`low_stock`, `new_order`, `return_request`, `system`)
6. `brand_lines` — Single-brand SR Clothing house lines / sub-collections
7. `categories` — Hierarchical departments (`men`, `women`, `kids`, `unisex`) & subcategories
8. `suppliers` — Garment/textile dealers & suppliers for procurement
9. `sizes` — Configurable apparel sizes + `measurements` JSON for size charts
10. `colours` — Configurable fabric colours with `#RRGGBB` hex swatches
11. `products` — Clothing products (fabric, fit, pattern, care, HSN, MRP, selling price, tax override, flags)
12. `product_images` — Multi-image product gallery linked to `product-media` Storage bucket
13. `product_variants` — Size × Colour SKU matrix with independent stock, thresholds, and price/MRP overrides
14. `inventory_movements` — Auditable stock ledger linked to variants, suppliers, and orders
15. `addresses`, `wishlists`, `wishlist_items`, `carts`, `cart_items` — Customer commerce tables prepared for Phase 3
16. `coupons` — Percentage/fixed promotional codes with min order, max cap, usage limits, validity dates
17. `shipping_methods` — Configurable Standard/Express delivery rates, free thresholds, ETA, and zones
18. `tax_settings` — Configurable GST, CGST, SGST, IGST settings (defaults to `is_gst_enabled = false`, `unconfirmed`)
19. `business_settings` — Store profile, return/exchange rules, social links (`is_public` flag)
20. `site_content` — CMS banners, announcement bar, story, and policy blocks
21. `orders` — Customer order header with address/tax/GST invoice snapshots and fulfillment statuses
22. `order_items` — Immutable line snapshot (`product_name`, `brand_line_name`, `supplier_name_snapshot`, `sku`, `hsn_code_snapshot`, `size_label`, `colour_name`, `mrp_price_snapshot`, `unit_price`, `tax_rate_snapshot`, `tax_amount_snapshot`)
23. `payments` — Payment records (COD, clearly labelled simulated methods, future Razorpay fields)
24. `return_requests` — Customer return/exchange requests and admin review statuses
25. `reviews` — Moderated product ratings & verified-purchase reviews

---

## 2. Database Functions, Triggers & Storage (in `database_setup.sql`)

- **Triggers:** `handle_updated_at()`, `handle_new_user()` (auto-creates profile + `'customer'` role), `notify_on_new_order()`, `notify_on_return_request()`, `enforce_review_integrity()` (sets `moderation_status = 'pending'` and computes `is_verified_purchase` server-side).
- **RBAC Helpers (`SECURITY DEFINER`):** `is_admin()`, `is_staff()`, `has_staff_permission(text)`.
- **Transactional Admin & Storefront RPCs:** `log_admin_activity(...)`, `set_primary_product_image(...)`, `admin_adjust_variant_stock(...)`, `admin_cancel_order(...)`, `preview_checkout_quote(...)`, and `place_order(...)` (locks variants `FOR UPDATE`, validates stock/coupons/shipping/tax server-side, snapshots `orders`/`order_items`, records `payments`, decrements stock, writes `inventory_movements`, clears persisted cart).
- **Incremental Migrations:** Also mirrored in `supabase/migrations/0002_storefront_place_order_and_customer_rpcs.sql`, `0003_phase3_staff_rbac_and_operations.sql`, and `0004_razorpay_payment_integration.sql` (adds `payment_sessions`, `payments` gateway metadata columns `gateway_signature`/`gateway_method`/`gateway_metadata`, and `service_role`-only `place_razorpay_order` RPC).
- **Storage Buckets:** `product-media` and `site-assets` (public read, 5 MB limit, Admin-only write/delete).

---

## 3. Execution & Verification Status (Verified 2026-12-05)

Read-only REST and RPC verification against the live Supabase project confirmed:
- **Tables Verified Accessible / Deployed:** `brand_lines` (seeded), `categories` (10 seeded rows: Men, Women, Kids + subcategories), `sizes` (seeded), `colours` (seeded), `shipping_methods` (seeded), `business_settings` (seeded: `store_profile`, `return_policy`, `social_links`), `site_content` (seeded), `products`, `product_images`, `product_variants`, `reviews`, `coupons`, `profiles`, `orders`, `tax_settings`.
- **Catalogue State:** `products` currently has `0` rows (empty catalogue, ready for Admin seeding/entry).
- **RPCs Verified Live:** `is_admin()`, `preview_checkout_quote(...)`, `place_order(...)`, and `admin_adjust_variant_stock(...)` all exist and enforce expected auth/validation checks.
