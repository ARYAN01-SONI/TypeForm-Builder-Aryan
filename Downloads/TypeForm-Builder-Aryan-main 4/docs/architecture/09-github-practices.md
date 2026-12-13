# 09 · GitHub practices

## Branching: GitHub Flow

`main` is always deployable. All work happens on short-lived branches that merge back through a pull request.

```
main ──●────────●─────────●──────────●──▶   (auto-deploys)
        \      / \       /  \       /
         feat/backend-crud  feat/builder  feat/respondent-flow …
```

| Prefix | Use |
|--------|-----|
| `feat/` | New feature (`feat/form-builder`) |
| `fix/` | Bug fix (`fix/rating-keyboard-input`) |
| `docs/` | Docs only (`docs/architecture`) |
| `chore/` | Tooling, deps, config (`chore/ci-setup`) |
| `refactor/` | Code change with no behaviour change |
| `test/` | Tests only |

**Why GitHub Flow and not Git Flow?** One developer, continuous deployment, a short project. Git Flow's `develop` and `release/*` branches would add ceremony with no benefit.

## Commits: Conventional Commits

```
<type>(<scope>): <imperative summary, ≤ 72 chars>

<optional body: what and why, not how>
```

Types: `feat` `fix` `docs` `style` `refactor` `perf` `test` `build` `ci` `chore`
Scopes: `frontend` `backend` `db` `api` `builder` `respondent` `results` `workspace` `deps`

Examples:
```
feat(builder): add drag-and-drop question reordering
fix(api): return 404 for unpublished forms on public endpoint
docs(architecture): add database schema and ADRs
```

Commits made with AI assistance carry a `Co-Authored-By: Claude …` trailer. The assignment explicitly allows AI, and this keeps its use visible.

## Pull requests
- **One PR per phase or feature**, ideally under ~500 changed lines, so it can be reviewed.
- Use the PR template (`.github/pull_request_template.md`): what, why, how to test, screenshots for UI, checklist.
- **Squash merge.** Each PR becomes one clean Conventional Commit on `main`, and `main` history reads like a changelog.
- Delete the branch after merging (enable "Automatically delete head branches" in repo settings).
- Link the issue: `Closes #12`.

## Issues and project board
- One issue per checklist item group in [01-requirements](01-requirements.md), created from the `feature` / `bug` templates.
- Labels: `frontend`, `backend`, `db`, `must-have`, `placeholder`, `bonus`, `bug`.
- Optional: a GitHub Project board (Todo → In progress → Done) to show planning.

## CI (GitHub Actions)
Added in Phase 0 together with the app scaffolds. Workflows only run when their folder changes:

| Workflow | Trigger | Steps |
|----------|---------|-------|
| `ci-frontend.yml` | PR / push touching `frontend/**` | `npm ci` → `lint` → `typecheck` → `build` |
| `ci-backend.yml` | PR / push touching `backend/**` | `uv sync` → `ruff check` → `ruff format --check` → `mypy` → `pytest` |

## Branch protection on `main`
Set in repo Settings → Branches → Add rule:
- [x] Require a pull request before merging
- [x] Require status checks to pass (both CI workflows)
- [x] Require linear history (fits squash merge)
- [ ] Required approvals: 0 (solo project; the PR is still the review record)

Note: GitHub only enforces branch protection on **private** repos for paid plans. It works on public repos for free, so turn it on once the repo is made public.

## Secrets and hygiene
- `.env` files are git-ignored; `.env.example` files document every variable.
- `*.db` / SQLite files are git-ignored (local data must not be committed).
- Deployment secrets live in Vercel / Railway settings, never in the repo.
- The assignment brief (`Deleverables/`) is git-ignored. It is the professor's document, and the repo becomes public.

## Releases
- Tag `v1.0.0` at submission; create a GitHub Release with highlights and the demo link.
- Later fixes: `v1.0.x`.
