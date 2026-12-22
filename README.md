# CSIR-SERC Instant MCQ Test Portal

[![License: UNLICENSED](https://img.shields.io/badge/License-UNLICENSED-red.svg)](LICENSE)

A **white-labeled, zero-cloud MCQ test portal** built for CSIR-SERC (CSIR-Structural Engineering Research Centre). Create a test, publish it, share a link or QR code — candidates attempt it from any browser, even through internet drops, and results arrive instantly.

> **Sole owner:** CSIR-SERC. Developed by the Information & Communication Technology Division (ICTD) of CSIR-SERC. All rights reserved. See [LICENSE](LICENSE) and the in-portal [EULA](/eula).

![Landing page](docs/screenshots/landing-desktop.png)

## Features

### For candidates
- **Entry gate** — full name + 10-digit mobile number, no account needed
- **Bulletproof resume** — re-entering with the same mobile restores saved answers, exact question order and remaining timer; submitted tests are locked and show the saved result
- **Offline-resilient auto-save** — every answer saves to `localStorage` instantly, then syncs via `PATCH`; on reconnect, pending answers auto-sync with an offline banner
- **One question per page** — in-place swap, live countdown (auto-submit at `00:00`), progress bar, question navigator (current / answered / marked for review / unanswered), tab-switch integrity tracking
- **Instant results + detailed review** — score, %, pass/fail, and wrong-answer review (your answer in red, correct answer in green, explanations)

### For admins & staff
- **First-run setup** — no hardcoded credentials; the first administrator is created on boot, then `/setup` disables itself
- **RBAC** — `admin` (full access: delete, settings, users, backups) vs `staff` (create/edit own tests, results, QR) enforced in UI *and* API (`403`)
- **Test builder** — category, frequency (One-Time / Daily / Weekly / Monthly / Quarterly), schedule window, duration, pass %, negative marking, shuffle questions/options, show-review toggle, **bulk CSV/JSON import**, one-question-at-a-time editor
- **Share & QR** — cryptographically random 10-char public IDs (`/t/<id>`), copy link, QR download + print flyer
- **Results analytics** — attended / in-progress / submitted, average, highest/lowest, pass rate, searchable + sortable candidate table, **CSV export** and **print-ready A4 report**
- **White-label settings** — portal/org name, tagline, logo upload, accent colors, hero slider manager, category manager
- **Backup** — one-click consistent SQLite snapshot download
- **Security** — `scrypt` password hashing + per-user salt, `HttpOnly`/`SameSite=Lax` session cookies, 12+ character password policy, login rate-limiting (5 failures / 15 min), answers never leaked in public test payloads

## Tech stack

| Layer | Technology |
|---|---|
| Framework | SvelteKit 2 + Svelte 5 runes (`$state`, `$derived`, `$effect`, `$props`) |
| Adapter | `@sveltejs/adapter-node` |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) + Material Design 3 tokens (`src/app.css`) |
| Icons | `lucide-svelte` |
| Database | SQLite via `better-sqlite3` (WAL mode, `portal.db`) |
| Auth | Node `crypto` — `scryptSync`, `randomBytes`, `timingSafeEqual` |
| Utilities | `qrcode` (client-side QR), `clsx` + `tailwind-merge` |
| Deployment | Podman / Docker (multi-stage `node:20-alpine` image) |
| Testing | Node `fetch` workflow suite + Playwright layout audit |

## Screenshots

| Landing (desktop) | Admin dashboard |
|---|---|
| ![Landing](docs/screenshots/landing-desktop.png) | ![Admin](docs/screenshots/admin-desktop.png) |

| Candidate gate | Admin (mobile) |
|---|---|
| ![Candidate](docs/screenshots/candidate-desktop.png) | ![Mobile](docs/screenshots/admin-mobile.png) |

## Quick start (local)

```bash
npm install
npm run dev -- --host        # http://localhost:5173
```

1. Open the portal → first-run **`/setup`** creates the initial Administrator (12+ char password).
2. Log in → **Create Test** → set status to `active` → copy the share link or QR.
3. Candidates open `/t/<public_id>` and attempt the test.

Production:

```bash
npm run build && npm start   # listens on :3000
```

## Docker / Podman deployment

```bash
sh deploy.sh                 # builds image, runs container on :3000, data in ./data
```

`docker-compose.yml` is included for Docker hosts. The SQLite database persists in `./data` (bind-mounted to `/app/data`); uploaded logos persist in `./data/uploads`.

## Project structure

```
src/
├── hooks.server.js            # session auth, setup gate, /admin protection
├── lib/server/                # db.js (schema) · auth.js (scrypt, sessions, rate-limit)
│                              # api.js (guards, grading, shuffle)
├── lib/components/m3/         # M3Card · M3StatCard · M3Input · M3Select · M3Button
├── lib/components/TestBuilder.svelte
└── routes/
    ├── +page.svelte           # Landing: hero slider, live stats, active tests
    ├── setup/ · login/ · eula/
    ├── t/[publicId]/          # Candidate flow
    ├── admin/                 # Dashboard · tests · results · settings · A4 reports
    └── api/                   # setup · auth · settings · backup · categories
                               # tests · sessions · users · admin results/export
tests/
├── workflow.test.mjs          # 10-step end-to-end API workflow
└── layout-audit.mjs           # Playwright visual/layout audit
```

## API highlights

| Route | Description |
|---|---|
| `POST /api/setup` | First-run admin creation (409 once complete) |
| `POST /api/auth/login` · `logout` · `GET /api/auth/me` | Session auth |
| `POST /api/tests` · `GET /api/tests?public=1` | Create / list (public = live `active` only, answers stripped) |
| `POST /api/sessions/start` | Create or resume by `(test_id, phone)` |
| `PATCH /api/sessions/:id/answer` · `POST /api/sessions/:id/submit` | Auto-save / grading |
| `GET /api/admin/tests/:id/results` · `/export` | Analytics + CSV |
| `GET /api/backup` | SQLite snapshot (admin only) |

## Testing

```bash
# Workflow (fresh DB, or ADMIN_USER/ADMIN_PASS for an existing install)
PORTAL_URL=http://172.17.11.19:3000 npm run test:workflow

# Layout audit (desktop + mobile, overflow / input-height / overlap / footer checks)
npx playwright install chromium
PORTAL_URL=http://172.17.11.19:3000 ADMIN_USER=admin ADMIN_PASS='…' TEST_PUBLIC_ID=<id> npm run test:layout
```

## Security notes

- Never expose `correct_option` before submission — enforced in `GET /api/tests/[publicId]`.
- Delete, settings, user management and backup endpoints verify `role === 'admin'` server-side.
- Data stays on the local host — no cloud dependencies, no telemetry.

## License

**UNLICENSED — All Rights Reserved by CSIR-SERC.** Unauthorized reproduction, redistribution, or commercial use is strictly prohibited. See [LICENSE](LICENSE).

Made by ICTD of CSIR-SERC, Made with ❤️ for CSIR. © CSIR-SERC. All Rights Reserved.
