# FixTrack AI — Demonstration Data Report

> All records created by `prisma/seed-demo-video.ts` are **clearly labeled demonstration data** (`[DEMO]` prefix and `model: "seeded-demo-data"`). Existing user data in `prisma/dev.db` was preserved (non-destructive seed).

## Demo Accounts (Password for all: `DemoUser123!`)

| Role (Prompt) | App Role Enum | Name | Email |
| --- | --- | --- | --- |
| Citizen | `CITIZEN` | Ahmed Khan | `citizen@fixtrack.demo` |
| Municipal Officer | `MUNICIPAL` | Sarah Ahmed | `officer@fixtrack.demo` |
| Maintenance Worker | `MAINTENANCE` | Usman Ali | `worker@fixtrack.demo` |

## Karachi Demo Complaints (`FT-DEMO-1001` – `FT-DEMO-1009`)

| Tracking # | Issue | Category | Severity | Score | Status |
| --- | --- | --- | --- | --- | --- |
| `FT-DEMO-1001` | Major pothole on Shahrah-e-Faisal | `ROAD_DAMAGE` | CRITICAL | 91 | `ASSIGNED` |
| `FT-DEMO-1002` | Repeated report: same pothole (58m away) | `ROAD_DAMAGE` | HIGH | 76 | `PENDING_REVIEW` |
| `FT-DEMO-1003` | Open manhole, Clifton Block 5 | `PUBLIC_SAFETY` | CRITICAL | 89 | `APPROVED` |
| `FT-DEMO-1004` | Blocked drain, University Road | `DRAINAGE` | HIGH | 73 | `IN_PROGRESS` |
| `FT-DEMO-1005` | Water leakage, North Nazimabad | `WATER_INFRASTRUCTURE` | HIGH | 68 | `REPAIR_SUBMITTED` |
| `FT-DEMO-1006` | Damaged streetlight, Tariq Road | `ELECTRICITY` | MEDIUM | 52 | `VERIFICATION` |
| `FT-DEMO-1007` | Garbage accumulation, Saddar | `WASTE_MANAGEMENT` | MEDIUM | 46 | `RESOLVED` |
| `FT-DEMO-1008` | Damaged road surface, Korangi | `ROAD_DAMAGE` | LOW | 30 | `SUBMITTED` |
| `FT-DEMO-1009` | Out-of-scope complaint sample | `ROAD_DAMAGE` | LOW | 20 | `REJECTED` |

## Maintenance Teams
- Karachi Road Works Squad A (`ROAD_DAMAGE`)
- Karachi Water & Sewerage Unit B (`DRAINAGE`)
- Karachi Street Lighting & Safety Team (`ELECTRICITY`)

## Note on Role Names & Existing Assets
- Existing app role enums are `CITIZEN`, `MUNICIPAL`, and `MAINTENANCE` (kept intact to avoid breaking working RBAC middleware).
- Seeded AI entries are marked `model: "seeded-demo-data"`. Live Gemini 2.5 Flash detection runs when triggered through `/citizen/report`.
