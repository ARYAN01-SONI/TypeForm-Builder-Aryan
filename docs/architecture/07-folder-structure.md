# 07 · Folder structure

A **monorepo**: one repository with two independently built and deployed apps. The assignment requires `frontend/` and `backend/` at the root. See [ADR-0001](adr/0001-monorepo.md).

```
TypeForm-Builder-Aryan/
├── .github/
│   ├── workflows/
│   │   ├── ci-frontend.yml        # lint · typecheck · build  (runs when frontend/** changes)
│   │   └── ci-backend.yml         # ruff · mypy · pytest      (runs when backend/** changes)
│   ├── ISSUE_TEMPLATE/
│   │   ├── feature.md
│   │   └── bug.md
│   └── pull_request_template.md
│
├── frontend/                      # Next.js app → deployed to Vercel
│   ├── public/                    # static assets (logo, favicon, OG image)
│   ├── src/
│   │   ├── app/
│   │   │   ├── (creator)/
│   │   │   │   ├── layout.tsx                   # top bar
│   │   │   │   ├── workspace/page.tsx
│   │   │   │   └── forms/[formId]/
│   │   │   │       ├── layout.tsx               # Create · Workflow · Connect · Share · Results tabs
│   │   │   │       ├── create/page.tsx
│   │   │   │       ├── workflow/page.tsx        # logic editor
│   │   │   │       ├── connect/page.tsx         # Coming soon
│   │   │   │       ├── share/page.tsx
│   │   │   │       └── results/page.tsx
│   │   │   ├── (public)/to/[slug]/page.tsx      # respondent flow
│   │   │   ├── layout.tsx                       # html, fonts, providers, <Toaster/>
│   │   │   ├── providers.tsx                    # QueryClientProvider
│   │   │   └── not-found.tsx
│   │   ├── features/
│   │   │   ├── workspace/   {components/, hooks/, api.ts}
│   │   │   ├── builder/     {components/, hooks/, store.ts, api.ts}
│   │   │   ├── respondent/  {components/, useFormFlow.ts, api.ts}
│   │   │   └── results/     {components/, hooks/, api.ts}
│   │   ├── question-types/
│   │   │   ├── registry.ts
│   │   │   ├── types.ts
│   │   │   └── <one folder per type>/ {index.ts, Input.tsx, SettingsPanel.tsx, SummaryView.tsx, schema.ts}
│   │   ├── components/
│   │   │   ├── ui/                  # button, dialog, dropdown-menu, switch, input, tooltip…
│   │   │   └── common/              # ComingSoon, EmptyState, ConfirmDialog, Logo
│   │   ├── lib/
│   │   │   ├── api/  {client.ts, errors.ts, query-keys.ts}
│   │   │   └── utils.ts
│   │   ├── styles/globals.css
│   │   └── types/api.generated.ts   # generated — do not edit
│   ├── .env.example
│   ├── eslint.config.mjs  ·  prettier.config.mjs  ·  tailwind / postcss config
│   ├── next.config.ts  ·  tsconfig.json
│   └── package.json  ·  package-lock.json
│
├── backend/                       # FastAPI app → deployed to Render/Railway
│   ├── app/                       # (module layout in 06-backend-architecture.md)
│   ├── tests/
│   │   ├── conftest.py            # in-memory DB, TestClient fixtures
│   │   ├── unit/                  # question-type handlers
│   │   └── api/                   # endpoint tests
│   ├── alembic.ini
│   ├── Dockerfile
│   ├── .env.example
│   ├── pyproject.toml  ·  uv.lock
│
├── docs/
│   └── architecture/              # ← this folder
│       └── adr/
│
├── prompt-log/PROMPTS.md          # record of AI prompts used (assignment allows AI)
├── .editorconfig
├── .gitignore
├── Makefile                       # make dev · make test · make lint · make seed
└── README.md                      # setup, stack, overview, schema, API, assumptions
```

## Why it's laid out this way

| Decision | Reason |
|----------|--------|
| `frontend/` + `backend/` at the root | Required by the assignment; each deploys from its own subfolder |
| `src/` in the frontend | Keeps config files apart from app code (Next.js convention) |
| `app/` holds routes only | Pages stay thin; logic lives in `features/` and can be reused and tested |
| `features/` by screen, `question-types/` by type | Code is grouped by what it's for, not by file kind. A change to "rating" touches one folder. |
| `components/ui` vs `components/common` | Generic primitives vs app-specific shared pieces |
| Generated API types in `types/` | Clearly separated from hand-written code |
| `backend/app` + `backend/tests` | Standard Python layout; tests mirror the app |
| `docs/architecture/adr/` | The ADR convention widely used in industry: short, numbered, never rewritten, only superseded |
| Root `Makefile` | One command set for both apps, so a reviewer can run everything without reading two toolchains |
| Per-app `.env.example` | Documents every config value; real `.env` files are never committed |
