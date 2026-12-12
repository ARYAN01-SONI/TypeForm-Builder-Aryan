# ADR-0003: Typed answer columns + join table for choices

**Status:** Accepted · **Date:** 2026-12-13

## Context
Answers come in different shapes: text, numbers, booleans, and one or more selected options. The results page needs per-question stats (option counts, rating averages). The database design is explicitly evaluated.

## Options considered
1. **One JSON `value` column.** Simplest to write, but stats need JSON functions or Python-side aggregation, and nothing guarantees the type at rest.
2. **EAV / string-only `value`.** Loses types; every number needs a cast.
3. **Typed columns (`value_text`, `value_number`, `value_bool`) + an `answer_choices` join table.** ✅

## Decision
Option 3. Each question type maps to exactly one storage form, defined in the backend question-type registry.

## Consequences
- ✅ Stats are plain SQL: `AVG(value_number)`, `COUNT(*) … GROUP BY option_id`.
- ✅ Multi-select works with the same model as single-select.
- ✅ Choice answers point to option IDs, so renaming an option doesn't break old answers.
- ➖ Two of the three value columns are always NULL. That costs a few bytes per row, which is negligible.
