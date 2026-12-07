# BUGS_AND_ISSUES.md

**Last Updated:** 2026-12-05

Track bugs, conflicts, missing assets/files, environment gaps, and resolution history.

---

| Issue ID | Description | Observation | Expected | Actual | Severity | Status | Resolution |
|---|---|---|---|---|---|---|---|
| ISS-001 | Initial greenfield codebase absence | Audited root on 2026-12-03 | Existing starter codebase | Only `ref/` existed | High | Resolved | Scaffolded React + Vite + Tailwind + Supabase SPA (`src/`) |
| ISS-002 | `ref/DESIGN.md` missing initially | Audited `ref/` on 2026-12-03 | Fashion `DESIGN.md` | Only smartphone `DESIGN_Technology.md` existed | Medium | Resolved | Saved `ref/DESIGN.md` (Dark Editorial Luxury) & applied `ed.*` tokens |
| ISS-003 | `ref/PROJECT_OVERVIEW.md` missing initially | Audited `ref/` on 2026-12-03 | `ref/PROJECT_OVERVIEW.md` | Only smartphone `OVERVIEW.md` existed | Low | Resolved | Saved `ref/PROJECT_OVERVIEW.md`; legacy docs cleaned from `ref/` |
| ISS-004 | `git` CLI not installed / not on PATH | Checked system PATH | Git available for VCS & GitHub | `git` not recognized | Medium | Open | Install Git before GitHub/Vercel deployment phase |
| ISS-005 | `supabase` CLI not installed globally | Checked `supabase --version` | Local Supabase CLI | Not installed globally | Low | Open | Use `npx supabase` or Supabase SQL Editor |
| ISS-006 | Root `database_setup.sql` moved/renamed | Inspected root & `supabase/migrations/` on 2026-12-05 | Consistent path in docs | Replaced by `supabase/migrations/database_setup_fixed.sql` | Low | Resolved | Updated `MANUAL_SUPABASE_SETUP.md`, `DATABASE_SCHEMA.md`, and `FILE_MAP.md` |
| ISS-007 | `password.txt` present in workspace root | Listed root directory on 2026-12-05 | Local credential files ignored by Git | `password.txt` exists in root | High | Mitigated | Added `password.txt`, `server/.env`, and `server/.env.local` to `.gitignore` |
| ISS-008 | Gaps vs `ref/PROJECT_OVERVIEW.md` & Master Prompt | Audited `src/` and `database_setup_fixed.sql` on 2026-12-05 | Express API, 5-role Staff Portal, Accessories/Footwear, Reviews moderation, Reports, Customer self-cancel | Express `server/` scaffolded in Phase 1; Phase 2–5 gaps (Admin Reviews/Reports, Accessories/Footwear depts, Staff Portal `/staff/*`, live payment/courier integrations) queued in `TASKS.md` | Medium | Open (Phased) | Phase 1 complete; Phase 2 Admin completion ready next |
| ISS-009 | GST status conflict (`Registered` vs `unconfirmed`) | `ref/PROJECT_OVERVIEW.md` §12 vs `tax_settings` seed | Confirmed GST rates, GSTIN, and HSN rules | `PROJECT_OVERVIEW.md` states `Registered` (rates pending); `tax_settings` defaults to `is_gst_enabled = false`, `unconfirmed` | Medium | Open (Awaiting Owner Data) | Keep GST toggle configurable in Admin until owner provides verified GSTIN & tax rates |
| ISS-010 | Admin Panel used light ivory (`sr.*`) vs Dark Editorial Luxury (`ed.*`) | Audited `AdminLayout.jsx`, `components/ui/*`, `pages/admin/*` | Dark Editorial Luxury (`#171717`/`#222120`/`#F4F0E9`/`#C99A58`) per §6 | Admin used `#F7F4EF`/`#FFFFFF`/`#171717` | Medium | Resolved | Restyled `components/ui/*`, `components/admin/*`, `ToastContext.jsx`, and all 15 `pages/admin/*` to `ed.*` tokens |
| ISS-011 | Dashboard revenue counted pending/simulated orders | Inspected `marketingAndSettingsService.js` L120-121 | Count only verified paid non-simulated payments (`§8`) | Summed all non-cancelled orders | High | Resolved | Updated `getDashboardOverview()` to verify `!p.is_simulated && (p.status === 'paid' || p.status === 'cod_collected')` |
| ISS-012 | Hardcoded "Udupi" location in Admin UI | Inspected `AdminLayout.jsx` L198 & `AdminSettingsPage.jsx` L35 | Neutral/confirmed location (`§2`, `§21`) | Displayed `Udupi Atelier · INR (₹)` | Low | Resolved | Updated `AdminLayout` header (`SR Clothing · INR (₹)`), `AdminSettingsPage` default (`India`), and `database_setup.sql` seeds |
