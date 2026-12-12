# 06 · Backend architecture

FastAPI, in `backend/`. A layered design: each layer depends only on the one below it.

```
HTTP ─▶ api/ (routers)        parse request, call a service, shape the response. No SQL, no rules.
        │
        ▼
     services/                 business rules and transactions (publish, duplicate, submit, reorder)
        │        └──────────▶ question_types/  validation + stats per type (registry)
        ▼
     repositories/             all SQLAlchemy queries for one aggregate
        │
        ▼
     models/                   ORM tables  ─▶  SQLite
```

**Why layers?** Routers stay tiny and readable. Business rules can be unit-tested without HTTP. SQL lives in one place per aggregate. Each layer is easy to point at and explain in the interview.

## Modules

```
backend/app/
├── main.py              # app factory: middleware, routers, error handlers, startup seed
├── core/
│   ├── config.py        # pydantic-settings: DATABASE_URL, CORS_ORIGINS, PUBLIC_BASE_URL, SEED_ON_STARTUP
│   ├── errors.py        # AppError hierarchy → error-envelope handlers
│   └── ids.py           # uuid + slug generators
├── db/
│   ├── base.py          # DeclarativeBase, timestamp mixin
│   ├── session.py       # engine, SQLite PRAGMAs, get_db dependency
│   └── migrations/      # Alembic env + versions/
├── models/              # user.py form.py question.py response.py
├── schemas/             # Pydantic DTOs: form.py question.py response.py summary.py common.py
├── repositories/        # form_repo.py question_repo.py response_repo.py
├── services/            # form_service.py question_service.py response_service.py summary_service.py
├── question_types/      # ⭐ registry
│   ├── base.py          # QuestionTypeHandler protocol
│   ├── registry.py
│   └── short_text.py long_text.py email.py number.py multiple_choice.py dropdown.py yes_no.py rating.py
├── api/
│   ├── deps.py          # get_db, get_current_user (returns the seeded creator)
│   └── v1/
│       ├── router.py    # includes the routers below
│       ├── forms.py questions.py responses.py public.py me.py
└── seed/
    ├── data.py          # 2–3 published forms with all question types, plus 1 draft
    └── run.py           # idempotent seed (python -m app.seed.run)
```

## The question-type registry (backend side) ⭐

The mirror of the frontend registry. Each type implements:

```python
class QuestionTypeHandler(Protocol):
    type: QuestionType
    properties_model: type[BaseModel]          # validates `properties` JSON in the builder
    def validate_answer(self, q: Question, raw: Any) -> AnswerValue: ...  # raises AnswerError
    def to_columns(self, value: AnswerValue) -> AnswerColumns: ...        # value_text / number / bool / option_ids
    def summarize(self, q: Question, repo: ResponseRepo) -> QuestionSummary: ...
```

`response_service.submit()` loops over the form's questions and calls `registry[q.type].validate_answer(...)`. It collects every error, not just the first, so it can return one complete `422`.

## Transactions
- One request = one DB session (FastAPI dependency).
- Multi-row operations (submit, duplicate, reorder, publish) run inside `with session.begin():`, so they fully succeed or fully roll back.

## Errors
`core/errors.py` defines `NotFound`, `Conflict` and `ValidationFailed(details)`. A single exception handler turns them into the error envelope. FastAPI's built-in `RequestValidationError` is mapped to the same shape, so the client handles errors one way.

## Seeding
- Runs on startup when `SEED_ON_STARTUP=true` and the DB has no users. It is idempotent, which is important for the hosted demo.
- Creates: a default creator; **"Customer Feedback Survey"** (published, all 8 types, ~25 responses); **"Event Registration"** (published, ~15 responses); **"Product Ideas"** (draft, no responses).
- Responses use a fixed random seed, so the data is the same on every run and stats are realistic.

## Testing

| Level | Tool | What |
|-------|------|------|
| Unit | pytest | Each question-type handler: valid and invalid answers, `to_columns` |
| Service | pytest + in-memory SQLite | duplicate, reorder, soft delete, submit transaction |
| API | pytest + `TestClient` | Happy path and error cases per endpoint; public endpoints 404 on drafts |

The target is the critical paths, not a coverage number: submit validation, reorder and duplicate.

## Tooling
- `uv` for dependencies (`pyproject.toml` + `uv.lock`)
- `ruff check` + `ruff format`, and `mypy --strict` on `app/`
- `alembic upgrade head` runs at container start, before the app.
