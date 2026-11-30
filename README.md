# SafeTrace
### Anonymous Community Drug Prevention & Recovery Platform

**Alert. Support. Prevent.**

| | |
|---|---|
| **Hackathon** | GDG on Campus COMSATS Lahore · Problem to Product 2026 |
| **Theme** | 01 · Smart Society & Civic Innovation (with 02 · Health & Human Wellbeing) |
| **Live demo** | https://safe-trace-lyart.vercel.app/ |
| **Repository** | https://github.com/fadii1/SafeTrace |

---

## Test Login (for judges)

| Role | Email | Password |
|---|---|---|
| Moderator (admin) | `judge@safetrace.demo` | `SafeTrace2026!` |

- Reporting needs **no login**. Open **Report Activity** and submit.
- To review reports, open **`/login`** (for example `https://<your-site>/login`) and sign in with the account above. The public site has no login button on purpose: citizens never need an account, so the moderator entry point is kept off the main navigation. After signing in, an **Admin Panel** link appears in the top bar.
- You can also create your own moderator account at `/signup`.

This is a public demo account. It only exists on the demo deployment and has no access to real data.

---

## The Problem

People in Lahore neighborhoods, campuses and markets often notice signs of drug activity: discarded syringes in parks, open consumption near schools, or a friend who needs help. Most of them never report it, for three reasons:

1. **Fear of being identified.** Calling a helpline or posting in a WhatsApp group exposes the reporter's phone number, name or location.
2. **Risk of harming innocent people.** Social-media posts name and shame individuals based on suspicion.
3. **No clear next step.** People who want help for themselves or a family member don't know where to go.

**Who faces it:** residents, students, parents and families of people struggling with addiction, and community organizations that need trend data, not gossip.

**Current workarounds:** phone helplines (not anonymous), social-media posts (unsafe, unverified, no follow-up), or staying silent.

## The Solution

SafeTrace gives citizens a safe way to report what they observed and get help, while protecting everyone's identity.

**Core user flow (works end to end):**

1. A citizen opens **Report Activity**, picks a category, a general area and a date, and describes what they saw. Optional photos can be attached.
2. While they type, **privacy screening** detects and redacts phone numbers, emails, social handles, names and street addresses.
3. Photos are re-encoded on the device, which **removes GPS location and camera metadata** before upload. The server strips metadata again and stores photos encrypted.
4. The citizen gets a **reference ID**. No account, email or IP is attached to the report.
5. A **moderator** signs in, reviews the queue (privacy flags, duplicate flags, suggested category, photos) and approves, rejects or marks the report as a duplicate. Every action is logged.
6. **Analytics** shows only aggregated, area-level trends to the public. No individual report text is ever published.
7. **Recovery Support** lists counselling, rehab and family resources and lets anyone request confidential help.

**Why it is better than the workarounds:** it is anonymous by design, it never publishes accusations about individuals, a human reviews everything, and it connects observation to support instead of punishment.

> SafeTrace does not determine guilt, identify suspects or diagnose addiction. Reports are unverified observations, and automated suggestions are only hints for a human moderator.

---

## Features

| Feature | Details |
|---|---|
| Anonymous reporting | No login, no identity stored, unique reference ID |
| Privacy screening | Redacts phones, emails, handles, names, addresses in real time |
| Evidence photos | Up to 3 photos (1 MB each), EXIF/GPS removed in browser and on server, AES-256-GCM encrypted, visible only to moderators |
| Category suggestion | Keyword-based suggestion with confidence label and reasoning |
| Duplicate detection | Flags similar reports from the same area, category and date range |
| Moderator panel | Login/signup, review queue, approve / reject / duplicate, review history |
| Public analytics | Monthly trends, district map, category breakdown (aggregated only) |
| Recovery support | Resource directory, awareness articles, confidential support request |

### Security

- Passwords hashed with Node.js `scrypt`. Sessions are signed tokens in an **httpOnly, SameSite=Strict cookie**, so page scripts can't read them.
- Login and signup are rate limited (10 attempts per 15 minutes per IP).
- Report descriptions, support notes and photos are encrypted at rest with AES-256-GCM.
- Moderator routes check the role on the server. Evidence images are served with `no-store` caching.
- All secrets come from environment variables. `.env` is git-ignored.

### SEO and discoverability

- Every page is **prerendered to static HTML** at build time, so crawlers see real content instead of an empty `<div>`.
- Unique title, meta description, canonical URL, Open Graph tags and **JSON-LD schema** (`Organization`, `WebSite`, page type) for each page.
- `sitemap.xml`, `robots.txt` (search engines and AI crawlers allowed on public pages) and `llms.txt`.
- Clean URLs with real links, one `<h1>` per page, and alt text on images.
- Legacy URLs and trailing slashes get **301 redirects**. www/non-www is redirected to the canonical host, unknown pages return a real **404**, and preview hosts are marked `noindex`.
- Optional Google Search Console verification via `GOOGLE_SITE_VERIFICATION`.

---

## Tech Stack

| Technology | Purpose |
|---|---|
| React 19 + TypeScript | Frontend |
| Vite 8 | Dev server, build, and SSR prerender |
| Tailwind CSS 4 | Styling |
| React Router 7 | Routing |
| Node.js 22 + Express 4 | REST API and static hosting |
| Supabase (PostgreSQL) | Optional persistent storage |
| Recharts | Charts |
| Lucide React | Icons |
| Vercel | Hosting: static pages + serverless API function (`vercel.json`) |
| esbuild | Bundles the Express API for the Vercel function |

AI coding assistants were used during development, as the hackathon rules allow.

---

## Folder Structure

```text
SafeTrace/
├── public/                  # favicon and static assets
├── scripts/
│   └── prerender.mjs        # writes static HTML for every route after build
├── src/
│   ├── components/          # Navbar, Footer, Logo, map, hero art
│   ├── context/             # SafeTraceContext: auth session + API calls
│   ├── data/                # districts, sample reports, resources, articles
│   ├── pages/               # Home, Report, Analytics, Recovery, About, Admin, 404
│   ├── seo/                 # route metadata, head tags, JSON-LD, site URL
│   ├── server/
│   │   ├── app.ts           # Express API (shared by server.ts and Vercel)
│   │   ├── crypto.ts        # scrypt hashing, AES-256-GCM, signed tokens
│   │   ├── evidence.ts      # JPEG validation + metadata stripping
│   │   └── store.ts         # Supabase store with encrypted in-memory fallback
│   ├── types/               # shared TypeScript types
│   ├── utils/               # privacy screening, browser photo processing
│   ├── App.tsx              # routes
│   ├── entry-server.tsx     # build-time renderer
│   └── main.tsx             # browser entry
├── api/index.mjs            # API as a Vercel Function (bundle built by npm run build)
├── supabase/schema.sql      # database tables + permissions
├── server.ts                # local/Render server (API + pages)
├── vercel.json              # Vercel build, rewrites, redirects, headers
├── render.yaml              # one-click Render deployment
└── .env.example             # environment variable template
```

---

## Run Locally

**Requirements:** Node.js 22.18 or newer, npm, Git.

```bash
git clone https://github.com/fadii1/SafeTrace.git
cd SafeTrace
npm install
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
npm run dev
```

Open http://localhost:3000 and sign in with the test login above.

Without Supabase, data is kept in an **encrypted in-memory store** with sample reports. It resets when the server restarts.

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build + prerendered HTML in `dist/` |
| `npm start` | Serve the production build |
| `npm run lint` | TypeScript type check |

### Environment Variables

All are optional for local use. See `.env.example`.

| Variable | Purpose |
|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Persistent database (server-side only) |
| `AUTH_TOKEN_SECRET`, `ENCRYPTION_KEY` | Session signing and encryption keys. Random per start if empty |
| `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD` | Demo moderator created on startup |
| `ADMIN_SIGNUP_CODE` | If set, moderator signup requires this invite code |
| `SITE_URL` | Public domain for canonical tags and sitemap |
| `GOOGLE_SITE_VERIFICATION` | Search Console verification token |
| `TRUST_PROXY` | `true` behind Render/Railway/Nginx |

### Supabase

Required for the deployed site, optional locally.

1. Create a Supabase project.
2. Open **SQL Editor → New query**, paste the full contents of `supabase/schema.sql`, and click **Run**. This creates the 5 tables and grants access to the server's `service_role` only. Browser keys (`anon`, `publishable`) get no access.
3. From **Project Settings**, copy the **Project URL** and the **secret** key (`sb_secret_...` or the legacy `service_role` key). Set them as `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Never use them in frontend code.

If the server reports `permission denied for table ...`, step 2 was not run completely. Run `schema.sql` again; it is safe to re-run.

---

## Deployment

### Vercel (primary)

The prerendered pages in `dist/` are served as static files. The Express API runs as one Vercel Function (`api/index.mjs`), and `vercel.json` rewrites `/api/*` to it. `npm run build` bundles the API into `api/_app.mjs` with esbuild.

1. On [Vercel](https://vercel.com/new), import this GitHub repository. Leave **Framework Preset = Other**. Build settings come from `vercel.json`.
2. In **Settings → Environment Variables**, add these for **Production** (and Preview if you use it):

   | Key | Value |
   |---|---|
   | `SUPABASE_URL` | Your Supabase project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase secret key |
   | `AUTH_TOKEN_SECRET` | 64 random hex characters |
   | `ENCRYPTION_KEY` | 64 random hex characters (never change it after data exists) |
   | `DEMO_ADMIN_EMAIL` | `judge@safetrace.demo` |
   | `DEMO_ADMIN_PASSWORD` | `SafeTrace2026!` |

   Generate a secret with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
3. Go to **Deployments**, open the latest deployment, and choose **Redeploy**. Environment variables only apply to new deployments.
4. Check `https://<your-site>/api/auth/status`. It should show `"storageProvider":"supabase"`, `"hasAdmin":true`, and every `config` value `true`.
5. Optional: add the site to [Google Search Console](https://search.google.com/search-console), set `GOOGLE_SITE_VERIFICATION`, redeploy, and submit `/sitemap.xml`.

Supabase is required on Vercel. Serverless instances don't share memory, so without a database a submitted report would not reach the moderator queue.

Evidence photos are limited to 1 MB each after compression, because Vercel caps function request bodies at 4.5 MB.

### Render (alternative)

On [Render](https://render.com), choose **New + → Blueprint** and select the repository. `render.yaml` sets everything up. Render runs one long-lived server, so the in-memory demo store works there without Supabase. Free instances sleep after inactivity, so the first request can take about a minute.

---

## API

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/auth/status` | Public | Storage mode and signup settings |
| POST | `/api/auth/signup` | Public | Create account, sets session cookie |
| POST | `/api/auth/login` | Public | Sign in, sets session cookie |
| POST | `/api/auth/logout` | Public | Clear session |
| GET | `/api/auth/me` | Signed in | Current user |
| GET | `/api/analytics` | Public | Aggregated analytics |
| POST | `/api/reports` | Public | Anonymous report (+ optional photos) |
| POST | `/api/support-inquiries` | Public | Confidential support request |
| GET | `/api/admin/reports` | Moderator | Review queue + history |
| PATCH | `/api/admin/reports/:id` | Moderator | Update status or category |
| GET | `/api/admin/evidence/:id` | Moderator | Decrypted evidence photo |

---

## Limitations and Next Steps

- Category suggestion is keyword-based. Gemini integration is planned, not implemented.
- The district map and recovery resources are sample data and need verified local partners.
- Without Supabase, data resets on restart.
- Next: Urdu-language privacy screening, verified rehab directory for Lahore, face blurring for photos.

## Disclaimer

SafeTrace is a prevention and awareness project. Reports are unverified observations and must never be treated as proof of criminal activity. It is not a law-enforcement system, a medical diagnostic tool, or an emergency service. In an emergency, call **1122** (Rescue) or **15** (Police).

**SafeTrace: A Healthier Community. A Safer Tomorrow.**
