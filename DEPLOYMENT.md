# Production Deployment Guide — Nepal Civic Awareness Platform

This guide walks through deploying the consolidated **Nepal Civic Awareness Platform** on **Vercel** connected to one unified **Supabase** project (PostgreSQL, Auth + Google OAuth, Storage, and Row-Level Security).

---

## 1. Prerequisites

- A Git repository hosting this codebase.
- **One** Supabase project (PostgreSQL 15+ with Auth and Storage enabled).
- A Google Cloud project (for Google OAuth consent screen & Web OAuth Client).
- A Vercel account connected to the repository.
- Node.js 22+ installed locally for testing and builds.

---

## 2. Unified Supabase Setup

All previous phase-specific SQL migrations have been consolidated into one single source of truth (zero `DROP TABLE` statements):

- **`supabase/schema.sql`** — Complete idempotent database schema (33 tables, enums, indexes, RLS policies, role grants, 6 storage buckets, Google OAuth triggers, and 50 bilingual sample articles).
- **`supabase/migrations/202612310000_unified_schema.sql`** — Mirror of `supabase/schema.sql` for Supabase CLI workflows.
- **`supabase/migrations/202701010001_google_oauth_profile_sync.sql`** — Minimal non-destructive upgrade migration for already-provisioned databases that only need the updated Google OAuth profile sync triggers.
- **`supabase/migrations/202701020001_grants_and_donations.sql`** — Non-destructive upgrade adding `campaign_donations`, `create_campaign_donation`, and `anon`/`authenticated` schema & table grants.

### Apply the Schema
- **Fresh project:** Open **Supabase Dashboard -> SQL Editor**, paste `supabase/schema.sql`, and run it once (or run `supabase db push` with the Supabase CLI).
- **Existing project:** Run `supabase/migrations/202701020001_grants_and_donations.sql` (and `202701010001_google_oauth_profile_sync.sql` if needed) without touching existing records or re-seeding sample content.

### Verify Storage Buckets
Confirm all 6 buckets exist:
- `awareness-posters`
- `article-media`
- `user-avatars`
- `org-verification-docs`
- `report-attachments` (**strictly private** — server-only uploads via `POST /api/reports`)
- `campaign-media`

---

## 3. Google OAuth Configuration (Required Manual Steps)

### A. Google Cloud Console
1. Open **Google Cloud Console -> APIs & Services -> OAuth consent screen**.
2. Choose **External** (or Internal for Workspace-only testing) and configure the app name (*Nepal Civic Awareness Platform*), support email, and developer contact email.
3. Open **Credentials -> Create Credentials -> OAuth client ID**.
4. Select **Web application**.
5. Under **Authorized JavaScript origins**, add:
   - `https://<your-production-domain>.vercel.app`
   - `http://localhost:3000` *(local development)*
6. Under **Authorized redirect URIs**, add your **Supabase project's official OAuth callback URL**:
   ```
   https://<YOUR_PROJECT_REF>.supabase.co/auth/v1/callback
   ```
7. Copy the generated **Client ID** and **Client Secret**.

### B. Supabase Dashboard
1. Open **Authentication -> Providers -> Google**.
2. Toggle **Enable Sign in with Google** ON.
3. Paste the **Client ID** and **Client Secret** from Google Cloud Console and save. *(Never commit these secrets to Git or put them in `VITE_*` variables.)*
4. Open **Authentication -> URL Configuration**:
   - **Site URL:** `https://<your-production-domain>.vercel.app`
   - **Additional Redirect URLs:**
     - `https://<your-production-domain>.vercel.app/auth/callback`
     - `https://<your-production-domain>.vercel.app/verify-email`
     - `https://<your-production-domain>.vercel.app/reset-password`
     - `https://*-<your-vercel-scope>.vercel.app/auth/callback` *(optional for Vercel preview deployments)*
     - `http://localhost:3000/auth/callback`
     - `http://localhost:3000/verify-email`
     - `http://localhost:3000/reset-password`
5. Ensure **Confirm email** is enabled under **Authentication -> Providers -> Email**.

---

## 4. Bootstrap the First Super Admin

Neither email registration nor Google OAuth can assign privileged roles. After registering or signing in with Google once, promote your designated account in the Supabase SQL Editor (replace `<USER_UUID>`):

```sql
insert into public.role_assignments (user_id, role, reason)
values ('<USER_UUID>', 'super_admin', 'Initial Super Admin bootstrap')
on conflict (user_id) do update
set role = 'super_admin', updated_at = timezone('utc', now());

update public.user_profiles
set can_handle_child_protection = true
where id = '<USER_UUID>';
```

---

## 5. Environment Variables (Vercel Project Settings)

### Public Client Variables (`VITE_*`)
- `VITE_SUPABASE_URL` — `https://<YOUR_PROJECT_REF>.supabase.co`
- `VITE_SUPABASE_PUBLISHABLE_KEY` — Supabase publishable (`sb_publishable_...`) or anon key (**never** `service_role`)
- `VITE_APP_URL` — `https://<your-production-domain>.vercel.app`
- `VITE_DEFAULT_LOCALE` — `en` or `ne`
- `VITE_CONTACT_EMAIL` *(optional)*
- `VITE_SOCIAL_FACEBOOK_URL`, `VITE_SOCIAL_X_URL`, `VITE_SOCIAL_YOUTUBE_URL` *(optional HTTPS links)*

### Server-Only Variables (Never `VITE_*`)
- `SUPABASE_URL` — Same Supabase project HTTPS URL (used by `/api/reports.ts` via `server/supabaseAdmin.ts`)
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase secret service-role key (required in production for anonymous report submissions & private attachment uploads)
- `REPORT_HMAC_SECRET` — Strong random string (32+ chars) for salted duplicate/rate-limit digests

---

## 6. Vercel Deployment Settings

The repository is pre-configured with `vercel.json`:
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **SPA Rewrite:** All client routes including `/auth/callback`, `/login`, `/dashboard`, and `/admin/*` resolve cleanly to `/index.html`.
- **Serverless Function:** `/api/reports.ts` mounts automatically at `/api/reports`.
- **Security Headers & CSP:** Configured in `vercel.json` allowing Supabase HTTPS/WSS connections (`https://*.supabase.co`, `wss://*.supabase.co`) and HTTPS avatar images from Google (`img-src 'self' https: data: blob:`).

Deploy steps:
1. Import the repository into Vercel and select the **Vite** preset.
2. Add all variables from Section 5 to **Production** (and **Preview** as needed).
3. Trigger **Deploy** and test:
   - `GET /robots.txt` and `GET /sitemap.xml`
   - Email registration/login + **Continue with Google** OAuth round-trip via `/auth/callback`
   - Anonymous reporting on `/report` (`POST /api/reports`) and admin inspection on `/admin/reports`
   - Bilingual EN / नेपाली switching on desktop and mobile viewports
