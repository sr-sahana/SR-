# SR Clothing — Manual Supabase Setup & Verification Guide

> **Important Database Safety Rule:** Do **not** blindly re-run the setup script or drop tables on a Supabase project that already has tables and data. Take a backup first, inspect your existing schema, and use incremental migrations when upgrading an existing database.

---

## 1. Prerequisites & Backup
- Hosted Supabase project (PostgreSQL 15+) with Supabase Auth and Storage enabled.
- **Before running any SQL on an existing database:** inspect `information_schema.tables` and create a backup/snapshot in Supabase Dashboard.

## 2. Fresh Install vs. Existing Database Path
- **Fresh Database:** Execute the 34-section consolidated [database_setup.sql](file:///d:/E-commercesite/database_setup.sql) in **Supabase Dashboard → SQL Editor → New query**.
- **Existing Database (already created via `supabase/migrations/database_setup_fixed.sql`):** All 29 tables, triggers, RPCs, RLS policies, Storage buckets, and initial seeds are already deployed. Only execute incremental migrations when new columns/tables are introduced.

## 3. Step-by-Step SQL Editor Execution (Fresh Setup)
1. Open **Supabase Dashboard → SQL Editor → New query**.
2. Paste the contents of [database_setup.sql](file:///d:/E-commercesite/database_setup.sql).
3. Click **Run** and inspect the output for any SQL errors.
4. **Manual Storage Check (Section 34):** If your Supabase role restricts direct SQL inserts into `storage.buckets`, open **Storage** in the Dashboard and manually create public buckets named `product-media` and `site-assets` (5 MB limit, image MIME types).

## 4. Verification Queries (Run in SQL Editor)
```sql
-- 1. Confirm all 29 SR Clothing tables exist
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;

-- 2. Confirm foreign keys & indexes
SELECT conname, conrelid::regclass AS table_name
FROM pg_constraint
WHERE contype = 'f' AND connamespace = 'public'::regnamespace
ORDER BY table_name;

-- 3. Confirm Row Level Security is enabled on every public table
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 4. Confirm Storage buckets & policies
SELECT id, name, public, file_size_limit
FROM storage.buckets
WHERE id IN ('product-media', 'site-assets');
```

## 5. Create & Verify First Administrator
1. In **Supabase Dashboard → Authentication → Users → Add user → Create new user**, enter your admin email and strong password (enable **Auto Confirm User**).
2. In **SQL Editor**, run only:
   ```sql
   UPDATE public.user_roles
   SET role = 'admin', updated_at = now()
   WHERE user_id = (SELECT id FROM auth.users WHERE email = 'your-admin@example.com');
   ```
3. Verify:
   ```sql
   SELECT p.email, ur.role, p.is_active
   FROM public.profiles p
   JOIN public.user_roles ur ON ur.user_id = p.id;
   ```

## 6. Configure Environment Variables & Test Connection
1. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (never put `service_role` keys in `VITE_*`).
2. Start the frontend (`npm run dev`) and sign in at `/admin/login`.
