# ADR-0007: Host SQLite on a persistent volume

**Status:** Accepted · **Date:** 2026-12-13

## Context
SQLite is mandated and is a single file. Most free container hosts have ephemeral disks, so data would vanish on every redeploy. The assignment requires forms and responses to persist, and requires a hosted demo.

## Decision
Deploy the backend as a Docker container on a host with persistent volumes (Railway preferred, Render with a disk as the alternative). Mount the volume at `/data` and store `app.db` there. Run a single worker, with WAL mode on.

## Consequences
- ✅ Data survives redeploys and restarts.
- ✅ No change from local development except `DATABASE_URL`.
- ➖ One writer at a time. That is fine for a demo, and the reason we don't scale horizontally.
- ➖ The host may need a low-cost paid tier. Fallback: `SEED_ON_STARTUP` keeps the demo usable even if the disk resets.
