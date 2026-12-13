# 04 · API design

REST over JSON. Base path **`/api/v1`**. Interactive docs come for free at `/docs` (Swagger) and `/openapi.json`.

## Conventions

| Topic | Rule |
|-------|------|
| Resource naming | Plural nouns; nesting shows ownership (`/forms/{id}/questions`) |
| Verbs | `GET` read · `POST` create / action · `PATCH` partial update · `PUT` full replace · `DELETE` remove |
| Actions | State changes that aren't plain field edits get an action sub-resource: `POST /forms/{id}/publish` |
| Casing | `snake_case` in JSON (Pydantic default). The generated TS types keep the same names. |
| IDs | UUID strings. Public forms are addressed by `slug`. |
| Pagination | `?page=1&page_size=25` → `{ "items": [...], "total", "page", "page_size" }` |
| Timestamps | ISO 8601, UTC |
| Status codes | `200` read/update · `201` created · `204` deleted · `404` not found · `409` conflict · `422` validation |

### Error envelope
Every error has the same shape, so the frontend handles errors in one place:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Some answers are invalid.",
    "details": [{ "question_id": "…", "message": "Please enter a valid email." }]
  }
}
```

## Creator endpoints

The current user is always the seeded creator (no auth header). Every lookup is still scoped by `owner_id`, so adding auth later is a one-line change in a dependency.

### Forms
| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/forms` | Workspace list: `id, title, status, response_count, updated_at, public_url` |
| `POST` | `/forms` | Create a blank form → `201` with the full form |
| `GET` | `/forms/{form_id}` | Full form for the builder (questions + options, in order) |
| `PATCH` | `/forms/{form_id}` | Rename; update `theme` / `settings` |
| `DELETE` | `/forms/{form_id}` | Delete form and all its data → `204` |
| `POST` | `/forms/{form_id}/duplicate` | Deep copy → `201` |
| `POST` | `/forms/{form_id}/publish` | → `{ status, public_url }`. `409` if the form has no questions. |
| `POST` | `/forms/{form_id}/unpublish` | Back to draft; the public link then returns 404 |

### Questions
| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/forms/{form_id}/questions` | Add a question (`type`, optional `position`, otherwise appended) |
| `PATCH` | `/forms/{form_id}/questions/{question_id}` | Edit title, description, required, properties, options |
| `DELETE` | `/forms/{form_id}/questions/{question_id}` | Hard or soft delete (see [03](03-database-schema.md)) |
| `PUT` | `/forms/{form_id}/questions/order` | Body `{ "question_ids": [...] }`: the full new order, applied in one transaction |

**Why per-question endpoints rather than saving the whole form document?** Smaller payloads for autosave, no lost updates between fields, and a cleaner REST design to defend. Reorder is a separate `PUT` because it is one atomic operation on the collection.

**Properties** in a question `PATCH` are merged into the current ones, so autosave can send only the keys that changed (e.g. `{"properties": {"steps": 7}}` keeps `shape`). The merged result is validated against the type's properties model.

**Logic clean-up:** a reorder, a question delete, or an options `PATCH` that removes an option also deletes the logic rules it breaks, in the same transaction (see [03](03-database-schema.md)).

**Theme and settings** in a form `PATCH` merge the same way: keys that are sent replace the stored ones, keys that are left out stay, and `null` clears a key. In `settings` each screen merges key by key too, so `{"settings": {"thank_you_screen": {"title": "Thanks!"}}}` keeps the description; `{"settings": {"welcome_screen": null}}` removes the welcome screen, and `"theme": null` or `"settings": null` clears the whole object. Screen texts are trimmed. Stored JSON that no longer fits the models is read leniently (unknown keys and invalid values are dropped) and cleaned on the next `PATCH`, whose merged result is validated before it commits. Both are validated against typed models ([03](03-database-schema.md)): a colour that isn't `#rrggbb`, an unknown font or an unknown key is a `422`. `GET /forms/{id}` and `GET /public/forms/{slug}` return both, with every key present (`null` when unset); the workspace list returns the theme's `button_color` as `accent_color`.

**Options** are sent inside the question `PATCH` as an ordered array. Items with an `id` are updated; items without one are created; existing options that are missing from the array are deleted (soft-deleted if they have answers).

### Logic ✱
| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/forms/{form_id}/logic` | The form's rules, in form order |
| `PUT` | `/forms/{form_id}/logic` | Body `{ "rules": [...] }`: replaces the whole rule set atomically → the stored rules |

`GET /forms/{form_id}` and the public form also carry the rules as `logic`, so the builder and the respondent need no extra request.

A rule: `{ "question_id", "op", "value", "target_question_id" }` (`null` target = End). A `PUT` is checked as a whole and rejected with `422` (details per rule, e.g. `field: "rules.2.target_question_id"`) unless every rule passes:

| Check | |
|-------|---|
| Source and target | Belong to the form and aren't deleted |
| Forward only | The target comes after the source ([ADR-0009](adr/0009-forward-only-logic-jumps.md)) |
| Op fits the type | Choice types and dropdown: `is`, `is_not` (`is` on multi-select = "includes"). Yes/no: `is`. Number, rating: `eq`, `neq`, `lt`, `lte`, `gt`, `gte`. Every type: `always`. Text types have no other conditions. |
| Value fits the type | An option ID of that question, a boolean, a number, or a whole number in 1..steps for ratings; nothing for `always` |

**The path.** The questions a respondent sees: start at the first question; after each one its first matching rule decides (jump to the target, or End); with no match, go to the next question by position. Only `always` matches an unanswered question. Because targets are always later, the path always ends. The same pure function runs on the server (`compute_path`) and in the respondent flow (`computePath`), with the same test cases.

### Results
| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/forms/{form_id}/responses` | Paginated submissions, newest first, with answers inline (for the table) |
| `GET` | `/forms/{form_id}/responses/{response_id}` | One response in full |
| `DELETE` | `/forms/{form_id}/responses/{response_id}` | Remove a response |
| `GET` | `/forms/{form_id}/summary` | Per-question stats (below) |
| `GET` | `/forms/{form_id}/responses/export.csv` | ✱ Bonus: CSV export (streamed) |

Summary shape, which varies by question type:

```json
{
  "total_responses": 42,
  "questions": [
    { "question_id": "…", "type": "multiple_choice", "answered": 40,
      "options": [{ "option_id": "…", "label": "Red", "count": 25, "percent": 62.5 }] },
    { "question_id": "…", "type": "rating", "answered": 38, "average": 4.2,
      "distribution": { "1": 0, "2": 2, "3": 5, "4": 12, "5": 19 } },
    { "question_id": "…", "type": "short_text", "answered": 35, "latest": ["…", "…"] }
  ]
}
```

## Public endpoints (no auth)

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/public/forms/{slug}` | A published form's respondent view. `404` if it doesn't exist **or** is a draft (so drafts can't be detected). |
| `POST` | `/public/forms/{slug}/responses` | Submit all answers → `201 { response_id }`, or `422` with per-question details |

Submit body:

```json
{
  "answers": [
    { "question_id": "…", "value": "Jane" },
    { "question_id": "…", "value": 7 },
    { "question_id": "…", "value": true },
    { "question_id": "…", "value": ["option-id-1", "option-id-3"] }
  ],
  "started_at": "2026-12-12T10:00:00Z"
}
```

The server-side validation, driven by the question-type registry:
1. The form exists and is published.
2. Every `question_id` belongs to this form and is not deleted.
3. Each value is validated: right type and its rules (email format, number within min/max, rating within 1..steps, option IDs belong to that question, single-select gets one option, text length limits).
4. The path is computed from the valid answers (above). On the path, every required question needs a non-empty answer and every invalid answer is an error. Answers to questions off the path are ignored, not stored and not rejected.
5. Everything is written in one transaction: `responses` + `answers` + `answer_choices`.

✱ **Partial-response tracking (bonus):** add `POST /public/forms/{slug}/responses/start` → `in_progress` response, `PUT /public/responses/{id}/answers/{question_id}` for each answer, and `POST /public/responses/{id}/complete`. The core endpoint above stays unchanged.

## System
| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/health` | Liveness check for the host (outside `/api/v1`) |
| `GET` | `/api/v1/me` | The current (seeded) creator |
