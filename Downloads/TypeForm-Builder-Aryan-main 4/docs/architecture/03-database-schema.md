# 03 · Database schema

SQLite, managed with SQLAlchemy 2.0 models and Alembic migrations.

## Design goals

1. **Normalised where we query, flexible where we don't.** Options and answers get real tables and typed columns, because summary stats aggregate over them. Type-specific settings that are only ever read whole (e.g. rating scale size) live in a JSON column.
2. **History is never lost.** Editing a form must not corrupt or orphan existing responses.
3. **The database enforces integrity**, not just the app: foreign keys, `CHECK` constraints, unique constraints.

## ER diagram

```mermaid
erDiagram
    users ||--o{ forms : owns
    forms ||--o{ questions : contains
    forms ||--o{ responses : receives
    forms ||--o{ logic_rules : branches
    questions ||--o{ logic_rules : "source of"
    questions |o--o{ logic_rules : "target of (null = End)"
    questions ||--o{ question_options : "has (choice types)"
    responses ||--o{ answers : contains
    questions ||--o{ answers : "answered by"
    answers ||--o{ answer_choices : selects
    question_options ||--o{ answer_choices : "selected in"

    users {
        TEXT id PK "UUID"
        TEXT name
        TEXT email UK
        DATETIME created_at
    }
    forms {
        TEXT id PK "UUID"
        TEXT owner_id FK
        TEXT title
        TEXT slug UK "public link id"
        TEXT status "draft | published"
        DATETIME published_at
        JSON theme
        JSON settings "welcome / thank-you screen"
        DATETIME created_at
        DATETIME updated_at
    }
    questions {
        TEXT id PK
        TEXT form_id FK
        INTEGER position
        TEXT type
        TEXT title
        TEXT description
        BOOLEAN required
        JSON properties "type-specific config"
        DATETIME deleted_at "soft delete"
        DATETIME created_at
        DATETIME updated_at
    }
    question_options {
        TEXT id PK
        TEXT question_id FK
        INTEGER position
        TEXT label
        DATETIME deleted_at
    }
    responses {
        TEXT id PK
        TEXT form_id FK
        TEXT status "in_progress | completed"
        DATETIME started_at
        DATETIME submitted_at
        JSON metadata "user agent etc."
    }
    answers {
        TEXT id PK
        TEXT response_id FK
        TEXT question_id FK
        TEXT value_text
        REAL value_number
        BOOLEAN value_bool
    }
    answer_choices {
        TEXT answer_id PK,FK
        TEXT option_id PK,FK
    }
    logic_rules {
        TEXT id PK
        TEXT form_id FK
        TEXT question_id FK "source"
        INTEGER position "order among the source's rules"
        TEXT op "is | is_not | eq | neq | lt | lte | gt | gte | always"
        JSON value "option ID, boolean or number; null for always"
        TEXT target_question_id FK "null = End"
    }
```

## Tables

### `users`
The creator. One row is seeded; there is no auth (see the assumptions in [01](01-requirements.md)). It exists so that `forms.owner_id` is a real relationship and real auth can be added later without a migration.

### `forms`
| Column | Constraint | Notes |
|--------|-----------|-------|
| `owner_id` | FK → users, `ON DELETE CASCADE` | |
| `title` | `NOT NULL` | Defaults to "My new form" |
| `slug` | `UNIQUE NOT NULL` | 8-char URL-safe random ID, made when the form is created, so the public link stays the same across unpublish/republish |
| `status` | `CHECK (status IN ('draft','published'))` | |
| `published_at` | nullable | Set on first publish |
| `theme` | JSON, default `{}` | Colours and font (bonus: custom themes), shape below |
| `settings` | JSON, default `{}` | Welcome / thank-you screen text, shape below |

Index: `(owner_id, updated_at DESC)` for the workspace list.

Both JSON columns are typed by Pydantic models (`Theme`, `FormSettings` in `app/schemas/form.py`), so the API rejects anything else ([ADR-0008](adr/0008-typed-theme-json.md)). Every key is optional; a missing key means the default.

```jsonc
// theme
{
  "background_color": "#efeaff",   // each colour is "#rrggbb"
  "question_color": "#2d1b69",
  "answer_color": "#5b3cc4",
  "button_color": "#5b3cc4",
  "button_text_color": "#ffffff",
  "font": "montserrat"             // inter | montserrat | lora | nunito | jetbrains_mono
}
// settings
{
  "welcome_screen": { "title": "…", "description": "…", "button_label": "Register" },
  "thank_you_screen": {
    "title": "…", "description": "…",
    "button_text": "…",            // ≤ 40 characters
    "button_url": "https://…"      // http(s) only
  }
}
```

### `questions`
| Column | Constraint | Notes |
|--------|-----------|-------|
| `form_id` | FK → forms, `ON DELETE CASCADE` | |
| `position` | `NOT NULL` | 0-based order. A reorder rewrites positions in one transaction. |
| `type` | `CHECK (type IN ('short_text','long_text','multiple_choice','dropdown','email','number','yes_no','rating'))` | |
| `title` | `NOT NULL` | |
| `description` | nullable | Help text |
| `required` | `NOT NULL DEFAULT 0` | |
| `properties` | JSON, default `{}` | Type-specific settings, e.g. `{"steps":5,"shape":"star"}`, `{"min":0,"max":100}`, `{"allow_multiple":true}` |
| `deleted_at` | nullable | Soft delete, see [ADR-0004](adr/0004-soft-delete-questions.md) |

Index: `(form_id, position)`.

`position` is deliberately **not** `UNIQUE`. SQLite checks unique constraints row by row, so swapping two positions would fail partway through a reorder. The service layer keeps positions contiguous instead.

### `question_options`
The choices for `multiple_choice` and `dropdown` questions. Each is its own row (not a JSON array) so that:
- every option has a stable ID that answers can point to, even if its label is later edited;
- per-option counts are a plain `GROUP BY` join.

FK → questions `ON DELETE CASCADE`. Index `(question_id, position)`. Soft-deleted like questions.

### `responses`
One per submission. FK → forms `ON DELETE CASCADE`.
`status` is `completed` for every core-flow submission. `in_progress` exists for partial-response tracking ✱ (bonus), with no schema change needed.
Index: `(form_id, submitted_at DESC)` for the results table.

### `answers`
One row per answered question per response.
`UNIQUE (response_id, question_id)`: a question can't be answered twice in one response.

**Typed value columns.** Which column is used depends on the question type:

| Question type | Column |
|---------------|--------|
| short_text, long_text, email | `value_text` |
| number, rating | `value_number` |
| yes_no | `value_bool` |
| multiple_choice, dropdown | rows in `answer_choices` |

Why typed columns instead of one JSON `value`: `AVG(value_number)` for ratings and `COUNT` per option come straight from SQL, values are type-checked at rest, and the design is easy to explain. See [ADR-0003](adr/0003-typed-answer-columns.md).

### `answer_choices`
Join table answer ↔ option. Composite PK `(answer_id, option_id)`. Supports single- and multi-select with one model.

### `logic_rules`
Logic jumps ([ADR-0009](adr/0009-forward-only-logic-jumps.md)): *IF the source question's answer `op` `value` THEN jump to the target*. A question's rules are tried in `position` order and the first match wins; with no match the respondent goes to the next question.

| Column | Constraint | Notes |
|--------|-----------|-------|
| `form_id` | FK → forms, `ON DELETE CASCADE` | |
| `question_id` | FK → questions, `ON DELETE CASCADE` | The source question |
| `position` | `NOT NULL`, `CHECK (position >= 0)` | Order among the source question's rules |
| `op` | `CHECK (op IN ('is','is_not','eq','neq','lt','lte','gt','gte','always'))` | Which ops a type allows is checked by the service |
| `value` | JSON, nullable | An option ID (choice types), `true`/`false` (yes/no) or a number (number, rating); `null` for `always` |
| `target_question_id` | FK → questions, `ON DELETE CASCADE`, nullable | A later question; `null` = End (the thank-you screen) |

Indexes: `(form_id, question_id, position)` and `(target_question_id)`. Added by migration `0002`.

The whole rule set is replaced in one `PUT` (see [04](04-api-design.md)), so rules have no update path of their own.

## Behaviour rules (enforced in the service layer)

| Operation | Rule |
|-----------|------|
| Delete question | Hard delete if it has no answers; otherwise set `deleted_at`. Soft-deleted questions are hidden from the builder and the public form, and shown as "(deleted question)" in results. |
| Delete option | Same rule as questions. |
| Logic clean-up | In the same transaction as the edit: deleting a question (hard or soft) deletes the rules from and to it; deleting an option deletes the rules that use it; a reorder deletes the rules whose target is no longer after their source. |
| Duplicate form | Deep-copy questions, options and logic rules with new IDs, a new slug, `status='draft'`, title "Copy of …". Responses are not copied. |
| Delete form | Hard delete; cascades to everything. The UI asks for confirmation first. |
| Response count | `COUNT(*) WHERE status='completed'`, in one grouped query for the whole forms list (no N+1). |

## SQLite configuration

Set on every connection through a SQLAlchemy `connect` event:

```sql
PRAGMA foreign_keys = ON;   -- SQLite ignores FKs without this
PRAGMA journal_mode = WAL;  -- readers don't block the writer
PRAGMA busy_timeout = 5000; -- wait instead of failing on a brief lock
```

## Future-proofing (✱ = bonus items that need no breaking change)

- **File upload:** add the `file_upload` type to the CHECK constraint; `value_text` stores the stored file's URL.
- **Real auth:** `users` and `owner_id` already exist.
