# 02 · System architecture

## Style

A **two-tier web app**: a Next.js frontend and a FastAPI REST backend, which owns a SQLite database. The two deploy independently and talk only through the versioned JSON API (`/api/v1`).

**Why two separate services, not Next.js API routes?** The assignment mandates a Python backend. Keeping the API separate also gives a clean contract (an OpenAPI spec) that the frontend's types are generated from.

## Components

```mermaid
flowchart TB
    subgraph FE[frontend/ — Next.js]
        direction TB
        W[Workspace<br/>forms list · CRUD]
        B[Builder<br/>question list · canvas · settings]
        RS[Results<br/>table · detail · summary]
        P[Public form<br/>/to/:slug]
        QR[(Question-type registry)]
        AC[API client<br/>generated types · TanStack Query]
        W & B & RS & P --> AC
        B & P & RS --> QR
    end
    subgraph BE[backend/ — FastAPI]
        direction TB
        RT[Routers<br/>forms · questions · public · responses]
        SV[Services<br/>business rules]
        QT[(Question-type registry<br/>validation · stats)]
        RP[Repositories<br/>SQLAlchemy queries]
        M[ORM models]
        RT --> SV --> RP --> M
        SV --> QT
    end
    AC -- HTTPS JSON --> RT
    M --> DB[(SQLite)]
```

## Main flows

**Creator edits a form (autosave).**
1. Builder change → local store updates instantly (optimistic UI).
2. Debounced mutation → `PATCH /api/v1/forms/{id}/questions/{qid}`.
3. On success: a quiet "Saved" indicator. On failure: roll back and show a toast.

**Respondent fills a form.**
1. `GET /api/v1/public/forms/{slug}`. Returns only published forms; no auth.
2. The whole form loads once, so moving between questions is instant and purely client-side.
3. Each answer is validated on the client before advancing.
4. On submit, `POST /api/v1/public/forms/{slug}/responses`. The server validates every answer again and returns 201 (thank-you screen) or 422 (jump to the first invalid question).

**Creator views results.**
1. `GET /forms/{id}/responses` (paginated) for the table.
2. `GET /forms/{id}/summary` for per-question stats, which are aggregated in SQL.

## Tech stack and reasoning

### Frontend
| Concern | Choice | Why |
|---------|--------|-----|
| Framework | Next.js App Router, TypeScript strict | Mandated. Server Components render the public form fast and allow share-link previews (OG tags). |
| Styling | Tailwind CSS + CSS variables | Fast to match Typeform's look precisely. CSS variables make per-form themes (bonus) a runtime swap. |
| UI primitives | Radix UI (via shadcn/ui pattern) | Accessible modals, dropdowns, switches and popovers. Components are copied into our repo, so we own and can explain the code. |
| Server state | TanStack Query | Caching, optimistic updates, retries, invalidation. Avoids hand-written fetch/loading state. |
| Builder state | Zustand | The builder has complex local state (selection, unsaved edits). Zustand is small and needs no boilerplate. |
| Drag & drop | dnd-kit | Modern, accessible (keyboard drag), works with sortable vertical lists. |
| Animation | Framer Motion | `AnimatePresence` handles enter/exit transitions between questions, the core of the Typeform feel. |
| Validation | Zod | Per-type schemas live in the question-type registry. |
| Toasts | Sonner | Small, good-looking, one-line API. |
| API types | `openapi-typescript`, generated from FastAPI's OpenAPI | The backend is the single source of truth, so types cannot drift. |

### Backend
| Concern | Choice | Why |
|---------|--------|-----|
| Framework | FastAPI | API-only service, Pydantic validation, automatic OpenAPI docs. See [ADR-0002](adr/0002-fastapi-over-django.md). |
| ORM | SQLAlchemy 2.0 (typed `Mapped[]` style) | Industry standard, explicit, typed. |
| Migrations | Alembic | The schema is evaluated, so versioned migrations show discipline. |
| Validation / DTOs | Pydantic v2 | Request/response models, generated into the OpenAPI spec. |
| Packaging | `uv` + `pyproject.toml` | Fast, lockfile-based, the current standard. |
| Quality | Ruff (lint + format), mypy, pytest + httpx `TestClient` | One fast toolchain, run in CI. |

### Database
SQLite, mandated. We turn on `PRAGMA foreign_keys=ON` (SQLite ignores FKs otherwise) and WAL mode (better read/write concurrency). Details in [03](03-database-schema.md).

## Cross-cutting concerns

| Concern | Approach |
|---------|----------|
| Auth | No auth. A `get_current_user` dependency returns the seeded creator. Public endpoints live under `/public` and never need a user. |
| CORS | The backend allows only the configured frontend origin(s) (`CORS_ORIGINS` env var). |
| Errors | One error envelope `{ "error": { "code", "message", "details" } }`, see [04](04-api-design.md). |
| IDs | UUIDs for internal IDs; a short random slug for public links, so form IDs aren't exposed and can't be guessed. |
| Time | All timestamps are stored in UTC (ISO 8601) and formatted in the browser. |
| Abuse | Basic: request size limit and per-field length limits on public submit. Rate limiting is out of scope. |
