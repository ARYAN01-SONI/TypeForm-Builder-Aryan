# 10 · Implementation plan

Budget: about **24 hours** (the assignment's estimate). The order follows risk: the backbone first, then the two hardest pieces (builder, respondent flow), then results and polish. Each phase is one branch and one PR.

| Phase | Branch | Scope | Est. | Done when |
|-------|--------|-------|------|-----------|
| 0 | `docs/architecture` | Architecture docs, ADRs, repo hygiene files | 1 h | ✅ Merged |
| 1 · Foundation | `feat/foundation` | Backend: models, Alembic migration, repositories, services, every API endpoint, question-type registry, seed data, tests. Frontend: Next.js scaffold, design tokens, UI primitives, API client + generated types, question-type registry with an `Input` for all 8 types. Tooling: Makefile, CI workflows, `.env.example`s. | 7 h | `make dev` runs both apps; Swagger can run the whole flow; seed data present; CI green |
| 2 · Builder | `feat/workspace-builder` | Workspace (forms list, create / rename / duplicate / delete, status + count), 3-pane builder, add-question modal, inline editing, settings panel, required toggle, dnd reorder, autosave, live preview, publish + share dialog | 7 h | Every one of the 8 types can be created, edited and reordered; changes persist |
| 3 · Respondent | `feat/respondent-flow` | `/to/[slug]`, flow state machine, transitions, keyboard nav, progress, client validation, submit, thank-you, 422 handling | 5 h | A seeded form can be filled with the keyboard alone; invalid input is blocked on both client and server |
| 4 · Results & release | `feat/results-polish` | Summary tab, responses table, response drawer, placeholders (Workflow, Connect, theme, thank-you settings), visual polish, final README | 4 h | Stats match the seeded data; README complete |
| — | `feat/bonus-*` | Only if time remains, in this order: CSV export → dark mode → custom themes → partial responses → basic logic jumps | — | — |

## How each phase runs

```mermaid
flowchart LR
    D[Developer agent<br/>builds on the phase branch] --> Q[QA agent<br/>independent review + tests]
    Q -- bugs found --> F[Fix on the same branch]
    F --> Q
    Q -- pass --> PR[Pull request] --> M[Squash merge to main]
```

- **Developer agent:** builds the phase on its own branch, following these docs, and commits in small Conventional Commits.
- **QA agent:** a separate agent that did not write the code. It runs lint, type checks, tests and builds, starts the apps, exercises the API and pages, checks the phase against the checklist in [01](01-requirements.md), and reports each bug with steps to reproduce.
- **Gate:** the phase merges only when QA passes. Phase 4 ends with a full regression pass over every MUST item.

## Order of work inside the hard phases

**Builder (Phase 2)**
1. Static 3-pane layout matching Typeform
2. Question list + selection + type icons
3. Canvas renders the selected question using the registry `Input` (preview mode)
4. Inline title/description editing → store → debounced autosave
5. Settings panel: required toggle + type-specific properties + options editor
6. Add-question modal; delete with confirm
7. dnd-kit reorder
8. Publish / unpublish + share dialog

**Respondent flow (Phase 3)**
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
