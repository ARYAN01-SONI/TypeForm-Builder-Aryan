# 10 · Implementation plan

Budget: about **24 hours** (the assignment's estimate). The order follows risk: the backbone first, then the two hardest pieces (builder, respondent flow), then results and polish. Each phase is one branch and one PR.

| Phase | Branch | Scope | Est. | Done when |
|-------|--------|-------|------|-----------|
| 0 | `docs/architecture` | This folder, ADRs, repo hygiene files | 1 h | ✅ Merged |
| 1 | `chore/scaffold` | Next.js + FastAPI skeletons, lint/format/typecheck, Makefile, CI workflows, `.env.example`s, `/health` | 2 h | `make dev` runs both apps; CI is green |
| 2 | `feat/backend-core` | Models, Alembic migration, repos, services, forms + questions + public + responses endpoints, question-type registry, seed, tests | 5 h | Swagger can run the whole flow; pytest green; seed data present |
| 3 | `feat/workspace` | Forms list, create / rename / duplicate / delete, status + count, toasts, API client + generated types | 2 h | Workspace CRUD works against the real API |
| 4 | `feat/builder` | 3-pane builder, add-question modal, inline editing, settings panel, required toggle, dnd reorder, autosave, live preview, publish + share dialog | 6 h | Every one of the 8 types can be created, edited and reordered; changes persist |
| 5 | `feat/respondent-flow` | `/to/[slug]`, flow state machine, transitions, keyboard nav, progress, client validation, submit, thank-you, 422 handling | 5 h | A seeded form can be filled with the keyboard alone; invalid input is blocked on both client and server |
| 6 | `feat/results` | Summary tab, responses table, response drawer, placeholders (Workflow, Connect, theme, thank-you settings) | 2 h | Stats match the seeded data |
| 7 | `chore/release` | Visual polish pass against Typeform, README, deploy, make the repo public, `v1.0.0` | 1 h | Live link works in a private browser window |
| — | `feat/bonus-*` | Only if time remains, in this order: CSV export → dark mode → custom themes → partial responses → basic logic jumps | — | — |

## Order of work inside the hard phases

**Builder (Phase 4)**
1. Static 3-pane layout matching Typeform
2. Question list + selection + type icons
3. Canvas renders the selected question using the registry `Input` (preview mode)
4. Inline title/description editing → store → debounced autosave
5. Settings panel: required toggle + type-specific properties + options editor
6. Add-question modal; delete with confirm
7. dnd-kit reorder
8. Publish / unpublish + share dialog

**Respondent flow (Phase 5)**
1. Server fetch + 404 for drafts
2. `useFormFlow` state machine (index, answers, direction, errors)
3. Question screen with the registry `Input` (live mode)
4. AnimatePresence transitions (direction-aware)
5. Keyboard layer + OK button + progress bar
6. Client validation, then submit, then the thank-you screen
7. Server-error mapping (422 → jump to the question); mobile check; reduced motion

## Definition of done (every PR)
- [ ] The feature works against the real backend (not mocks)
- [ ] Lint, typecheck and tests pass in CI
- [ ] No `any` / `# type: ignore` without a comment explaining why
- [ ] The PR description says what changed, why, and how to test it, with screenshots for UI
- [ ] The relevant checklist items in [01](01-requirements.md) are ticked
- [ ] The prompt log is updated with the prompts used
