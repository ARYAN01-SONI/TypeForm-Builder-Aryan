# 08 · Deployment

```mermaid
flowchart LR
    GH[GitHub<br/>main branch] -- auto deploy --> V[Vercel<br/>frontend/]
    GH -- auto deploy --> R[Render or Railway<br/>backend/ Dockerfile]
    R --- VOL[(Persistent volume<br/>/data/app.db)]
    U[Browser] --> V
    V -- NEXT_PUBLIC_API_URL --> R
```

| App | Host | Why |
|-----|------|-----|
| Frontend | **Vercel** | Made by the Next.js team; zero-config; a preview URL for every PR |
| Backend | **Render** (or Railway) | Runs our Dockerfile; a paid plan adds the **persistent volume** SQLite needs |

**Live now:** https://formflow-aryan.vercel.app (Vercel project `formflow-aryan`, root `frontend/`) and https://formflow-api-uuvv.onrender.com (Render service `formflow-api`, free plan, Docker, root `backend/`). The free Render plan has no disk, so the demo uses the seed-on-startup fallback below.

## The SQLite persistence problem

SQLite is a file. Most free container hosts have an **ephemeral** disk: every redeploy or restart wipes it, and with it all forms and responses. The assignment says data "must persist".

**Solution:** mount a persistent volume at `/data` and set `DATABASE_URL=sqlite:////data/app.db`.
- Railway: volumes are available on its starter plan.
- Render: needs a paid instance with a persistent disk.
- **Fallback if no volume is available:** seeding on startup means the demo still works after a restart, but data entered by users would reset. Document this in the README if it applies.

## Configuration

### Backend (`backend/.env.example`)
| Variable | Example | Purpose |
|----------|---------|---------|
| `DATABASE_URL` | `sqlite:///./app.db` (local) · `sqlite:////data/app.db` (prod) | DB file location |
| `CORS_ORIGINS` | `http://localhost:3000,https://<app>.vercel.app` | Allowed frontend origins |
| `PUBLIC_BASE_URL` | `https://<app>.vercel.app` | Used to build share links (`{base}/to/{slug}`) |
| `SEED_ON_STARTUP` | `true` | Seed when the DB has no users (the code default is `false`) |
| `MAX_REQUEST_BYTES` | `1000000` | Request-body limit; larger requests get a 413 |
| `APP_NAME` | `Formflow API` | Title in the OpenAPI schema |
| `DEFAULT_CREATOR_NAME` | `Alex Morgan` | Name of the single creator account |
| `DEFAULT_CREATOR_EMAIL` | `creator@formflow.dev` | Email that identifies that account |

### Frontend (`frontend/.env.example`)
| Variable | Example | Purpose |
|----------|---------|---------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000/api/v1` | Backend base URL |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | Canonical URL, used only as `metadataBase` for OG/Twitter tags |

Share links are not built by the frontend. The backend returns `public_url` (built from its `PUBLIC_BASE_URL`) on every form, so set `PUBLIC_BASE_URL` to the Vercel URL. `NEXT_PUBLIC_*` values are inlined at build time, so redeploy after changing them.

## Backend container
- Base image `python:3.12-slim`; install with `uv sync --frozen --no-dev`.
- Start command: `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
- Health check: `GET /health`.
- Run **one** worker process. SQLite allows a single writer, and one async worker is plenty for a demo.

## Environments
| Env | Frontend | Backend | DB |
|-----|----------|---------|----|
| Local | `npm run dev` :3000 | `uvicorn --reload` :8000 | `backend/app.db` |
| Preview (each PR) | Vercel preview URL | the production backend | prod DB (read-mostly use) |
| Production | Vercel (from `main`) | Render (from `main`) | Container disk, re-seeded on restart (a volume once on a paid plan) |

## Release checklist (before submitting)
- [ ] Repo made **public** (Settings → General → Danger Zone → Change visibility)
- [ ] Both deployments green; demo link opens with seeded data
- [ ] A published seed form opens at `/to/<slug>` in a private window (no login)
- [ ] The README has the live URLs
- [ ] Tag `v1.0.0` and create a GitHub release
