# FixTrack AI — Director's Cut Demo Report

## Deliverables (`artifacts/demo-video/`)

| Path | Description |
| --- | --- |
| `fixtrack-ai-main-demo.mp4` | Complete stitched 1080p 30 FPS showcase with dark cinematic title cards, official logo, English narration, ambient music, chime SFX, and burned-in subtitles |
| `citizen-demo.mp4` | Citizen Dashboard & 5-step AI Reporting Wizard (`citizen@fixtrack.demo`) |
| `municipal-demo.mp4` | Municipal Officer Dashboard, priority scoring, teams, map & analytics (`officer@fixtrack.demo`) |
| `maintenance-demo.mp4` | Maintenance Worker Dashboard, field tasks, evidence & history (`worker@fixtrack.demo`) |
| `narration/` | Synthesized narration audio for all 8 director script scenes |
| `subtitles/` | Synchronized sentence-level `.srt` subtitle files |
| `screenshots/` | 27 full-HD PNG screenshots across public & role dashboards |
| `raw-recordings/` | Intermediate rendered title cards and scene segments |
| `assets/` | Official logo title card PNGs, synthesized ambient background music & chime SFX |

## Demo Accounts (Password: `DemoUser123!`)
- **Citizen (`CITIZEN`):** `citizen@fixtrack.demo` — Ahmed Khan
- **Municipal Officer (`MUNICIPAL`):** `officer@fixtrack.demo` — Sarah Ahmed
- **Maintenance Worker (`MAINTENANCE`):** `worker@fixtrack.demo` — Usman Ali

## Technical Notes & Honest Limitations
- **Narration Engine:** `edge-tts` returned a transient WebSocket 1006 error from Microsoft's endpoint, so narration automatically fell back to Windows built-in `System.Speech` (`Microsoft David Desktop`, en-US).
- **Music & SFX:** Subtle ambient technology pad and soft transition chimes were synthesized locally via FFmpeg (`lavfi`/`aevalsrc`) — 100% royalty-free with no vocals.
- **Role Enums:** Preserved existing working RBAC enum values (`CITIZEN`, `MUNICIPAL`, `MAINTENANCE`).
- **Demo Data:** Seeded non-destructively in `prisma/dev.db` (`FT-DEMO-1001`–`FT-DEMO-1009`, Karachi locations, `[DEMO]` prefix, `model: "seeded-demo-data"`).
- **Runtime Duration:** ~3–4 minutes stitched showcase (compact, readable pacing matching the actual Playwright recordings without artificial padding).
