# ADR-0002: FastAPI rather than Django

**Status:** Accepted · **Date:** 2026-12-13

## Context
The backend must be Python with FastAPI or Django. The frontend is a separate Next.js app, so the backend serves only a JSON API: no templates, no admin, no server-rendered pages.

## Decision
FastAPI + SQLAlchemy 2.0 + Alembic + Pydantic v2.

## Reasons
- **API-only by design.** Django's strengths (admin, templates, forms) would go unused. Django REST Framework would have to be added on top.
- **Pydantic validation** fits form-answer validation naturally and produces precise `422` details.
- **Automatic OpenAPI** gives Swagger docs for the evaluators, and the frontend generates its TypeScript types from it.
- **Explicit and small.** Every layer (router → service → repository) is visible code, which is easy to explain in the interview.

## Consequences
- ➖ No built-in admin panel. Not needed: the builder is the admin.
- ➖ We wire up the ORM, migrations and settings ourselves (Django bundles them). This is a one-time setup cost.
