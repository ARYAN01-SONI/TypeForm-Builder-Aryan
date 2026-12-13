# 06 · Backend architecture

FastAPI, in `backend/`. A layered design: requests flow downwards, and no layer calls one above it.

```
HTTP ─▶ api/ (routers + deps.py)   parse request, call a service, shape the response. No SQL, no rules.
        │
        ▼
     services/                      business rules and every transaction (publish, duplicate, submit, reorder)
        │   ├──────────────────▶ question_types/  validation, storage mapping + stats per type (registry)
        │   ▼
        │  repositories/            the non-trivial queries: form_repo.py, response_repo.py
        ▼   │
     models/ ◀┘                     ORM tables  ─▶  SQLite
```

There are two repositories, not one per table. `FormRepository` handles the workspace list with response counts, owner-scoped and slug lookups that eager-load questions and options, and slug checks. `ResponseRepository` handles paging, keyset paging for the CSV export, the average time and the grouped `summary_stats` queries. Everything else is simple enough to go straight through the ORM from the service. For example, `QuestionService` works on `form.questions` and has no repository.

**Why layers?** Routers stay tiny and readable. Business rules can be tested without HTTP. The SQL that needs care lives in one place per aggregate. Each layer is easy to point at and explain in the interview.

## Modules

```
backend/app/
├── main.py              # app factory: middleware, routers, error handlers, startup seed
├── core/
│   ├── config.py        # pydantic-settings (see Configuration below)
│   ├── errors.py        # AppError hierarchy → error-envelope handlers
│   ├── middleware.py    # RequestGuard: request-body cap (413) + crash → 500 envelope
│   ├── ids.py           # uuid + slug generators
│   └── time.py          # utcnow() (timezone-aware)
├── db/
│   ├── base.py          # DeclarativeBase + naming convention; UUIDPrimaryKey, CreatedAt, Timestamps mixins
│   ├── session.py       # engine + SQLite PRAGMAs, session factory, transaction() helper
│   ├── types.py         # UTCDateTime column type
│   └── migrations/      # Alembic env + versions/
├── models/              # enums.py user.py form.py question.py response.py
├── schemas/             # Pydantic DTOs: common.py form.py question.py response.py summary.py user.py
├── repositories/        # form_repo.py response_repo.py (+ SummaryStats)
├── services/            # form_service.py (FormService, PublicFormService) question_service.py
│                        # response_service.py (submit, list, CSV export, summary) user_service.py
├── question_types/      # ⭐ registry
│   ├── base.py          # QuestionTypeHandler abstract base class, AnswerColumns, AnswerError
│   ├── registry.py      # REGISTRY, get_handler(), uses_options()
│   ├── _text.py _choice.py   # shared bases for text and choice types
│   └── short_text.py long_text.py email.py number.py multiple_choice.py dropdown.py yes_no.py rating.py
├── api/
│   ├── deps.py          # get_db (one session per request), get_current_user (the default creator), OwnedForm
│   └── v1/
│       ├── router.py    # /api/v1: includes the routers below, plus GET /me
│       └── forms.py questions.py responses.py public.py
├── seed/
│   ├── data.py          # 2 published forms (every question type, 25 + 15 responses) and 1 draft
│   └── run.py           # idempotent seed (python -m app.seed.run [--reset])
└── scripts/
    └── export_openapi.py  # writes openapi.json without starting a server
```

## Configuration

`core/config.py` (`Settings`, pydantic-settings) reads these from the environment or `backend/.env`. `backend/.env.example` lists all of them.

| Variable | Code default | Purpose |
|----------|--------------|---------|
| `DATABASE_URL` | `sqlite:///./app.db` | SQLite file (production: `sqlite:////data/app.db`) |
| `CORS_ORIGINS` | `http://localhost:3000` | Comma-separated allowed frontend origins |
| `PUBLIC_BASE_URL` | `http://localhost:3000` | Frontend base URL for share links: `{base}/to/{slug}` |
| `SEED_ON_STARTUP` | `false` (`true` in `.env.example`) | Seed demo data when the database has no users |
| `MAX_REQUEST_BYTES` | `1000000` | Request-body limit; larger requests get a 413 |
| `APP_NAME` | `Formflow API` | Title in the OpenAPI schema |
| `DEFAULT_CREATOR_NAME` | `Alex Morgan` | Name of the single creator account |
| `DEFAULT_CREATOR_EMAIL` | `creator@formflow.dev` | Email that identifies that account |

## The question-type registry (backend side) ⭐

The mirror of the frontend registry. Each type subclasses an abstract base class:

```python
class QuestionTypeHandler[P: TypeProperties](ABC):
    type: QuestionType
    properties_model: type[P]                  # validates `properties` JSON in the builder
    required_message = REQUIRED_MESSAGE        # selection types override it
    def validate_answer(self, q: Question, raw: Any) -> AnswerValue: ...  # raises AnswerError
    def to_columns(self, value: AnswerValue) -> AnswerColumns: ...        # value_text / number / bool / option_ids
    def from_columns(self, answer: Answer) -> AnswerValue | None: ...
    def summarize(self, q: Question, stats: SummaryStats) -> QuestionSummaryItem: ...
    def format_answer(self, q: Question, value: AnswerValue) -> str: ...  # CSV cell (has a default)
```

`summarize` doesn't query the database. `ResponseRepository.summary_stats(form_id)` first runs five grouped queries for the whole form, and each handler shapes its question's numbers from that `SummaryStats`.

`ResponseService.submit()` loops over the form's questions and calls `get_handler(q.type).validate_answer(...)`. It collects every error, not just the first, so it can return one complete `422`.

## Transactions
- One request = one DB session (`get_db` in `api/deps.py`).
- Every write in a service runs inside `with transaction(self.session):` (`db/session.py`). It commits on success and rolls back on any exception, so multi-row operations (submit, duplicate, reorder, insert with shifted positions, publish) fully succeed or fully roll back. Unlike `with session.begin():`, it also works when the session has already begun a transaction by reading (SQLAlchemy autobegin), which is the normal case because the service loads the form first.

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
