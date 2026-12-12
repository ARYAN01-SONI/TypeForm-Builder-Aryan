# Formflow: a Typeform-style form builder

A full-stack clone of Typeform's core experience. Creators build forms with a drag-and-drop builder and publish them as a shareable link. Respondents answer one question at a time in a full-screen, keyboard-friendly flow. Creators then see every response and per-question statistics.

> **Status:** Phase 1 (foundation) is done. The backend is complete: every API endpoint, validation, seed data and tests. The frontend has the design system, typed API client, question-type registry (all 8 answer inputs) and route skeletons. The builder, respondent flow and results screens arrive in Phases 2–4 ([plan](docs/architecture/10-implementation-plan.md)).

## Tech stack

| Layer | Stack |
|-------|-------|
| Frontend | Next.js (App Router) · TypeScript (strict) · Tailwind CSS · Radix UI · TanStack Query · Zod · Sonner |
| Backend | Python · FastAPI · SQLAlchemy 2 · Alembic · Pydantic v2 |
| Database | SQLite (foreign keys on, WAL mode) |
| Tooling | uv · Ruff · mypy (strict) · pytest · ESLint · Prettier · Vitest · GitHub Actions |
| Hosting | Vercel (frontend) · Railway/Render with a persistent volume (backend) |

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
│       ├── question-types/   registry: one folder per type (Input, Zod schema, formatting)
│       ├── components/ui/    design-system primitives on Radix (button, dialog, select…)
│       ├── components/common/ app pieces: Logo, EmptyState, ComingSoon, ConfirmDialog
│       ├── lib/api/          typed fetch client, ApiError, TanStack Query keys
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

| URL | What |
|-----|------|
| http://localhost:3000 | Web app (redirects to `/workspace`) |
| http://localhost:8000/docs | Swagger UI: you can run the whole flow from here |
| http://localhost:8000/health | Liveness check |

On the first start of an empty database (no users yet) the backend seeds demo data, because `SEED_ON_STARTUP=true` in `backend/.env`. Seeded slugs: `feedback` (Customer Feedback Survey, 25 responses), `devsummt` (Event Registration, 15 responses) and `ideasbox` ("Product Ideas", a draft). The API serves published forms at `/api/v1/public/forms/{slug}` and returns 404 for the draft. The web page at `/to/{slug}` is still a placeholder until the respondent flow lands in Phase 3.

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

1. **Create a form** in the workspace. *(Phase 2 UI; available now via `POST /api/v1/forms` in Swagger)*
2. **Add questions** of 8 types: short text, long text, email, number, multiple choice, dropdown, yes/no and rating. Edit them inline, mark them required, and drag to reorder. *(Phase 2)*
3. **Publish** to get the public link `{PUBLIC_BASE_URL}/to/{slug}`. Unpublishing makes the link return 404; republishing restores the same link. *(API ready; UI in Phase 2)*
4. **Open the link and fill it in** one question at a time: Enter / OK to continue, A/B/C to pick choices, Y/N, number keys for ratings. *(Phase 3; the inputs already exist in `frontend/src/question-types/`)*
5. **View results**: per-question summary (counts, averages, distributions) and every individual response. *(API ready: `/forms/{id}/summary`, `/forms/{id}/responses`; UI in Phase 4)*

Workflow (logic) and Connect (integrations) are "Coming soon" placeholders, as the assignment allows.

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
| Zustand | not installed yet (builder store, Phase 2) | | httpx (test client) | 0.29.0 |
| dnd-kit | not installed yet (reordering, Phase 2) | | | |
| Framer Motion | not installed yet (transitions, Phase 3) | | | |

## Documentation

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
