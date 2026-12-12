# 01 · Requirements

Source: `Deleverables/Assignment Typeform Clone.docx` (SDE Fullstack Assignment).

## Mandated stack

| Layer | Required | Our choice |
|-------|----------|------------|
| Frontend | Next.js (TypeScript) | Next.js, App Router, TypeScript strict mode |
| Backend | Python with FastAPI or Django | **FastAPI** (see [ADR-0002](adr/0002-fastapi-over-django.md)) |
| Database | SQLite, own schema | SQLite with SQLAlchemy 2.0 + Alembic migrations |

## Submission deliverables

| Deliverable | Status / where it lives |
|-------------|-------------------------|
| Source code in a **public** GitHub repo with `frontend/` and `backend/` | This repo. It is private for now; make it public before submitting. |
| README: setup, tech stack, architecture overview, DB schema, API overview, assumptions | Root `README.md`, linking into this folder |
| Hosted, working demo link | Vercel (frontend) + Render/Railway (backend), see [08](08-deployment.md) |
| Seed data: a couple of published forms with mixed question types and existing responses | `backend/app/seed/` and `make seed`, which also runs automatically on first boot |

## Feature checklist

Scope key: **MUST** = core feature · **PH** = placeholder ("Coming soon") is enough · **BONUS** = optional.

### 1. Form builder — MUST
- [ ] Create a form with a title and an ordered list of questions
- [ ] Add, edit, delete questions
- [ ] Reorder questions with drag-and-drop
- [ ] Question types: short text, long text, multiple choice, dropdown, email, number, yes/no, rating
- [ ] Per-question settings: required toggle, description / help text
- [ ] Live preview of the form

### 2. Form management (CRUD) — MUST
- [ ] List of the creator's forms, showing status (draft/published) and response count
- [ ] Create, rename, duplicate, delete forms
- [ ] Publish / unpublish, which generates a shareable public link
- [ ] Form definitions persist

### 3. Respondent flow — MUST
- [ ] One question at a time, full-screen, smooth transitions
- [ ] Keyboard navigation (Enter / arrow keys) and a progress indicator
- [ ] Client **and** server validation (required, email format, number, …)
- [ ] Submit stores the response, then a thank-you screen is shown
- [ ] No login required to fill a published form

### 4. Results — MUST
- [ ] Per-form responses table / list
- [ ] View one response in full
- [ ] Summary stats per question (e.g. counts for choice questions)
- [ ] Responses persist

### 5. Typeform experience — MUST
- [ ] Conversational one-at-a-time fill UI with transitions
- [ ] Clean builder layout with live preview
- [ ] Forms, modals, inline editing
- [ ] Notifications / toasts
- [ ] Settings placeholders (theme, thank-you screen)

### Placeholders — PH
- [ ] Logic jumps / branching (basic branching is a bonus)
- [ ] Integrations / webhooks ("Connect" tab)
- [ ] Team collaboration & sharing
- [ ] Payment / file-upload question types
- [ ] Authentication simplified: one default, already-logged-in creator

### Bonus — BONUS (only after all MUST items are done)
- [x] Logic jumps / conditional branching (basic, forward-only: [ADR-0009](adr/0009-forward-only-logic-jumps.md))
- [x] Custom themes (colors, fonts, background color; background images not built)
- [ ] Export responses as CSV
- [ ] Partial-response tracking / completion rate
- [ ] File-upload question type
- [ ] Dark mode

The schema and API are designed so that the bonus items marked ✱ in [03](03-database-schema.md) and [04](04-api-design.md) need no breaking changes.

## Evaluation criteria → where we address them

| Criterion | Addressed by |
|-----------|--------------|
| Functionality | Phase plan in [10](10-implementation-plan.md); the MUST checklist above is the definition of done |
| UI/UX | Typeform layout and interaction patterns; Framer Motion transitions ([05](05-frontend-architecture.md)) |
| Database design | Normalised schema with FKs, constraints, indexes ([03](03-database-schema.md)) |
| Backend / API design | Resource-oriented REST, layered FastAPI app ([04](04-api-design.md), [06](06-backend-architecture.md)) |
| Code quality | Strict TypeScript, ESLint/Prettier, Ruff, mypy, CI on every PR ([09](09-github-practices.md)) |
| Code modularity | Feature folders + question-type registries on both sides |
| Code understanding | ADRs record *why*; the prompt log records how AI was used |

## Assumptions

1. **Single creator.** Auth is out of scope. One seeded creator owns every form, and the API resolves "current user" to that creator. The `users` table and `owner_id` FKs exist so that real auth can be added later without a migration.
2. **Edits to a published form go live immediately.** We do not keep separate draft/published versions of a form (Typeform does, but the assignment does not ask for it).
3. **Deleting a question that already has answers is a soft delete.** Historical responses stay readable ([ADR-0004](adr/0004-soft-delete-questions.md)).
4. **Look and feel, not brand.** We replicate Typeform's layout, flow and interaction patterns. We use our own app name and logo, not Typeform's trademarks or assets.
5. **One respondent submission = one response.** No respondent identity or de-duplication.
