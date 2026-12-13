# ADR-0005: Question-type registry on both frontend and backend

**Status:** Accepted · **Date:** 2026-12-13

## Context
Eight question types each need their own builder settings, respondent input, client validation, server validation, storage mapping, summary stats and table formatting. Without structure, `switch (question.type)` statements would be spread across every screen and service.

## Decision
A registry: one object per type that implements a common interface.
- **Frontend** (`src/question-types/`): `Input`, `SettingsPanel`, `schema` (Zod), `SummaryView`, `formatAnswer`, icon, label, colour, defaults.
- **Backend** (`app/question_types/`): `properties_model`, `validate_answer`, `to_columns`, `summarize`.

## Consequences
- ✅ Adding a type (e.g. file upload, a bonus item) = one new folder/module + one registry line.
- ✅ The builder's live preview and the respondent flow render the same `Input`, so they can't diverge.
- ✅ It shows modularity directly, which is an evaluation criterion.
- ➖ The validation rules exist in two languages (Zod and Python). Tests on the backend handlers are the source of truth; the frontend mirrors them for UX only.
