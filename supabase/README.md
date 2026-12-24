# Unified Supabase Database, Storage & Authentication Setup

The entire Nepal Civic Awareness application runs on **one unified Supabase project and PostgreSQL database**. All earlier phase-specific migration files have been consolidated into a single non-destructive, idempotent schema.

## Canonical Schema & Migrations

- **`supabase/schema.sql`** — Single source of truth containing all 33 tables, enums, indexes, functions, triggers, Row Level Security (RLS) policies, schema/table grants, all 6 storage buckets & policies, Google OAuth profile synchronization, and idempotent bilingual sample content (50 published articles + canonical tags). Zero `DROP TABLE` statements.
- **`supabase/migrations/202612310000_unified_schema.sql`** — Identical consolidated migration for Supabase CLI (`supabase db push`) on fresh projects or full idempotent schema verification.
- **`supabase/migrations/202701010001_google_oauth_profile_sync.sql`** — Lightweight additive upgrade migration for **already-provisioned** databases that only need to update `handle_new_auth_user()` and `handle_auth_user_updated()` for Google OAuth metadata (`name`/`full_name`, HTTPS-only `avatar_url`/`picture`, and `email_verified` sync).
- **`supabase/migrations/202701020001_grants_and_donations.sql`** — Non-destructive upgrade adding `public.campaign_donations`, `create_campaign_donation(...)`, and explicit `anon` / `authenticated` schema and table grants required alongside RLS.

### Fresh Supabase Project Setup
Run `supabase/schema.sql` once in the **Supabase SQL Editor** (or run `supabase db push` with the Supabase CLI).

### Upgrading an Existing Supabase Project
Do **not** drop tables or reset your database. Run `supabase/migrations/202701020001_grants_and_donations.sql` (and `202701010001_google_oauth_profile_sync.sql` if needed) in the SQL Editor to enable REST grants, persistent donations, and Google OAuth metadata syncing without touching existing records.

## Storage Buckets (6 total)

1. `awareness-posters` — Educational posters (10 MB max, JPEG/PNG/WebP/PDF).
2. `article-media` — Article illustrations (5 MB max, JPEG/PNG/WebP).
3. `user-avatars` — Authenticated user avatars scoped by `auth.uid()` (2 MB max, JPEG/PNG/WebP).
4. `org-verification-docs` — Private organization verification documents (5 MB max, PDF/JPEG/PNG/WebP).
5. `report-attachments` — Strictly private anonymous report attachments (5 MB max, server-only upload via `POST /api/reports`).
6. `campaign-media` — Campaign media assets (5 MB max, JPEG/PNG/WebP).

## Google OAuth & Authentication Setup

1. **Google Cloud Console**
   - Configure the OAuth consent screen (`External`, app name: *Nepal Civic Awareness Platform*).
   - Create an **OAuth 2.0 Client ID** (Application type: *Web application*).
   - Add the Supabase callback URL as an Authorized Redirect URI:
     ```
     https://<YOUR_PROJECT_REF>.supabase.co/auth/v1/callback
     ```
2. **Supabase Dashboard -> Authentication -> Providers -> Google**
   - Enable the **Google** provider.
   - Paste your **Client ID** and **Client Secret** (never commit these to source code or `VITE_*` variables).
3. **Supabase Dashboard -> Authentication -> URL Configuration**
   - **Site URL**: `https://<your-production-domain>.vercel.app`
   - **Redirect URLs**:
     - `https://<your-production-domain>.vercel.app/auth/callback`
     - `https://<your-production-domain>.vercel.app/verify-email`
     - `https://<your-production-domain>.vercel.app/reset-password`
     - `https://*-<your-vercel-team>.vercel.app/auth/callback` *(optional, for Vercel previews)*
     - `http://localhost:3000/auth/callback`
     - `http://localhost:3000/verify-email`
     - `http://localhost:3000/reset-password`

## Bootstrapping the First Super Admin & Child-Protection Handlers

Neither email registration nor Google OAuth can ever grant elevated roles. After signing in once with your designated account, promote it in the Supabase SQL Editor:

```sql
update public.role_assignments
set role = 'super_admin', reason = 'Initial platform bootstrap'
where user_id = '<AUTH_USER_UUID>';

update public.user_profiles
set can_handle_child_protection = true
where id = '<AUTH_USER_UUID>';
```
