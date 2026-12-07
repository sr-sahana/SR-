# TESTING.md

**Last Updated:** 2026-12-05

---

## 1. Test Environment

- **OS:** Windows (PowerShell)
- **Node.js:** `v20.19.6`
- **npm / npx:** `11.7.0`
- **Build & Lint Tooling:** Vite `v7.3.8`, ESLint `v9.x` (`eslint-plugin-react-hooks`)

---

## 2. Executed Checks

| Test ID | Check Description | Command / Method | Expected | Actual | Result |
|---|---|---|---|---|---|
| T-P1-01 | Inspect workspace files & `ref/` | `Get-ChildItem -Recurse` | Identify existing codebase, `ref/` docs & visual mockup | Verified React/Vite/Tailwind app, `ref/DESIGN.md`, `ref/PROJECT_OVERVIEW.md`, and dark mockup `.jfif` | Pass |
| T-P1-02 | Verify Node & npm toolchain | `node -v; npm -v` | Node >= 18 and npm available | `v20.19.6`, `11.7.0` | Pass |
| T-P2-01 | ESLint across entire `src/` | `npm run lint` | 0 errors | 0 errors, 14 `react-hooks/exhaustive-deps` warnings in `src/pages/admin/*` | Pass |
| T-P2-02 | Vite production bundle build | `npm run build` | Clean `dist/` bundle | `✓ 1702 modules transformed`, `dist/assets/index-Bs3c2hYW.css` (41.23 kB), `dist/assets/index-BnxyAVTJ.js` (713.80 kB), built in 4.58s | Pass |
| T-DB-01 | Live Supabase REST read-only check | `GET /rest/v1/<table>` (anon/publishable key) | Core tables & seeds exist; RLS enforces protection | `brand_lines`, `categories` (10 rows), `sizes`, `colours`, `shipping_methods`, `business_settings`, `site_content` returned `200`; `products` has `0` rows | Pass |
| T-DB-02 | Live Supabase RPC signature check | `POST /rest/v1/rpc/<fn>` (safe empty/invalid calls) | `is_admin`, `preview_checkout_quote`, `place_order`, `admin_adjust_variant_stock` exist | `is_admin` returned `false`; `preview_checkout_quote` (`Cart is empty.`), `place_order` (`Please sign in...`), `admin_adjust_variant_stock` (`Admin privileges required...`) all live | Pass |
| T-SRV-01 | Install `server/` dependencies & module check | `cd server && npm install && npm run check` | Express app loads cleanly | Added 81 packages; `Express app module loaded cleanly.` | Pass |
| T-SRV-02 | Express `/api/health` & `/api/payments/create-order` probe | Ephemeral Node listener `fetch('/api/health')` & `POST /api/payments/create-order` | `200 ok` on health; `503` (until `server/.env` configured) on auth route | `HEALTH: 200 status ok`, `PAY_UNAUTH: 503` | Pass |
| T-P1A-01 | Final ESLint across `src/` after Admin Dark Editorial & `useCallback` updates | `npm run lint` | 0 errors, 0 warnings | 0 errors, 0 warnings | Pass |
| T-P1A-02 | Final Vite production build | `npm run build` | Clean `dist/` bundle | `✓ 1702 modules transformed`, `dist/assets/index-DXxukgfA.css` (36.50 kB), `dist/assets/index-BKgvjBsW.js` (731.33 kB), built in 5.37s | Pass |
| T-P1A-03 | Legacy light-theme class scan in Admin UI | `Select-String` on `src/pages/admin/*.jsx`, `src/components/admin/*.jsx`, `src/components/ui/*.jsx` | 0 legacy `bg-white`/`sr-*`/`Udupi` matches | 0 matches | Pass |

---

## 3. Pending Browser & End-to-End Verification

- Interactive Admin login & CRUD verification (`/admin/login`, product/variant creation, image upload to `product-media`, order status transitions, review moderation).
- Interactive Customer Storefront journey (`/`, `/shop`, `/product/:slug`, `/cart`, `/checkout`, `/account/orders`).
- Responsive viewport audit (375px, 768px, 1024px, 1440px) and keyboard/WCAG 2.2 AA accessibility audit.
- Staff Portal (`/staff/*`) & Express API endpoint tests once implemented.
