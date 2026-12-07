# DEVELOPMENT_RULES.md

**Last Updated:** 2026-12-03

Mandatory engineering standards for all contributors and AI coding agents working on SR Clothing.

---

## 1. Visual & Brand Standards
- **Palette:** Strict adherence to Black (`#171717`), Ivory (`#F7F4EF`), Gold (`#D6B76A`), White (`#FFFFFF`), plus accessible semantic status colors. Gold is a refined accent only.
- **Typography:** `Playfair Display` for display/editorial headings; `DM Sans` or `Inter` for UI/body text. Use tabular numerals (`tabular-nums`) for prices and SKUs.
- **Zero Legacy Contamination:** Never include smartphone terminology, electronics specs, crimson tech palettes, or third-party brands (`LuxeCart`, etc.).
- **Truthfulness:** Never fabricate product claims, reviews, ratings, discounts, GSTIN/tax rates, or store policies.

## 2. File Organization & Naming Conventions
- React components: `PascalCase.jsx` (e.g., `ProductCard.jsx`, `VariantSelector.jsx`).
- Hooks & utilities: `camelCase.js` (e.g., `useProducts.js`, `formatters.js`).
- Service modules: `camelCaseService.js` in `src/services/`.
- SQL migrations: `supabase/migrations/NNNN_descriptive_snake_case.sql`.
- Keep components focused and single-purpose; extract shared logic into reusable components or hooks rather than duplicating code.

## 3. JavaScript & Tailwind CSS Standards
- Write clean, modular ES modules (`.js` / `.jsx`).
- Centralize design tokens in `tailwind.config.js` and CSS variables in `src/index.css`.
- Always provide loading, empty, and error states for async views.
- Respect `prefers-reduced-motion` for all CSS/JS animations.

## 4. Database & Security Rules
- All schema changes must go into versioned SQL migrations in `supabase/migrations/` and be documented in `.ai/DATABASE_SCHEMA.md`.
- Enable Row Level Security (`ENABLE ROW LEVEL SECURITY`) on **every** application table.
- Never trust client-supplied prices, discounts, shipping fees, totals, or user roles. Enforce checkout calculations and stock updates inside PostgreSQL `SECURITY DEFINER` transactions (`place_order`).
- Never store raw payment card numbers or expose `service_role` / payment secrets in frontend code.
- Clearly label simulated payments as test transactions (`is_simulated = true`).
- Validate uploaded file MIME types and sizes before uploading to Supabase Storage.

## 5. Accessibility (WCAG 2.2 AA) & Responsiveness
- Every interactive control must be keyboard-operable with visible focus rings (`:focus-visible`).
- Do not rely on color alone to convey stock, selected, or error status.
- Provide meaningful `alt` text for product/editorial images; mark decorative graphics `aria-hidden="true"`.
- Maintain >= 44×44 px touch targets on mobile and prevent horizontal overflow across 375px–1440px+ viewports.

## 6. Testing & Documentation Synchronization
- Run build (`npm run build`) and relevant functional/security checks after each major feature.
- Never mark incomplete or untested work as completed.
- **Before ending any session**, update: `CURRENT_STATE.md`, `PROGRESS.md`, `TASKS.md`, `FILE_MAP.md`, `DEVELOPMENT_LOG.md`, and (when applicable) `DATABASE_SCHEMA.md`, `BUGS_AND_ISSUES.md`, `DECISIONS.md`, `TESTING.md`, `DEPLOYMENT.md`.
