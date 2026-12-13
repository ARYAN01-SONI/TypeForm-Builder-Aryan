# ADR-0004: Soft-delete questions and options that have answers

**Status:** Accepted · **Date:** 2026-12-13

## Context
A creator may delete a question after responses have been collected. A hard delete would either cascade-delete those answers (losing data) or fail on the FK.

## Decision
- A question (or option) **without** answers → hard delete.
- A question (or option) **with** answers → set `deleted_at`. It is hidden from the builder and the public form, and still shown in results as "(deleted question)".

## Consequences
- ✅ Responses are never silently changed or lost.
- ✅ Unused drafts stay clean (no accumulating soft-deleted rows).
- ➖ Every query that loads questions for the builder or the public form must filter `deleted_at IS NULL`. This is centralised in the repository layer.
- Not chosen: full form versioning (Typeform's approach). It would be more correct but too much for the scope.
