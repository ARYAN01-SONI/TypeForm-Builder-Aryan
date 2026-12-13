# Architecture — Typeform Builder

This folder is the design record for the project. Each document covers one concern, says what was decided, and gives the reasons.

| # | Document | What it answers |
|---|----------|-----------------|
| 01 | [Requirements](01-requirements.md) | What the assignment asks for, as a checklist with a scope for each item |
| 02 | [System architecture](02-system-architecture.md) | The parts of the system, how they talk, and the tech stack with reasons |
| 03 | [Database schema](03-database-schema.md) | Tables, relationships, constraints, ER diagram |
| 04 | [API design](04-api-design.md) | REST endpoints, payloads, errors, validation |
| 05 | [Frontend architecture](05-frontend-architecture.md) | Routes, feature modules, state, animation, the question-type registry |
| 06 | [Backend architecture](06-backend-architecture.md) | Layers, modules, validation, seeding, testing |
| 07 | [Folder structure](07-folder-structure.md) | Full monorepo tree and why it is laid out that way |
| 08 | [Deployment](08-deployment.md) | Hosting, environments, configuration, SQLite persistence |
| 09 | [GitHub practices](09-github-practices.md) | Branching, commits, PRs, CI, releases |
| 10 | [Implementation plan](10-implementation-plan.md) | Phases, order of work, time budget, definition of done |
| — | [Decision records (ADRs)](adr/) | One short file per key decision |

## The system in one picture

```mermaid
flowchart LR
    subgraph Browser
        C[Creator<br/>Builder · Workspace · Results]
        R[Respondent<br/>Public form /to/:slug]
    end
    subgraph Vercel
        FE[Next.js app<br/>TypeScript · App Router]
    end
    subgraph Render/Railway
        API[FastAPI<br/>REST /api/v1]
        DB[(SQLite<br/>persistent volume)]
    end
    C --> FE
    R --> FE
    FE -- JSON over HTTPS --> API
    API -- SQLAlchemy --> DB
```

## Guiding principles

1. **The two hard parts come first.** The assignment says the builder and the animated one-question-at-a-time flow matter most, so they get the most time and the cleanest code.
2. **One definition per question type.** Each question type is defined once, in a registry, on each side (frontend and backend). Adding a type means adding one entry, not editing ten switch statements.
3. **Server is the source of truth.** The client validates for good UX; the server validates again for correctness. The two never disagree, because the rules come from the same type definitions.
4. **Boring, explainable technology.** Every library choice has to be easy to defend in the evaluation interview.
5. **Small, reviewable changes.** Each phase is a branch and a pull request with a clear description.
