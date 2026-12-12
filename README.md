# Typeform Builder

A full-stack clone of Typeform's core experience: build forms with a drag-and-drop builder, publish them with a shareable link, collect answers through a conversational one-question-at-a-time flow, and view the results.

> 🚧 In progress. Setup instructions, the live demo link and screenshots will be added as the build progresses.

## Tech stack

| Layer | Stack |
|-------|-------|
| Frontend | Next.js (App Router) · TypeScript · Tailwind CSS · Radix UI · TanStack Query · Zustand · dnd-kit · Framer Motion |
| Backend | Python · FastAPI · SQLAlchemy 2.0 · Alembic · Pydantic v2 |
| Database | SQLite |
| Hosting | Vercel (frontend) · Railway/Render (backend) |

## Documentation

All design decisions are in [`docs/architecture/`](docs/architecture/README.md):

- [Requirements & assumptions](docs/architecture/01-requirements.md)
- [System architecture](docs/architecture/02-system-architecture.md)
- [Database schema](docs/architecture/03-database-schema.md)
- [API design](docs/architecture/04-api-design.md)
- [Frontend](docs/architecture/05-frontend-architecture.md) · [Backend](docs/architecture/06-backend-architecture.md)
- [Folder structure](docs/architecture/07-folder-structure.md) · [Deployment](docs/architecture/08-deployment.md)
- [GitHub practices](docs/architecture/09-github-practices.md) · [Implementation plan](docs/architecture/10-implementation-plan.md)
- [Architecture Decision Records](docs/architecture/adr/README.md)

## Use of AI

This project was built with AI assistance (Claude), which the assignment allows. Every prompt used is recorded in [`prompt-log/PROMPTS.md`](prompt-log/PROMPTS.md), and AI-assisted commits carry a `Co-Authored-By` trailer.
