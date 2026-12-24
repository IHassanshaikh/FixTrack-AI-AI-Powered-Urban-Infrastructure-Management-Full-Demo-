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
npx tsx prisma/seed.ts
npm run dev
```

Open **`http://localhost:3000`**.

### Optional: Karachi Demo Video Seed Data (Non-Destructive)
```bash
npx tsx prisma/seed-demo-video.ts
```

### Demo Accounts
| Role | Email | Password |
| --- | --- | --- |
| Citizen (Demo) | `citizen@fixtrack.demo` | `DemoUser123!` |
| Municipal Officer (Demo) | `officer@fixtrack.demo` | `DemoUser123!` |
| Maintenance Worker (Demo) | `worker@fixtrack.demo` | `DemoUser123!` |

---

## Environment Variables (Vercel / Self-Hosted)

See [`.env.example`](.env.example).

> **Deployment note:** This project uses **local SQLite (`prisma/dev.db`)** and local filesystem uploads (`/uploads`), which are ideal for local development and single-instance self-hosted servers. On serverless platforms like Vercel, local filesystem storage is ephemeral—for durable production storage, migrate to a hosted Postgres database (e.g. Neon/Supabase) and object storage (e.g. S3/Cloudinary).

---

## License

MIT
