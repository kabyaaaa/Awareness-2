# Nepal Social Awareness Platform

An accessible, bilingual (**English** and **Nepali / नेपाली**) public-interest civic awareness portal for Nepal—supporting educational articles, downloadable community posters, civic campaigns and impact verification, campaign donations, moderated community discussions, and privacy-preserving anonymous reporting backed by a unified **Supabase** database.

---

## Connected Supabase Project

This workspace is connected to the **Awarness** Supabase project via `.env.local` (gitignored):

| Setting | Value |
| --- | --- |
| **Project Name** | `Awarness` |
| **Project ID** | `lxrzwcsjpmpisjzyrbth` |
| **Supabase Project URL** | `https://lxrzwcsjpmpisjzyrbth.supabase.co` *(note: client & server SDKs use the root URL without `/rest/v1/`, and env validation automatically strips trailing `/rest/v1/` if present)* |
| **Client Env Key** | `VITE_SUPABASE_PUBLISHABLE_KEY` *(browser-safe publishable key)* |

---

## Key Features & Database Persistence

Every application module stores and reads live data in PostgreSQL under Row-Level Security (RLS):

- **Bilingual Portal (`en` / `ne`):** Instant English and Nepali switching across navigation, content, and localized UI states.
- **Categories, Articles & Posters:** Published awareness guides (`articles`, `article_translations`, `awareness_categories`, `tags`) and downloadable community posters (`educational_posters`) with media stored in Supabase Storage buckets.
- **Campaigns, Participation & Impact Tracking:** Civic campaigns (`campaigns`, `campaign_translations`, `campaign_activities`, `campaign_updates`), participant registration/verification (`campaign_participations`), and verified impact records (`campaign_impact_records`, `impact_verifications`).
- **Campaign Donations (`/donate`):** Records campaign contributions (`campaign_donations`) in PostgreSQL via the guarded `create_campaign_donation` RPC and loads signed-in donor contribution history.
- **Community Discussions & Moderation (`/community`, `/moderation`):** Public civic threads (`discussions`), replies (`discussion_comments`), abuse reports (`discussion_reports`), and moderator audit logs (`moderation_actions`).
- **Anonymous Reporting (`/report`):** Privacy-first issue submissions handled server-side (`POST /api/reports`) writing to `anonymous_reports` and the private `report-attachments` Storage bucket with HMAC-salted rate limiting.
- **Auth, Profiles & RBAC (`/login`, `/register`, `/auth/callback`):** Email/password auth and Google OAuth synced into `user_profiles` and `role_assignments`, plus six-role access governance and `/admin/*` management tools (`platform_settings`, `admin_audit_logs`, `organization_profiles`).

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, React Router 7, Tailwind CSS v4, Lucide Icons
- **Server & Serverless API:** Express (`server.ts` for local/Node runtime) + Vercel Serverless Functions (`/api/reports.ts`)
- **Database, Auth & Storage:** Unified Supabase project (`@supabase/supabase-js`) with PostgreSQL (33 tables), RLS policies, guarded RPCs, and 6 Storage buckets
- **Deployment:** Pre-configured for Vercel (`vercel.json`) with security headers and SPA routing

---

## Prerequisites

- **Node.js 22+** and `npm`
- **Supabase project** (`Awarness` / `lxrzwcsjpmpisjzyrbth`) with schema & permissions applied
- **Google Cloud OAuth 2.0 Web Client** *(for Continue with Google login)*

---

## Database Setup (Required in Supabase SQL Editor)

All tables, RLS policies, RPCs, storage buckets, triggers, and initial bilingual sample records live in a single unified schema:

1. **Fresh Supabase project:** Run the entire contents of [`supabase/schema.sql`](./supabase/schema.sql) once in **Supabase Dashboard → SQL Editor → New query**.
2. **Existing project (or if REST queries return `401 permission denied`):** Run [`supabase/migrations/202701020001_grants_and_donations.sql`](./supabase/migrations/202701020001_grants_and_donations.sql) in the **SQL Editor**. This non-destructive upgrade:
   - Grants `USAGE` on `schema public` and table/sequence access to `anon` and `authenticated` roles alongside RLS.
   - Adds the `public.campaign_donations` table, RLS policy, and `public.create_campaign_donation(...)` RPC.
3. *(If upgrading an older database that still needs Google OAuth metadata syncing)* also run [`supabase/migrations/202701010001_google_oauth_profile_sync.sql`](./supabase/migrations/202701010001_google_oauth_profile_sync.sql).

Verify your live connection anytime at **`/status`** in the running app.

---

## Google OAuth Setup

1. **Google Cloud Console → APIs & Services → Credentials → Create OAuth client ID (Web application)**
   - Add your app origins (`http://localhost:3000`, preview/Vercel URLs) under **Authorized JavaScript origins**.
   - Add your Supabase auth callback under **Authorized redirect URIs**:
     ```text
     https://lxrzwcsjpmpisjzyrbth.supabase.co/auth/v1/callback
     ```
2. **Supabase Dashboard → Authentication → Providers → Google**
   - Toggle **Enable Sign in with Google** ON, paste your Google **Client ID** and **Client Secret**, and click **Save**.
3. **Supabase Dashboard → Authentication → URL Configuration**
   - Add your app's `/auth/callback**`, `/verify-email`, and `/reset-password` URLs under **Redirect URLs**.

See [`supabase/README.md`](./supabase/README.md) and [`DEPLOYMENT.md`](./DEPLOYMENT.md) for Super Admin bootstrapping and full deployment details.

---

## Environment Variables

Copy `.env.example` to `.env.local` for local development (never commit `.env.local` or secret keys) and set the same variables in **Vercel → Project Settings → Environment Variables** before deploying:

### Browser-safe variables (`VITE_*`)

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Yes | Base Supabase URL (`https://lxrzwcsjpmpisjzyrbth.supabase.co`) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase public `publishable` or `anon` key (**never** `service_role`) |
| `VITE_APP_URL` | No | Public site URL (e.g. `https://your-app.vercel.app`) |
| `VITE_DEFAULT_LOCALE` | No | Default UI language (`en` or `ne`) |
| `VITE_CONTACT_EMAIL` | No | Optional public contact email |
| `VITE_SOCIAL_FACEBOOK_URL` | No | Optional `https://` Facebook URL |
| `VITE_SOCIAL_X_URL` | No | Optional `https://` X URL |
| `VITE_SOCIAL_YOUTUBE_URL` | No | Optional `https://` YouTube URL |

### Server-only secrets (never prefix with `VITE_`)

| Variable | Required | Description |
| --- | --- | --- |
| `SUPABASE_URL` | Production | Same Supabase project HTTPS URL (falls back to `VITE_SUPABASE_URL` if unset) |
| `SUPABASE_SERVICE_ROLE_KEY` | Production | Private `service_role` key used strictly on the server (`/api/reports`) |
| `REPORT_HMAC_SECRET` | Production | Random 32+ character secret for salted anonymous report digests |

---

## Local Development & Scripts

```bash
npm install
npm run dev
```

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Express + Vite dev server on `http://localhost:3000` |
| `npm run build` | Compiles production bundle into `dist/` |
| `npm start` | Starts the Node production server (`server.ts`) |
| `npm run preview` | Previews `dist/` locally via Vite |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |
| `npm run clean` | Removes `dist/` and `server.js` |

Run unit tests via `tsx`:

```bash
npx tsx --test $(find src server -name '*.test.ts' | sort)
```

---

## Project Structure

```text
├── api/                     # Vercel serverless API routes (/api/reports)
├── public/                  # Static files, robots.txt, and sitemap.xml
├── server/                  # Server-only Supabase admin client & report security
├── server.ts                # Express server & Vite dev middleware entry point
├── src/
│   ├── components/          # Reusable UI, auth, layout, and SEO components
│   ├── config/              # Env validation & URL normalization
│   ├── context/             # AuthContext & shared providers
│   ├── i18n/                # English (en) & Nepali (ne) dictionaries
│   ├── layouts/             # Portal shell (utility bar, sticky header, drawer, footer)
│   ├── pages/               # Public, authenticated, and /admin/* route pages
│   ├── services/            # Unified Supabase client, schema registry & DB services
│   ├── styles/              # Design system tokens
│   ├── types/               # Shared TypeScript definitions
│   └── utils/               # Validation, RBAC guards, formatting & SEO helpers
├── supabase/
│   ├── schema.sql           # Complete unified PostgreSQL schema (33 tables + 6 buckets)
│   ├── migrations/          # Unified and non-destructive incremental SQL migrations
│   └── README.md            # Supabase & OAuth setup notes
├── DEPLOYMENT.md            # Full Vercel + Supabase + Google OAuth checklist
└── vercel.json              # Vercel SPA rewrites, serverless functions & CSP headers
```
