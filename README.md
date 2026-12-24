# FixTrack AI

**Report. Detect. Prioritize. Repair.**

FixTrack AI is an AI-powered urban infrastructure complaint, detection, and maintenance management platform that connects **citizens**, **municipal officers**, and **maintenance crews** in one transparent workflow.

![FixTrack AI Logo](public/images/fixtrack-logo.jpg)

---

## Core Features

### Three Role-Based Dashboards
- **Citizen Dashboard (`/citizen`)**: Submit complaints via a 5-step wizard (category, photo upload, Gemini Vision AI detection, structured address + Leaflet map pin, review & submit), track live timelines, and manage profile.
- **Municipal Officer Dashboard (`/municipal`)**: Review AI detection results, approve/reject complaints, inspect duplicate clusters, override the **100-point explainable priority score**, assign maintenance teams, monitor city-wide maps, view Recharts analytics, and verify before/after repair evidence.
- **Maintenance Team Dashboard (`/maintenance`)**: View assigned tasks, inspect officer instructions and AI summaries, open map navigation, update repair progress, and upload after-repair photos. Workers cannot close complaints directly—officers must verify repairs.

### Public Civic Transparency
- **Community Feed (`/feed`)**: Instagram-style public feed with **likes, comments (with "See more"), and reshares** plus radius cluster badges.
- **Tracking & Radius Clusters (`/track`)**: Look up any tracking ID, street, or area to inspect live status timelines and nearby reports grouped within ~250m.
- **Field Evidence Gallery (`/gallery`)**: Public photo gallery of reported infrastructure issues.
- **Organization Pages**: `/about`, `/contact`, `/privacy`, `/terms`.

### AI & Priority Engines
- **Gemini 2.5 Flash Vision API**: Analyzes uploaded infrastructure photos and returns Zod-validated JSON (category, issue, description, severity, confidence, safety risk, recommended action) with graceful manual fallback if unavailable.
- **Deterministic 100-Point Priority Engine** (`src/lib/priority/priority-engine.ts`):
  - AI-estimated severity: **40 pts**
  - Public safety risk: **25 pts**
  - Location & traffic impact: **15 pts**
  - Nearby report frequency: **10 pts**
  - Time pending (aging): **10 pts**
  - Officers can override scores with a recorded reason.

---

## Tech Stack

- **Framework**: Next.js 15 (App Router) + TypeScript
- **UI**: Tailwind CSS v4 + Lucide React + Sonner
- **Database**: Prisma ORM + Local SQLite (`prisma/dev.db`)
- **Authentication**: Auth.js v5 (Credentials + bcrypt + role-based middleware)
- **AI Detection**: Google Gemini 2.5 Flash Vision API (`@google/generative-ai`)
- **Maps & Charts**: Leaflet + OpenStreetMap, Recharts
- **Validation**: Zod + React Hook Form

---

## Local Setup

```bash
npm install
cp .env.example .env
# Add your GEMINI_API_KEY and AUTH_SECRET to .env

npx prisma generate
npx prisma db push
npm run db:seed:all
npm run dev
```

Open **`http://localhost:3000`**.

> Uploaded photos and seeded demo photos are stored in the database (`Upload` table), so the same code works locally with SQLite and on Vercel with Turso.

### Demo Accounts
| Role | Email | Password |
| --- | --- | --- |
| Citizen (Demo) | `citizen@fixtrack.demo` | `DemoUser123!` |
| Municipal Officer (Demo) | `officer@fixtrack.demo` | `DemoUser123!` |
| Maintenance Worker (Demo) | `worker@fixtrack.demo` | `DemoUser123!` |

---

## Deploying on Vercel

Vercel serverless functions cannot write to or share a local SQLite file (`prisma/dev.db`), and local `/uploads` are ephemeral. For production, the app automatically switches to a hosted **Turso (libSQL)** database and stores images in the database.

1. In the Vercel project, open **Storage** (or Marketplace) and connect a **Turso** database to the project.
2. Confirm these environment variables are available for Production (and Preview if desired):
   - `TURSO_MAIN_DATABASE_URL` — the **main** Turso database URL from the Turso dashboard (for example `libsql://<db>-<org>.aws-us-east-1.turso.io`)
   - `TURSO_MAIN_AUTH_TOKEN` — a database token for that main database
   - `AUTH_SECRET` (random secret, e.g. `openssl rand -base64 32`)
   - `AUTH_TRUST_HOST=true`
   - `GEMINI_API_KEY` (optional; AI falls back gracefully if omitted)
3. Redeploy (push to `main` or trigger a manual deploy).

> **Important — Turso database branching:** the Turso Vercel integration can inject a per-deployment branch URL (`TURSO_DATABASE_URL` with a host starting with `dpl-...`). Every new deployment then starts from a fresh branch, so live changes are lost on the next deploy. `TURSO_MAIN_DATABASE_URL` and `TURSO_MAIN_AUTH_TOKEN` take precedence over those integration variables and keep Production on the persistent main database. You can check which database is active in **Municipal → Settings** (it warns when a per-deployment branch is detected). Alternatively, disable database branching for Production in the Turso integration and use the standard `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` variables.

During `npm run build`, `scripts/setup-turso.mjs` runs automatically:
- creates the database schema from `prisma/turso-schema.sql` if the Turso database is empty,
- creates the `Upload` table when upgrading an older database,
- seeds demo users/complaints/photos if no seed data exists yet.

`TURSO_MAIN_DATABASE_URL` / `TURSO_DATABASE_URL` are also supported in `.env` if you want to run against Turso locally; when they are unset, local development continues to use `prisma/dev.db`.

---

## License

MIT
