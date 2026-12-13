<div align="center">

<img src="docs/assets/logo.svg" alt="Formflow logo" width="96" height="96" />

# Formflow

**Forms people actually enjoy finishing.**<br/>
A full-stack, Typeform-style form builder: a drag-and-drop builder, one-question-at-a-time conversational forms, and instant results.

[![CI](https://github.com/ARYAN01-SONI/TypeForm-Builder-Aryan/actions/workflows/ci-backend.yml/badge.svg)](https://github.com/ARYAN01-SONI/TypeForm-Builder-Aryan/actions)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.168-009688?logo=fastapi&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-3-003B57?logo=sqlite&logoColor=white)
![Tests](https://img.shields.io/badge/tests-154%20backend%20%C2%B7%2098%20frontend-success)

**[▶ Live demo](https://formflow-aryan.vercel.app)** · [Fill in a sample form](https://formflow-aryan.vercel.app/to/feedback) · [API docs](https://formflow-api-uuvv.onrender.com/docs)

[How it works](#-how-it-works) · [How it's designed](#-how-its-designed) · [Features](#-features) · [Quick start](#setup-and-running) · [Docs](#documentation)

</div>

---

## 🎬 How it works

A walkthrough from the user's side: build a form, publish it, fill it in, and read the results.

https://github.com/user-attachments/assets/82578519-84e5-45c8-b72f-46f4f111e228

## 🎨 How it's designed

The UI/UX thinking: calm, one-thing-at-a-time screens, lightweight components, and honest feedback.

https://github.com/user-attachments/assets/7fefc1a4-5d1d-47cf-9f17-faece81861f0

## ✨ Features

| | |
|---|---|
| **🧱 Builder** | Eight question types, drag-and-drop reordering, editing in place, a live desktop/mobile preview, and autosave with rollback |
| **💬 Conversational forms** | One animated question at a time; keyboard, scroll-wheel and swipe navigation; validation; progress bar |
| **🔀 Logic jumps** | "If the answer is … jump to …" rules that only jump forward, checked on both the client and the server |
| **🎨 Themes** | Eight presets plus your own colours and fonts, a contrast warning, and an editable thank-you screen |
| **📊 Results** | Summary metrics, per-question charts, a responses table with a detail drawer, and CSV export |
| **⚡ Fast and accessible** | Lean bundles, no N+1 queries, keyboard-first, ARIA, and 44 px touch targets |

> **Status:** feature-complete and QA-verified. Every must-have requirement is met, plus the bonus features: logic jumps, custom themes and CSV export. See [Project status](#project-status).

## Tech stack

| Layer | Stack |
|-------|-------|
| Frontend | Next.js (App Router) · TypeScript (strict) · Tailwind CSS · Radix UI · TanStack Query · Zod · Sonner |
| Backend | Python · FastAPI · SQLAlchemy 2 · Alembic · Pydantic v2 |
| Database | SQLite (foreign keys on, WAL mode) |
| Tooling | uv · Ruff · mypy (strict) · pytest · ESLint · Prettier · Vitest · GitHub Actions |
| Hosting | Vercel (frontend) · Render free web service running the Docker image (backend) |

`frontend/` and `backend/` are independent apps. Each has its own dependencies, config, `.env.example`, tests and deploy target. The only link between them is the HTTP API: the backend exports `backend/openapi.json`, and the frontend generates its TypeScript types from that file.

## Folder structure

```
.
├── backend/                  FastAPI service (deployed as a Docker container)
│   ├── app/
│   │   ├── api/              HTTP layer: routers per resource, request dependencies
│   │   ├── core/             settings, error envelope, ID/slug generators
│   │   ├── db/               engine + SQLite PRAGMAs, base model, Alembic migrations
│   │   ├── models/           SQLAlchemy tables (users, forms, questions, options, responses, answers)
│   │   ├── schemas/          Pydantic request/response DTOs (the OpenAPI contract)
│   │   ├── services/         business rules and transactions (publish, duplicate, reorder, submit)
│   │   ├── repositories/     non-trivial queries (workspace counts, summary aggregations)
│   │   ├── question_types/   registry: one handler per question type (validation, storage, stats)
│   │   ├── seed/             idempotent demo data
│   │   └── scripts/          export_openapi.py
│   ├── tests/                unit (type handlers), API and migration tests
│   └── openapi.json          exported API contract (input to the frontend's type generation)
├── frontend/                 Next.js app (deployed to Vercel)
│   └── src/
│       ├── app/              routes only: (creator) workspace + form tabs, (public) /to/[slug]
│       ├── features/         one folder per screen; features don't import each other
│       │   ├── workspace/    forms list, create / rename / duplicate / delete
│       │   ├── builder/      form top bar, 3-pane builder, autosave queue, Zustand store, share
│       │   ├── results/      Summary and Responses tabs, responses table, response drawer
│       │   └── respondent/   /to/[slug] flow: state machine, animated screens, keyboard, submit
│       ├── question-types/   registry: one folder per type (Input, SettingsPanel, SummaryView, Zod schema, formatting);
│       │                     registry.ts for every screen, creator-registry.ts for builder/results-only parts
│       ├── components/ui/    design-system primitives on Radix (button, dialog, select…)
│       ├── components/common/ app pieces: Logo, EmptyState, ComingSoon, ConfirmDialog, TypeBadge, QuestionScreen, EndingScreen
│       ├── lib/api/          typed fetch client, ApiError, query keys, shared form queries
│       ├── styles/           Tailwind entry + design tokens (CSS variables)
│       └── types/            api.generated.ts (generated, never edited) + friendly aliases
├── docs/architecture/        design docs and ADRs: schema, API, decisions
├── prompt-log/               the AI prompts used to build the project
├── .github/workflows/        path-filtered CI for each app
└── Makefile                  one command set for both apps
```

## Prerequisites

- **Node.js 22** and **npm 10**
- **[uv](https://docs.astral.sh/uv/)** 0.13+ (it installs Python 3.12 for you, pinned in `backend/.python-version`)
- `make` (preinstalled on macOS and Linux)

## Setup and running

```bash
make install   # uv sync + npm ci; creates backend/.env and frontend/.env.local from the examples
make dev       # migrates the DB, then runs the API on :8000 and the web app on :3000
```

Other ports: `make dev API_PORT=8010 WEB_PORT=3010`, with `CORS_ORIGINS` / `PUBLIC_BASE_URL` in `backend/.env` and `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_APP_URL` in `frontend/.env.local` pointing at the same ports.

| What | Live | Local (`make dev`) |
|------|------|--------------------|
| Web app (landing page; the builder is at `/workspace`) | https://formflow-aryan.vercel.app | http://localhost:3000 |
| Swagger UI: you can run the whole flow from here | https://formflow-api-uuvv.onrender.com/docs | http://localhost:8000/docs |
| Liveness check | https://formflow-api-uuvv.onrender.com/health | http://localhost:8000/health |

On the first start of an empty database (no users yet) the backend seeds demo data, because `SEED_ON_STARTUP=true` in `backend/.env`. Seeded slugs: `feedback` (Customer Feedback Survey, 25 responses; a rating of 1–2 jumps to a follow-up question), `devsummt` (Event Registration, 15 responses, with the "Lavender" theme and a custom thank-you screen) and `ideasbox` ("Product Ideas", a draft). The API serves published forms at `/api/v1/public/forms/{slug}` and returns 404 for the draft. Open https://formflow-aryan.vercel.app/to/feedback (or http://localhost:3000/to/feedback locally) to fill one in.

### Everyday commands

| Command | Does |
|---------|------|
| `make test` | Backend pytest + frontend Vitest |
| `make lint` | Ruff (lint + format check) and mypy strict; ESLint, Prettier check and `tsc` |
| `make seed` | **Resets** the database: deletes all data (creator, forms, responses), then seeds again |
| `make migrate` | `alembic upgrade head` |
| `make gen-api` | Exports `backend/openapi.json` and regenerates `frontend/src/types/api.generated.ts`. Run it after changing any API schema. |

Per app: in `backend/`, `uv run pytest`, `uv run python -m app.seed.run [--reset]`, `uv run alembic upgrade head`. In `frontend/`, `npm run dev | build | lint | typecheck | test | gen:api`.

## Using the app

1. **Manage forms** in the workspace (`/workspace`): every form with its status, response count and last update. **Create a new form** opens it in the builder. Each row's **⋯** menu renames, duplicates, opens results, copies the public link (published forms) or deletes (after a confirmation).
2. **Build the form** on the Create tab, laid out like Typeform's builder:
   - **Left:** the questions, numbered and colour-coded by type. Click to select, drag to reorder (or focus an item, press Space and use the arrow keys). **+ Add** opens the question types, grouped as in Typeform; the new question goes after the selected one. Each item's **⋯** menu duplicates or deletes it.
   - **Centre:** a live preview on the respondent theme. Click the title or description to edit it in place. For multiple choice and dropdown, edit the choices in place: Enter adds the next choice, Backspace in an empty choice removes it.
   - **Right:** the Required switch and the type's own settings (max characters, min/max number, rating steps and shape, multiple selection, alphabetical order), and how many logic rules start at the question, with **Edit logic**. Questions with logic show a branch icon in the list.
   - **Design** (top bar) opens the theme panel in place of the settings: pick one of 8 preset themes (including a dark one), or set each colour (background, questions, answers, buttons, button text) with a picker or a hex code and choose a font (Inter, Montserrat, Lora, Nunito, JetBrains Mono). The canvas updates as you go, a warning appears when text falls below WCAG AA contrast, and **Reset to default** clears the theme.
   - **Endings › Thank you screen** shows the thank-you screen on the canvas: edit its title, description and button text in place, and set the button's link on the right. Empty fields fall back to the defaults.
   - Edits show at once and save automatically about 0.6 s after you stop typing (the top bar says *Saving…* / *Saved*). If a save fails, that question goes back to its saved state and a toast explains why. The form title in the top bar is editable too.
3. **Add logic** on the Workflow tab (`/forms/{id}/workflow`): each question lists its rules as sentences, e.g. *If Q3 Overall, how satisfied… is less than or equal to 2 → jump to Q9*. **Add rule**, then pick the condition (is / is not for choices and yes/no, =, <, ≤, >, ≥ for numbers and ratings, or Always), the value and where to jump: a later question or End (the thank-you screen). Rules are checked in order and the first match wins; otherwise the respondent goes to the next question. Changes save automatically. Jumps only go forward, so reordering or deleting questions removes the rules that would break, with a toast that says so.
4. **Publish** from the top bar (or the Share tab) to get the public link `{PUBLIC_BASE_URL}/to/{slug}`, shown in a dialog with Copy and Open. Unsaved edits are saved first. Publishing needs at least one question. Unpublishing makes the link show "This form is not available"; republishing restores the same link.
5. **Open the link and fill it in** (`/to/{slug}`, no login), one animated question at a time, after the welcome screen if the form has one:
   - **Enter** or **OK** continues (**Shift+Enter** adds a line break in long text); **↑ / ↓**, the bottom-right arrows, a scroll of the mouse wheel or trackpad, or a swipe go back and forward (in a text field, ↑ / ↓ once the caret is at the start / end).
   - **A/B/C…** pick choices, **Y/N** answers yes/no, **1–9 / 0** rate. A single choice, yes/no, rating or dropdown pick moves on by itself after a short pause.
   - Answers are checked as you go: a required question can't be skipped, and a bad email or out-of-range number shows a message. The bar at the top shows how many are answered.
   - With logic, the flow jumps as the rules say, going back retraces the questions you saw, and the bar counts the questions on your path. Required questions that logic skipped don't block submitting, and only the answers on your path are saved.
   - The last question's button reads **Submit**. The thank-you screen follows; if the server rejects an answer, the flow jumps back to that question with its message, and on a network error a toast appears and your answers stay.
6. **View results** on the Results tab (`/forms/{id}/results`); the header shows the response count.
   - **Summary:** the response count and average time to complete, then one card per question with "X out of Y people answered": bars with count and % for choices, a split bar for yes/no, the average and a per-score distribution for ratings, average/min/max for numbers, and the latest answers for text and email (with "See all N responses"). Deleted questions and options that still have answers are marked "(deleted)".
   - **Responses:** a table, newest first, 20 per page, one column per question (sticky header and first column; scroll sideways for more). Click a row to open the full response in a side drawer; step through the page with its arrows, ↑/↓ or k/j. **Delete response** removes it (after a confirmation) and updates the counts everywhere. **Download CSV** exports every response (`GET /forms/{id}/responses/export.csv`, UTF-8 with a BOM for Excel, formula-like text escaped).
   - A form with no responses yet shows a short message with a link to the Share tab.

## Project status

### Build history

Each phase was built on its own branch by a developer agent, then checked by a separate QA agent. QA ran the automated checks, tested in a real browser, cross-checked numbers with direct SQL and counted queries. Every phase was fixed until QA passed, then squash-merged with green CI.

| PR | Phase | Delivered | QA rounds |
|----|-------|-----------|-----------|
| #1 | 0 · Architecture | Design docs, schema, API design, ADRs, repo hygiene | — |
| #2 | 1 · Foundation | Complete backend API, validation, seed, tests; frontend scaffold and all 8 question inputs; CI | Fail → Pass |
| #3 | 2 · Workspace + builder | Forms list; 3-pane builder with drag-and-drop, inline editing, autosave with rollback, publish/share | Fail → Fail → Pass |
| #4 | 4 · Results | Summary metrics and cards, responses table, response drawer, CSV export | Pass → Pass |
| #5 | 3 · Respondent flow | Animated one-question-at-a-time flow, keyboard/wheel/swipe navigation, thank-you screen | Fail → Pass, plus a full-app release check |

Phases 3 and 4 were built in parallel. Phase 4 was ready first, so it merged first.

### Where things stand

- **Requirements:** all must-have items in [01-requirements](docs/architecture/01-requirements.md) are met. Integrations are out of scope, so there is no Connect tab, and every feature is free (no plans or paywalls).
- **Bonus:** CSV export; custom themes (colours and font, with an editable thank-you screen); logic jumps (basic branching, [ADR-0009](docs/architecture/adr/0009-forward-only-logic-jumps.md)).
- **Tests:** 154 backend (pytest) and 98 frontend (Vitest). Ruff, mypy (strict), ESLint and `tsc` all pass, and CI runs on every pull request.
- **Performance:** query counts per request stay the same from 25 to 525 responses (no N+1 queries). The respondent page is about 313 KB of gzipped JS, with builder and results code kept out of it; a themed form downloads only its own font.

### Live deployment

| What | URL | Host |
|------|-----|------|
| Web app | https://formflow-aryan.vercel.app | Vercel (Hobby), root `frontend/` |
| API | https://formflow-api-uuvv.onrender.com/api/v1 | Render (free web service), `backend/Dockerfile` |
| Swagger UI | https://formflow-api-uuvv.onrender.com/docs | Render |

Both redeploy automatically on every push to `main`. Vercel sets `NEXT_PUBLIC_API_URL` to the Render API. Render sets `CORS_ORIGINS` and `PUBLIC_BASE_URL` to the Vercel URL, and `SEED_ON_STARTUP=true`. See [08 · Deployment](docs/architecture/08-deployment.md).

### Remaining before submission

- [x] Deploy on free tiers: the frontend on **Vercel (Hobby)** and the backend on **Render (free web service)**. The free backend has no persistent disk and sleeps when idle, so the demo database is re-seeded on each restart (see [Known limitations](#known-limitations)).
- [x] Add the live demo URL to this README.
- [x] Make the GitHub repository public.
- [x] Tag `v1.0.0` and create a [GitHub release](https://github.com/ARYAN01-SONI/TypeForm-Builder-Aryan/releases/tag/v1.0.0).

## Known limitations

- **Free hosting:** the hosted demo's backend has no persistent disk, so data entered there resets to the seeded demo forms whenever it restarts or sleeps. The first request after idling takes about 30–60 s while it wakes. Running locally keeps all data.
- **Sign-in is a front-end demo:** the login and sign-up pages keep the profile in the browser, and the API trusts the `X-User-Email` header to pick the account. There are no passwords or real OAuth, so it separates demo workspaces but is not security.
- `/to/{slug}` for an unknown or draft form shows the "not available" page with `noindex`, but with HTTP 200: with `cacheComponents` the page streams, so the status is sent before the form lookup finishes.

## Versions

Exact installed versions, from `uv.lock` / `uv pip list` and `package-lock.json` / `npm ls`.

| Tool / library | Version | | Tool / library | Version |
|---|---|---|---|---|
| Node.js | 22.16.0 | | Python | 3.12.16 |
| npm | 10.9.2 | | uv | 0.13.8 |
| Next.js | 16.5.1 | | FastAPI | 0.168.0 |
| React | 19.3.1 | | Uvicorn | 0.56.0 |
| TypeScript | 5.9.3 | | SQLAlchemy | 2.1.10 |
| Tailwind CSS | 4.3.3 | | Alembic | 1.20.1 |
| TanStack Query | 5.108.7 | | Pydantic | 2.14.4 |
| Zod | 4.6.7 | | pydantic-settings | 2.16.4 |
| Radix UI (dialog · dropdown · select · switch · tooltip) | 1.3.4 · 2.2.4 · 2.4.4 · 1.4.4 · 1.4.4 | | SQLite (bundled with Python) | 3.53.1 |
| Vitest | 5.1.2 | | pytest | 9.2.0 |
| ESLint | 10.17.0 | | Ruff | 0.17.7 |
| Prettier | 3.10.2 | | mypy | 2.4.1 |
| openapi-typescript | 7.13.0 | | | |
| Sonner | 2.0.8 | | | |
| lucide-react | 1.91.0 | | | |
| clsx · tailwind-merge | 2.1.1 · 3.7.3 | | | |
| Zustand | 5.1.0 | | httpx (test client) | 0.29.0 |
| dnd-kit (core · sortable · utilities) | 6.3.1 · 10.0.0 · 3.2.2 | | | |
| Framer Motion | 15.0.2 | | | |

## Documentation

- **Backend guide:** [`backend/README.md`](backend/README.md): layers, data model, API, key concepts and an interview cheat-sheet.
- **Frontend guide:** [`frontend/README.md`](frontend/README.md): routes, data flow, builder, respondent flow and an interview cheat-sheet.

All design decisions are in [`docs/architecture/`](docs/architecture/README.md):
[requirements & assumptions](docs/architecture/01-requirements.md) ·
[system architecture](docs/architecture/02-system-architecture.md) ·
[database schema](docs/architecture/03-database-schema.md) ·
[API design](docs/architecture/04-api-design.md) ·
[frontend](docs/architecture/05-frontend-architecture.md) ·
[backend](docs/architecture/06-backend-architecture.md) ·
[folder structure](docs/architecture/07-folder-structure.md) ·
[deployment](docs/architecture/08-deployment.md) ·
[GitHub practices](docs/architecture/09-github-practices.md) ·
[implementation plan](docs/architecture/10-implementation-plan.md) ·
[ADRs](docs/architecture/adr/README.md)

## Use of AI

Built with AI assistance (Claude), which the assignment allows. Prompts are recorded in [`prompt-log/PROMPTS.md`](prompt-log/PROMPTS.md), and AI-assisted commits carry a `Co-Authored-By` trailer.
