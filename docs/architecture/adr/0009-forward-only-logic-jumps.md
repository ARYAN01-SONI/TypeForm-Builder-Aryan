# ADR-0009: Forward-only logic jumps, first match wins, path computed on the server

**Status:** Accepted · **Date:** 2026-12-13

## Context
Basic branching is a bonus requirement: send respondents to different questions based on their answers. Typeform allows arbitrary jumps, including backwards ones, which can create loops. The respondent flow runs in the browser, but the server must still decide which answers are valid and which questions were required. The two must agree.

## Decision
- **Rules:** `IF <source question's answer> <op> <value> THEN jump to <target question | End>`, stored in a `logic_rules` table. Ops depend on the type: `is` / `is_not` for choice types (an option ID; `is` on multi-select means "includes"), `is` for yes/no, `eq` / `neq` / `lt` / `lte` / `gt` / `gte` for number and rating, and `always` (no value) for any type. Text answers have no conditions.
- **First match wins:** a question's rules are tried in order; the first that matches decides. With no match, go to the next question by position. Only `always` matches an unanswered question.
- **Forward only:** a target must come after its source. The API rejects other rules, and the service deletes rules that a reorder turns backwards (as well as rules whose question, target or option is deleted), in the same transaction as the edit. So the path can never loop.
- **Whole-set replace:** `PUT /forms/{id}/logic` validates and swaps the form's entire rule set at once. Rules are few per form, and the builder always has the full set.
- **Server-computed path:** on submit, the server validates every answer, walks the path from the first question with one pure function (`compute_path`) over the valid answers, enforces `required` only on the path, and ignores answers to questions off it. The respondent flow uses an equivalent pure function (`computePath` in `lib/logic.ts`) locally, and both are tested with the same cases.

## Consequences
- ✅ No cycle detection is needed: forward-only targets guarantee the walk ends.
- ✅ A tampered or stale client can't skip a required question that is on the path, and can't store answers to questions the logic skipped.
- ✅ Respondents get no extra requests: the rules come with the public form.
- ✅ Easy to explain: one table, one walk, one sentence per rule.
- ➖ The evaluator exists twice (Python and TypeScript). Mitigated by keeping both small; the two test suites (`tests/unit/test_logic_path.py`, `src/lib/logic.test.ts`) are hand-mirrored copies of the same cases, so a change to one must be copied to the other.
- ➖ No AND/OR conditions, no backward jumps, no variables or scoring. A reorder can silently delete rules; the builder reloads them and shows a toast when that happens.
- ➖ Whole-set replace changes rule IDs on each save. Nothing refers to rule IDs, so this is acceptable.
