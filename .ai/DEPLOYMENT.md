# DEPLOYMENT.md

**Last Updated:** 2026-12-05  
**Deployment Status:** Not Deployed (Local Development)

> **Security Rule:** Never store actual API keys, service-role keys, database passwords, or payment secrets in this file, `password.txt`, or Git.

---

## 1. Target Infrastructure

| Service | Purpose | Status |
|---|---|---|
| **GitHub** | Source control, migration history, PR/branch workflow | Pending (`git` CLI installation + repo creation needed) |
| **Vercel** | Frontend React + Vite SPA hosting | Pending Phase 6 |
| **Node.js Host (Render / Railway / VPS)** | Trusted `server/` Express.js API hosting | Pending Phase 6 |
| **Supabase** | Hosted PostgreSQL, Auth, Storage (`product-media`, `site-assets`), RLS & RPCs | Connected (Live tables & RPCs verified) |

---

## 2. Required Environment Variable Names

### Frontend (`.env.local` / Vercel — Publicly Exposed)
- `VITE_SUPABASE_URL` — Supabase project HTTPS URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` (or `VITE_SUPABASE_ANON_KEY`) — Supabase public key (protected by RLS)
- `VITE_API_BASE_URL` — Base URL of the Node.js + Express.js backend (e.g., `http://localhost:5000`)

### Backend (`server/.env` — Server-Only, NEVER prefix with `VITE_`)
- `PORT` — Express HTTP port (default `5000`)
- `FRONTEND_ORIGIN` — Allowed CORS origin(s) for the React SPA
- `SUPABASE_URL` — Supabase project HTTPS URL
- `SUPABASE_PUBLISHABLE_KEY` — Supabase public key for JWT validation
- `SUPABASE_SERVICE_ROLE_KEY` — Privileged server-only key (never committed or exposed)
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` — Phase 5 (when confirmed)
- `PAYU_MERCHANT_KEY`, `PAYU_MERCHANT_SALT` — Phase 5 (when confirmed)
- `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD` / `DELHIVERY_API_TOKEN` — Phase 5 (when confirmed)

---

## 3. Build & Run Commands

- **Frontend:** `npm install`, `npm run lint`, `npm run build` (`dist/`)
- **Backend (`server/`):** `cd server && npm install`, `npm run start` (or `npm run dev`)
- **SPA Routing Rewrite (`vercel.json`):** Rewrite `/(.*)` to `/index.html` so React Router paths (`/shop`, `/admin/*`, `/staff/*`, `/account/*`) resolve cleanly on hard refresh.

---

## 4. Database Setup & Rollback Procedure

1. Never re-run `supabase/migrations/database_setup_fixed.sql` against a live populated database.
2. Apply incremental numbered migrations from `supabase/migrations/` sequentially after reviewing impact.
3. **Rollback:**
   - **Frontend/Backend:** Roll back to previous deployment commit/build.
   - **Database:** Take a Supabase point-in-time/backup snapshot before applying any schema migration; include reversible SQL notes per migration.
