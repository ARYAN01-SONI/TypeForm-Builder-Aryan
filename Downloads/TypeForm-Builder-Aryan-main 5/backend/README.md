# Formflow backend

The REST API behind Formflow, a Typeform clone. It stores forms, questions and responses in SQLite. Creators use it to build and publish forms and read results, and respondents use its public endpoints to load a published form and submit answers. All business rules (validation, soft delete, publishing) live here.

|                              | Version                                                                   |
| ---------------------------- | ------------------------------------------------------------------------- |
| Python                       | 3.12 (pinned in `.python-version`)                                        |
| FastAPI · Uvicorn            | 0.168.0 · 0.56.0                                                          |
| SQLAlchemy · Alembic         | 2.1.10 · 1.20.1                                                           |
| Pydantic · pydantic-settings | 2.14.4 · 2.16.4                                                           |
| SQLite                       | the copy bundled with Python (3.53.1 here)                                |
| Tooling                      | uv 0.13 · Ruff 0.17.7 · mypy 2.4.1 (strict) · pytest 9.2.0 · httpx 0.29.0 |

Exact versions come from `uv.lock`. For how this app fits next to the frontend, see the [root README](../README.md).

## Quick start

Run everything from `backend/`, because `.env` and `alembic.ini` are looked up in the current directory.

```bash
uv sync                          # creates .venv with app + dev dependencies
cp .env.example .env             # `make install` at the repo root does this for you
uv run alembic upgrade head      # create / migrate app.db
uv run uvicorn app.main:app --reload --port 8000
```

| What                                              | Live                                              | Local                            |
| ------------------------------------------------- | ------------------------------------------------- | -------------------------------- |
| Swagger UI. You can try every endpoint from here. | https://formflow-api-uuvv.onrender.com/docs       | http://localhost:8000/docs       |
| Liveness check: `{"status": "ok"}`                | https://formflow-api-uuvv.onrender.com/health     | http://localhost:8000/health     |
| The API itself                                    | https://formflow-api-uuvv.onrender.com/api/v1/... | http://localhost:8000/api/v1/... |

### Environment variables

`app/core/config.py` (`Settings`) reads these from the environment or `.env`. Names are case-insensitive. `.env.example` lists all eight; it differs from the code defaults only in `SEED_ON_STARTUP`.

| Variable                | Meaning                                                                                            | Default in `config.py`  | In `.env.example`                                                          |
| ----------------------- | -------------------------------------------------------------------------------------------------- | ----------------------- | -------------------------------------------------------------------------- |
| `DATABASE_URL`          | SQLAlchemy URL of the SQLite file                                                                  | `sqlite:///./app.db`    | same; with a persistent disk: `sqlite:////data/app.db`                     |
| `CORS_ORIGINS`          | Comma-separated frontend origins allowed by CORS                                                   | `http://localhost:3000` | same; on Render: `https://formflow-aryan.vercel.app,http://localhost:3000` |
| `PUBLIC_BASE_URL`       | Frontend base URL, used to build share links `{PUBLIC_BASE_URL}/to/{slug}` (trailing `/` stripped) | `http://localhost:3000` | same; on Render: `https://formflow-aryan.vercel.app`                       |
| `SEED_ON_STARTUP`       | Seed demo data on startup if the database has no users                                             | `false`                 | `true`                                                                     |
| `MAX_REQUEST_BYTES`     | Request body limit, enforced by `RequestGuard` (413 above it)                                      | `1000000`               | same                                                                       |
| `APP_NAME`              | Title in the OpenAPI schema                                                                        | `Formflow API`          | same                                                                       |
| `DEFAULT_CREATOR_NAME`  | Name of the single creator account                                                                 | `Alex Morgan`           | same                                                                       |
| `DEFAULT_CREATOR_EMAIL` | Email that identifies that account                                                                 | `creator@formflow.dev`  | same                                                                       |

### Everyday commands

| Command                                                                   | Does                                                                                  |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `uv run pytest`                                                           | All tests (`-q` is already set in `pyproject.toml`)                                   |
| `uv run ruff check . && uv run ruff format --check .`                     | Lint and format check                                                                 |
| `uv run mypy app`                                                         | Strict type check                                                                     |
| `uv run python -m app.seed.run [--reset]`                                 | Seed an empty database; `--reset` deletes all users first, which cascades to all data |
| `uv run python -m app.scripts.export_openapi openapi.json`                | Write the OpenAPI schema without starting a server                                    |
| `make test` / `make lint` / `make seed` / `make migrate` / `make gen-api` | The same, for both apps, from the repo root                                           |

## Architecture

The code is layered. Each layer calls only the one below it.

```mermaid
flowchart TD
    A["api/v1/ (routers)<br/>parse request, call a service, shape the response"] --> S
    S["services/<br/>business rules + transactions"] --> R
    S --> Q["question_types/<br/>one handler per type: validate, store, summarise"]
    R["repositories/<br/>non-trivial SQL queries"] --> M
    S --> M["models/<br/>SQLAlchemy tables"]
    M --> DB[(SQLite)]
```

| Layer             | Job                                                                              | Why it exists                                                                                                                    |
| ----------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `api/`            | Routes, dependencies (`deps.py`), request and response models                    | Keeps HTTP details out of the rules. Each route handler is two or three lines.                                                   |
| `services/`       | Use cases such as publish, duplicate, reorder and submit; owns every transaction | One place for business rules, testable without HTTP                                                                              |
| `repositories/`   | Grouped counts, summary aggregates, keyset paging, eager-loading options         | SQL that needs care lives in one place per aggregate                                                                             |
| `models/`         | Tables, relationships, constraints                                               | The schema, in Python                                                                                                            |
| `question_types/` | Per-type validation, storage mapping and stats                                   | Adding a type is one file, not `if type == ...` everywhere ([ADR-0005](../docs/architecture/adr/0005-question-type-registry.md)) |
| `schemas/`        | Pydantic DTOs                                                                    | They define the OpenAPI contract that the frontend's types are generated from                                                    |

Services take a `Session` in their constructor, and simple reads go through the ORM relationships directly. For example, `QuestionService` has no repository.

### One request end to end: public submit

`POST /api/v1/public/forms/{slug}/responses` with `{"answers": [{"question_id": "...", "value": ...}], "started_at": "..."}`:

```mermaid
sequenceDiagram
    participant C as Browser
    participant MW as CORSMiddleware → RequestGuard
    participant R as public.submit_response
    participant PS as PublicFormService
    participant RS as ResponseService.submit
    participant H as REGISTRY[q.type]
    participant DB as SQLite
    C->>MW: POST JSON (body ≤ 1 MB)
    MW->>R: SubmitRequest validated (extra="forbid")
    R->>PS: get_published(slug)
    PS->>DB: form + questions + options (3 SELECTs, selectinload)
    PS-->>R: Form, or NotFound → 404 (drafts too)
    R->>RS: submit(form, body, user_agent)
    loop every active question
        RS->>H: is_empty / validate_answer / to_columns
    end
    alt any problem
        RS-->>C: 422 envelope, one detail per question_id
    else all valid
        RS->>DB: transaction(): INSERT response, answers, answer_choices
        RS-->>C: 201 {"response_id": "..."}
    end
```

`submit` collects **every** error before it answers: unknown question IDs, duplicates, missing required answers and invalid values. The frontend can then map each message to its question in one pass.

## Folder and file map

```
backend/
├── app/
│   ├── main.py                 create_app(): settings, engine, middleware, routers, error handlers, startup seed
│   ├── api/
│   │   ├── deps.py             get_db (session per request), get_current_user, FormService, OwnedForm
│   │   └── v1/
│   │       ├── router.py       api_router (/api/v1) + GET /me; attaches ERROR_RESPONSES to every route
│   │       ├── forms.py        form CRUD, duplicate, publish, unpublish
│   │       ├── questions.py    add, reorder, update, delete questions
│   │       ├── responses.py    list, get, delete responses; CSV export; summary
│   │       └── public.py       respondent endpoints (no auth)
│   ├── core/
│   │   ├── config.py           Settings (pydantic-settings), get_settings()
│   │   ├── errors.py           AppError → NotFound/Conflict/ValidationFailed; envelope handlers
│   │   ├── middleware.py       RequestGuard: body-size cap + crash → 500 envelope
│   │   ├── ids.py              new_id() (UUID4), new_slug() (8 random letters/digits)
│   │   └── time.py             utcnow() (timezone-aware)
│   ├── db/
│   │   ├── base.py             Base with constraint naming convention; UUIDPrimaryKey, CreatedAt, Timestamps mixins
│   │   ├── session.py          create_db_engine() + SQLite PRAGMAs, create_session_factory(), transaction()
│   │   ├── types.py            UTCDateTime: stores naive UTC, returns aware UTC
│   │   └── migrations/         Alembic env.py + versions/0001_initial_schema.py
│   ├── models/                 user.py, form.py, question.py (Question, QuestionOption), response.py (Response, Answer, AnswerChoice), enums.py
│   ├── schemas/                common.py (envelope, Page, RequestSchema), form.py, question.py, response.py, summary.py, user.py
│   ├── services/               form_service.py (FormService, PublicFormService), question_service.py, response_service.py, user_service.py
│   ├── repositories/           form_repo.py (FormRepository), response_repo.py (ResponseRepository, SummaryStats)
│   ├── question_types/         base.py (contract), registry.py (REGISTRY), _text.py / _choice.py (shared bases), one file per type
│   ├── seed/                   data.py (3 demo forms as dataclasses), run.py (seed, seed_if_empty, CLI)
│   └── scripts/export_openapi.py
├── tests/                      conftest.py, api/, unit/, test_migrations.py, test_seed.py
├── openapi.json                exported contract; input to the frontend's `npm run gen:api`
├── alembic.ini · pyproject.toml · uv.lock · Dockerfile · .env.example
```

## Data model

Full detail (ER diagram, every column): [docs/architecture/03-database-schema.md](../docs/architecture/03-database-schema.md).

```mermaid
erDiagram
    users ||--o{ forms : owns
    forms ||--o{ questions : has
    forms ||--o{ responses : receives
    questions ||--o{ question_options : "has (choice types)"
    responses ||--o{ answers : contains
    questions ||--o{ answers : "answered by"
    answers ||--o{ answer_choices : picks
    question_options ||--o{ answer_choices : "picked in"
```

- **IDs** are UUID strings (`new_id`). A form also has a unique 8-character `slug` for its public link, which can't be guessed.
- **JSON columns:** `forms.theme` (colours and font) and `forms.settings` (welcome and thank-you screen text), both typed by Pydantic models (see [Theme and settings](#theme-and-settings-typed-json)), `questions.properties` (type settings such as `steps` or `max_length`) and `responses.metadata` (user agent; the ORM attribute is `meta` because `metadata` is reserved).
- **Typed answers** ([ADR-0003](../docs/architecture/adr/0003-typed-answer-columns.md)): each `answers` row uses at most one of `value_text`, `value_number` and `value_bool`, enforced by the `single_value_column` CHECK. Choice answers use none of them and store rows in `answer_choices` instead. `UNIQUE(response_id, question_id)` allows one answer per question.
- **Enums as CHECKs:** `forms.status`, `questions.type` and `responses.status` are limited by CHECK constraints generated from `models/enums.py`.
- **Positions** are 0-based and kept contiguous by `QuestionService._renumber`. The index on `(form_id, position)` is deliberately **not** unique, because SQLite checks uniqueness row by row, which would break swapping two positions inside one transaction.

### Soft delete

[ADR-0004](../docs/architecture/adr/0004-soft-delete-questions.md). In `QuestionService.delete`:

- A question **without answers** is hard-deleted (removed from `form.questions`; `delete-orphan` issues the `DELETE`).
- A question **with answers** gets `deleted_at = utcnow()`. It disappears from the builder and the public form (`Form.active_questions`), but results still show it as "(deleted)" (`result_questions`).
- Options follow the same rule in `_sync_options`: an option that someone picked is soft-deleted, and one nobody picked is removed.
- Deleting a form or a response is a real delete, and `ON DELETE CASCADE` removes everything below it.

### SQLite PRAGMAs

`_set_sqlite_pragmas` in `db/session.py` runs on every new connection:

| PRAGMA                | Why                                                      |
| --------------------- | -------------------------------------------------------- |
| `foreign_keys = ON`   | SQLite ignores foreign keys (and so cascades) without it |
| `journal_mode = WAL`  | Readers don't block the writer                           |
| `busy_timeout = 5000` | Wait up to 5 s for a lock instead of failing at once     |

Also: `check_same_thread=False`, because FastAPI runs sync endpoints in a thread pool, and `StaticPool` for in-memory URLs, so every session sees the same database.

### Migrations

`alembic.ini` points at `app/db/migrations`. `env.py` takes the URL from `DATABASE_URL` and uses `render_as_batch=True`, so later migrations can `ALTER` SQLite tables (copy-and-move).

```bash
uv run alembic upgrade head                                          # apply
uv run alembic current                                               # where am I
uv run alembic revision --autogenerate --rev-id 0003 -m "add x"      # new file: versions/0003_add_x.py
uv run ruff format app/db/migrations                                 # generated files use single quotes
```

Review every autogenerated file. Two things to watch for:

- On SQLite, autogenerate can't compare the `DESC` indexes `ix_forms_owner_id_updated_at` and `ix_responses_form_id_submitted_at`, so it adds a drop and recreate of both. Delete those lines. `tests/test_migrations.py` skips them for the same reason.
- Autogenerate doesn't detect CHECK constraint changes. Write those by hand.

`test_migration_matches_models` upgrades a fresh database and checks that the migrations match the models.

## API overview

All routes are under `/api/v1` except `/health`. Detail and examples: [docs/architecture/04-api-design.md](../docs/architecture/04-api-design.md).

| Method | Path                                          | Purpose                                                    | Main status codes |
| ------ | --------------------------------------------- | ---------------------------------------------------------- | ----------------- |
| GET    | `/health`                                     | Liveness                                                   | 200               |
| GET    | `/me`                                         | The current (default) creator                              | 200               |
| GET    | `/forms`                                      | Workspace list with response counts, newest update first   | 200               |
| POST   | `/forms`                                      | Create a draft (body optional: `{"title"}`)                | 201, 422          |
| GET    | `/forms/{form_id}`                            | Form with its active questions and options                 | 200, 404          |
| PATCH  | `/forms/{form_id}`                            | Update `title`; `theme` / `settings` merged                | 200, 404, 422     |
| DELETE | `/forms/{form_id}`                            | Delete with everything below it                            | 204, 404          |
| POST   | `/forms/{form_id}/duplicate`                  | Deep copy as a draft, without responses                    | 201, 404          |
| POST   | `/forms/{form_id}/publish`                    | Publish (needs ≥ 1 question)                               | 200, 404, 409     |
| POST   | `/forms/{form_id}/unpublish`                  | Back to draft; same slug if republished                    | 200, 404          |
| POST   | `/forms/{form_id}/questions`                  | Add a question (optional `position`)                       | 201, 404, 422     |
| PUT    | `/forms/{form_id}/questions/order`            | Reorder: every active ID exactly once                      | 200, 404, 422     |
| PATCH  | `/forms/{form_id}/questions/{question_id}`    | Partial update; `properties` merged; `options` = full list | 200, 404, 422     |
| DELETE | `/forms/{form_id}/questions/{question_id}`    | Hard or soft delete (see above)                            | 204, 404          |
| GET    | `/forms/{form_id}/responses?page=&page_size=` | Completed responses, newest first, plus table columns      | 200, 404, 422     |
| GET    | `/forms/{form_id}/responses/export.csv`       | Streamed CSV of every response                             | 200, 404          |
| GET    | `/forms/{form_id}/responses/{response_id}`    | One response                                               | 200, 404          |
| DELETE | `/forms/{form_id}/responses/{response_id}`    | Delete one response                                        | 204, 404          |
| GET    | `/forms/{form_id}/summary`                    | Count, average time, per-question stats                    | 200, 404          |
| GET    | `/public/forms/{slug}`                        | Published form for respondents (no internal ID)            | 200, 404          |
| POST   | `/public/forms/{slug}/responses`              | Submit a response                                          | 201, 404, 422     |

Any request can also get **413** (body too large) or **500** (unhandled error), both in the envelope.

**Error envelope.** Every error, including FastAPI's own validation errors and 404/405, has one shape (`core/errors.py`):

```json
{
  "error": {
    "code": "validation_error",
    "message": "Some answers are invalid.",
    "details": [
      { "message": "Please fill this in.", "question_id": "…", "field": null }
    ]
  }
}
```

`question_id` is set for answer errors. `field` is a dotted path for request-shape errors, such as `options.0.id`. Codes: `not_found`, `conflict`, `validation_error`, `payload_too_large`, `method_not_allowed`, `internal_error`, `http_error`.

**Pagination.** `page` (1–10 000) and `page_size` (1–100, default 25) are query parameters. Responses use `Page[T]`: `items`, `total`, `page` and `page_size`, plus `questions` (the columns) for `ResponsePage`.

**Strict request models.** Every request body extends `RequestSchema` (`extra="forbid"`), so a misspelled field returns 422 instead of being ignored. `required` and `position` are `StrictBool` / `StrictInt`, and `TypeProperties` is `strict=True` with `extra="forbid"`, so `"allow_multiple": "yes"` is rejected.

**Stable operation IDs.** `generate_unique_id_function=_operation_id` uses the route function's name (`list_forms`, `submit_response`…), so the generated TypeScript names stay readable.

## Key concepts explained

### The question-type registry

`question_types/registry.py` maps every `QuestionType` to one handler instance: `REGISTRY[type]`, looked up with `get_handler(type)`. Each handler subclasses `QuestionTypeHandler[P]` from `base.py`:

| Member                                       | Used by                                 | Does                                                                                |
| -------------------------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------- |
| `properties_model` (a `TypeProperties`)      | `parse_properties` in `QuestionService` | Validates `properties` and fills in defaults, e.g. rating `steps=5`, `shape="star"` |
| `required_message`                           | `submit`                                | "Please fill this in." or, for selection types, "Please make a selection."          |
| `is_empty(raw)`                              | `submit`                                | `None`, `[]` or blank text counts as unanswered                                     |
| `validate_answer(q, raw)`                    | `submit`                                | Returns the clean value or raises `AnswerError(message)`                            |
| `to_columns(value)` / `from_columns(answer)` | submit / read                           | Maps to and from `AnswerColumns(value_text, value_number, value_bool, option_ids)`  |
| `summarize(q, stats)`                        | `summarize`                             | Builds that type's summary model from the pre-aggregated `SummaryStats`             |
| `format_answer(q, value)`                    | CSV export                              | Plain text, e.g. `4 / 5`, `Yes`, option labels                                      |

Shared bases keep the types small: `TextHandlerBase` (`_text.py`) is used by short text, long text and email, and `ChoiceHandlerBase` (`_choice.py`) by multiple choice and dropdown. `uses_options(type)` tells the services which types have options.

**How to add a new question type (backend)**, e.g. `opinion_scale`:

1. Add the member to `QuestionType` in `app/models/enums.py`.
2. Create `app/question_types/opinion_scale.py` with an `OpinionScaleProperties(TypeProperties)` model and an `OpinionScaleHandler(QuestionTypeHandler[OpinionScaleProperties])` that sets `type` and `properties_model` and implements `validate_answer`, `to_columns`, `from_columns` and `summarize`. Override `format_answer` or `required_message` if needed. Subclass `TextHandlerBase` or `ChoiceHandlerBase` if the new type fits one of them.
3. Register an instance in `REGISTRY` in `registry.py`. If it stores options, add it to `uses_options`.
4. If its stats look different, add a summary model with a new `kind` literal in `schemas/summary.py` and add it to `QuestionSummaryItem`. If it needs a new aggregate, extend `SummaryStats` and `ResponseRepository.summary_stats`.
5. Write a migration by hand that recreates the `ck_questions_type` CHECK constraint with the new value, inside `op.batch_alter_table("questions")`.
6. Add unit tests in `tests/unit/test_question_types.py` (`test_registry_covers_every_type` fails until step 3 is done), then run `make gen-api` and do the frontend half (see [frontend/README.md](../frontend/README.md#how-to-add-a-new-question-type)).

### Theme and settings: typed JSON

[ADR-0008](../docs/architecture/adr/0008-typed-theme-json.md). `forms.theme` and `forms.settings` stay JSON columns (no migration), but every request and response goes through models in `schemas/form.py`:

- **`Theme`:** `background_color`, `question_color`, `answer_color`, `button_color`, `button_text_color` (each `HexColor`, `^#[0-9a-fA-F]{6}$`) and `font` (`Literal["inter", "montserrat", "lora", "nunito", "jetbrains_mono"]`).
- **`FormSettings`:** `welcome_screen` (`title`, `description`, `button_label`) and `thank_you_screen` (`title`, `description`, `button_text` of at most 40 characters, `button_url` matching `^https?://\S+$`).
- Screen texts are trimmed (`strip_whitespace`), and the link check ignores case.
- **Lenient reads:** `lenient(model, stored)` drops unknown keys and invalid values from stored JSON instead of raising, so an old or hand-edited row can't cause a 500.
- Every key is optional, and the models extend `RequestSchema`, so an unknown key, a bad colour or font, or a `javascript:` link is a 422. Responses (`FormDetail`, `PublicForm`) return every key, `null` when unset.
- **Merge on PATCH:** `FormService.update` runs `_merge(stored, data.theme.model_dump(exclude_unset=True))`, and the same for `settings`. Keys that are sent replace stored ones, keys that are left out stay, `null` removes a key, and nested objects (the screens) merge key by key. `exclude_unset` is what tells "sent as null" apart from "not sent". `"theme": null` (or `"settings": null`) clears the whole object. `_merged` starts from the lenient copy of the stored JSON and validates the result before the transaction, so nothing invalid commits. The builder's autosave relies on this to send only the changed key.
- **`accent_color`:** the workspace list reads the theme's button colour in the same grouped query with `func.json_extract(Form.theme, "$.button_color")` (SQLite JSON1), so it costs no extra query and no JSON parsing in Python.
- The seed writes `theme` / `settings` directly; `test_seeded_theme_and_settings_match_the_schema` checks them against the models.

### Logic jumps

- **Table:** `logic_rules` (migration 0002): `form_id`, source `question_id`, `position` among the source's rules, `op` (CHECK), `value` JSON (option ID, boolean or number), `target_question_id` (null = End). Indexed on `(form_id, question_id, position)` and `(target_question_id)`.
- **Endpoints:** `GET /forms/{id}/logic` and `PUT /forms/{id}/logic`, which validates the whole set (source and target in the form, target later than source, op allowed for the type, option belongs to the question, value type, ratings 1..steps) and swaps it in one transaction. `GET /forms/{id}` and the public form include the rules as `logic`.
- **Path-aware submit:** `ResponseService.submit` validates every answer, then `compute_path` walks from the first question taking the first matching rule (or the next question). Required is enforced only on the path; answers off the path are dropped, even invalid ones.
- **Clean-up:** `prune_logic(form)` runs inside reorder, question delete (hard or soft) and options edits, and deletes rules whose question, target or option is gone or whose jump now points backwards.

### Transactions

`get_db` gives each request one session. Services wrap every write in `transaction(session)` from `db/session.py`: it commits on success and rolls back on any exception. Unlike `with session.begin():`, it also works when the session has already started a transaction by reading, which SQLAlchemy does automatically. Multi-row changes are therefore all-or-nothing: a submit with all its answers, a duplicate with all questions and options, a reorder, a question insert that shifts later positions. The session factory uses `expire_on_commit=False`, so objects can still be read after the commit to build the response.

### Middleware: body size and CORS

`main.py` adds `RequestGuard` first and `CORSMiddleware` second. The last one added is the outermost, so CORS wraps the guard, and even 413 and 500 responses carry `Access-Control-Allow-Origin`; without that header the browser would hide the real error. `RequestGuard` (`core/middleware.py`) is plain ASGI:

- It counts bytes as `receive()` streams them, so chunked uploads with no `Content-Length` are limited too. Past `max_request_bytes` it raises `HTTPException(413)`, which becomes the envelope.
- It catches any unhandled exception, logs it and returns a `500 internal_error` envelope, unless the response has already started.

### Seeding

`seed/data.py` describes three forms as frozen dataclasses (`SeedForm`, `SeedQuestion`): **Customer Feedback Survey** (`feedback`, all 8 types, 25 responses), **Event Registration** (`devsummt`, 15 responses, the "Lavender" theme and a custom thank-you screen) and **Product Ideas** (`ideasbox`, a draft). `seed/run.py` creates them **through the services**, so seeded data follows every business rule. `Random(2026)` makes the answers the same on every run, and responses are spread over the last 30 days.

- `seed_if_empty` only seeds when the `users` table is empty. Demo forms you delete stay deleted after a restart.
- `create_app` calls it in the lifespan when `SEED_ON_STARTUP` is true.
- `python -m app.seed.run --reset` deletes all users (the cascade removes everything else) and seeds again. `make seed` runs it.

### CSV export

`ResponseService.export_csv` is a **generator** that `StreamingResponse` sends line by line, so memory stays flat however many responses there are.

- **Keyset paging:** `ResponseRepository.list_completed_after(form_id, last, EXPORT_BATCH=500)` fetches the next batch with `submitted_at < last.submitted_at OR (equal AND id > last.id)` and no `OFFSET`, so every batch costs the same.
- **Columns:** `Response ID`, `Submitted at` (ISO 8601, seconds), then one column per question from `result_questions`, including soft-deleted questions marked "(deleted)". Cells come from each handler's `format_answer`.
- **Escaping:** the `csv` module handles quotes and commas. `_safe` prefixes `'` to cells that start with `= + - @ \t \r` (CSV/formula injection) unless the cell is a number such as `-5.5`.
- **Excel:** the first line starts with a UTF-8 BOM. The filename is `{slug}-responses.csv`.
- The route is declared **before** `/responses/{response_id}`, otherwise `export.csv` would match as an ID.

### Query performance

- **`selectinload`** instead of lazy loading: `FormRepository._tree` loads form → questions → options in 2 extra queries, and `response_repo._answers` loads responses → answers → choices the same way. The number of queries stays fixed however many rows there are (no N+1).
- **Workspace counts:** `list_with_counts` uses one grouped subquery with an outer join, not a count per form.
- **Summary:** `summary_stats` runs five grouped queries for the whole form: answered per question, picks per option, number histogram, yes/no counts, and latest texts with `row_number() OVER (PARTITION BY question_id)`. Handlers only shape those results. Averages, min and max come from the histogram (`number_summary`). `average_seconds` uses SQLite `julianday()`.
- **Indexes** match the queries: `(owner_id, updated_at DESC)`, `(form_id, position)`, `(form_id, submitted_at DESC)`, `answers(question_id)`, `answer_choices(option_id)`.
- `Answer.choices` is ordered by the option's position through a correlated subquery, so choices always come back in form order.

## Testing

```bash
uv run pytest                       # 154 tests, under 3 s
uv run pytest tests/unit -k rating  # one area
```

| Path                                   | Covers                                                                                                                                                                                              |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/conftest.py`                    | `client` fixture: a fresh `create_app(Settings(database_url="sqlite://", _env_file=None))` on in-memory SQLite with `create_all`, per test. Helpers `create_form`, `get_form`, `publish`, `submit`. |
| `tests/unit/test_question_types.py`    | Every handler: empty values, valid and invalid answers, columns, property defaults and limits, `percent()` rounding                                                                                 |
| `tests/api/test_forms.py`              | Health, `/me`, CRUD, strict bodies, cascade delete, duplicate, publish rules, drafts 404 publicly, theme/settings validation and merge, `accent_color`                                              |
| `tests/api/test_questions.py`          | Insert position, reorder rules, option sync, hard vs soft delete, property merge, strict bodies                                                                                                     |
| `tests/api/test_public_and_results.py` | Submit success and full 422 lists, summary numbers, pagination, delete, CSV (keyset paging with `EXPORT_BATCH=1`, escaping, BOM), average time                                                      |
| `tests/api/test_http.py`               | 413 with and without `Content-Length`, 500 envelope with CORS headers, page bounds                                                                                                                  |
| `tests/test_migrations.py`             | Alembic `head` matches the models                                                                                                                                                                   |
| `tests/test_seed.py`                   | Seed is idempotent, runs only without users, dates are consistent, theme and settings match the schema                                                                                              |

## Conventions and tooling

- **Ruff** (`pyproject.toml`): line length 100, rule sets `E F W I B UP SIM RUF N C4 PT`. Run `ruff check` and `ruff format`.
- **mypy `strict = true`** with the Pydantic plugin, on `app/`. The code uses PEP 695 generics (`class Page[T]`, `QuestionTypeHandler[P: TypeProperties]`).
- **Datetimes** are always timezone-aware UTC (`utcnow()`). `UTCDateTime` rejects naive values.
- **OpenAPI is the contract.** After changing a schema or route, run `make gen-api` from the repo root. It runs `export_openapi` into `backend/openapi.json` and then the frontend's `npm run gen:api`. CI (`.github/workflows/ci-backend.yml`) fails if `openapi.json` is out of date.
- **CI** runs `uv sync --frozen`, ruff check, ruff format check, mypy, pytest and the OpenAPI diff on every PR that touches `backend/`.
- **Docker** (`Dockerfile`): `python:3.12-slim` plus uv, `uv sync --frozen --no-dev`, then `alembic upgrade head && uvicorn ... --port ${PORT}` (default 8000) with a `/health` `HEALTHCHECK`. It runs **one worker**, because SQLite has a single writer ([ADR-0007](../docs/architecture/adr/0007-sqlite-on-persistent-volume.md)).
- **Deploy** ([doc 08](../docs/architecture/08-deployment.md)): live on Render's free web service at https://formflow-api-uuvv.onrender.com, built from this `Dockerfile` (root directory `backend/`), with `CORS_ORIGINS` and `PUBLIC_BASE_URL` pointing at https://formflow-aryan.vercel.app and `SEED_ON_STARTUP=true`. The free plan has no disk, so the database resets to the seed data on each restart. For lasting data, mount a persistent disk at `/data` and set `DATABASE_URL=sqlite:////data/app.db`.

## Interview cheat-sheet

**Why FastAPI over Django?** The app is a JSON API with no server-rendered pages or admin. FastAPI gives typed request and response models, automatic OpenAPI (which drives the frontend types), dependency injection and little boilerplate. See [ADR-0002](../docs/architecture/adr/0002-fastapi-over-django.md).

**How do you avoid N+1 queries?** With eager loading through `selectinload`: one `IN (...)` query per relationship level. Counts and stats come from grouped queries (`list_with_counts`, `summary_stats`), never from a loop. In the QA pass, query counts per request were the same at 25 and 525 responses.

**Why typed answer columns instead of one JSON `value`?** SQL can aggregate them directly (`AVG(value_number)`, `GROUP BY value_bool`), the database checks the types, and choices become real foreign keys to options, so renaming an option relabels old answers. A CHECK allows at most one value column per row.

**What happens when a question with answers is deleted?** It is soft-deleted (`deleted_at`). It disappears from the builder and the public form, but results, the drawer and the CSV still show it as "(deleted)". Without answers it is hard-deleted. Positions are renumbered either way.

**How does validation work on submit?** The router validates the body's shape with Pydantic (strict, `extra="forbid"`). Then `ResponseService.submit` asks each question's registry handler to check the value and collects every error into one 422 with a `question_id` per detail.

**Why the registry pattern?** Type-specific rules live in one class per type, not in `if/elif` chains spread across services. Adding a type means adding a handler, registering it, and adding a migration for the CHECK.

**How are transactions handled?** One session per request. Each write runs in `transaction()`, so it commits fully or rolls back fully. Reads need no explicit transaction.

**How is the public endpoint protected?** It returns the same 404 for drafts as for unknown slugs, so drafts can't be discovered. Slugs are random (62⁸ possibilities) and the internal form ID is never exposed. Bodies are capped at 1 MB, with at most 500 answers per submit, user agents truncated to 500 characters, and every value validated against the form's own questions.

**Why SQLite?** It needs zero setup, there is one file to back up, and it is fast enough for one writer. WAL, foreign keys and a busy timeout are switched on per connection. The cost: one Uvicorn worker and a persistent volume in production ([ADR-0007](../docs/architecture/adr/0007-sqlite-on-persistent-volume.md)).

**How does the CSV export scale?** It streams from a generator in batches of 500 using keyset paging (no `OFFSET`), so memory and time per batch stay flat. Cells are escaped against formula injection.

**Why is the theme JSON and not columns?** It is only ever read and written whole, never filtered or aggregated, and most keys are unset for most forms. Typed Pydantic models give the same validation and a typed OpenAPI contract without a migration; a `PATCH` merges key by key, with `null` clearing a key ([ADR-0008](../docs/architecture/adr/0008-typed-theme-json.md)).

**Why forward-only logic jumps?** A target must come after its source, so the path can never loop and needs no cycle detection; the walk always ends ([ADR-0009](../docs/architecture/adr/0009-forward-only-logic-jumps.md)).

**How do the client and server agree on the path?** The same small pure function exists on both sides (`compute_path` here, `computePath` in the frontend's `lib/logic.ts`), tested with the same hand-copied cases. The server recomputes the path on submit, so a stale or tampered client can't skip a required question on the path.

**How would you add authentication?** Replace `get_current_user` in `api/deps.py`. Every creator route already depends on it and every query is scoped by `owner_id`, so nothing else changes.
