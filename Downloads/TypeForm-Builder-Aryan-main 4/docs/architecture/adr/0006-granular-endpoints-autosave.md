# ADR-0006: Granular question endpoints with debounced autosave

**Status:** Accepted · **Date:** 2026-12-13

## Context
Typeform's builder has no "Save" button; changes are saved as you type. The builder could either PUT the whole form document or send small per-question updates.

## Decision
Per-question `POST`/`PATCH`/`DELETE`, plus one atomic `PUT /forms/{id}/questions/order` for reordering. The client applies changes optimistically to a Zustand store and sends a debounced (~600 ms) mutation per question.

## Consequences
- ✅ Small payloads, and two quick edits to different questions can't overwrite each other.
- ✅ A clean, resource-oriented REST design that is easy to defend.
- ✅ Failure is local: one failed save rolls back one question and shows a toast.
- ➖ More endpoints than a single document save. Acceptable; each one is small.
