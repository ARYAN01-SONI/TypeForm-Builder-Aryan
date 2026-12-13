# ADR-0001: One monorepo with `frontend/` and `backend/`

**Status:** Accepted · **Date:** 2026-12-13

## Context
The assignment asks for one public repository containing `frontend/` and `backend/`. The two apps share one contract (the API) and change together, feature by feature.

## Decision
One repository. Each app lives in its own top-level folder with its own toolchain, CI workflow (path-filtered) and deployment. A root `Makefile` gives a single entry point (`make dev`, `make test`).

## Consequences
- ✅ One PR can change the API and its UI together. Reviewers see the whole feature.
- ✅ Matches the required submission layout.
- ➖ Two toolchains (npm, uv) in one repo, handled by path-filtered CI and the Makefile.
- We do not use a monorepo build tool (Turborepo/Nx). With only two apps in different languages, it would add complexity for no gain.
