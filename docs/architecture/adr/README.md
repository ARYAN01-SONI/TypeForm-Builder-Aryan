# Architecture Decision Records

Short records of significant decisions, in the [Michael Nygard format](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions): context → decision → consequences.

Rules: ADRs are numbered and never edited after they're accepted. To change a decision, write a new ADR that supersedes the old one.

| # | Decision | Status |
|---|----------|--------|
| [0001](0001-monorepo.md) | One monorepo with `frontend/` and `backend/` | Accepted |
| [0002](0002-fastapi-over-django.md) | FastAPI rather than Django | Accepted |
| [0003](0003-typed-answer-columns.md) | Typed answer columns + join table for choices | Accepted |
| [0004](0004-soft-delete-questions.md) | Soft-delete questions and options that have answers | Accepted |
| [0005](0005-question-type-registry.md) | Question-type registry on both frontend and backend | Accepted |
| [0006](0006-granular-endpoints-autosave.md) | Granular question endpoints with debounced autosave | Accepted |
| [0007](0007-sqlite-on-persistent-volume.md) | Host SQLite on a persistent volume | Accepted |
| [0008](0008-typed-theme-json.md) | Typed JSON for the form theme and screen settings | Accepted |
| [0009](0009-forward-only-logic-jumps.md) | Forward-only logic jumps, first match wins, path computed on the server | Accepted |
