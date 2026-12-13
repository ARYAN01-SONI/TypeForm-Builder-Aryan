# ADR-0008: Typed JSON for the form theme and screen settings

**Status:** Accepted · **Date:** 2026-12-13

## Context
Custom themes add five colours and a font per form; the editable thank-you screen adds a title, description, button text and link. `forms.theme` and `forms.settings` were already JSON columns, accepted as free-form dicts. We could keep that, move each value into its own column, or keep JSON and type it.

## Decision
Keep the two JSON columns and validate them with Pydantic models (`Theme`, `FormSettings` with `WelcomeScreen` / `ThankYouScreen`). Colours must be `#rrggbb`, the font is one of a fixed set, URLs must be http(s), unknown keys are rejected. A form `PATCH` merges into the stored JSON like question `properties` (ADR-0006): sent keys replace, `null` clears.

## Consequences
- ✅ No migration, and no columns that are null for most forms. Theme and settings are only ever read and written whole, never filtered or aggregated, which is what JSON is for ([03](../03-database-schema.md), design goal 1).
- ✅ The OpenAPI schema and the generated TypeScript types describe every key, so the builder and respondent get typed access instead of casts.
- ✅ Merge semantics let autosave send only the key that changed.
- ➖ The database itself doesn't check the shape; only the API does. Rows written by the seed are checked by a test against the same models.
- ➖ Adding a key (e.g. a background image) means changing the model and regenerating the types, but still no migration.
