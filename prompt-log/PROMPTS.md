# Prompt Log

Every prompt given during this project is recorded here, in order: first the original wording, then a clearer, refined version that was used as the working instruction.

---

## Prompt 1 — Architecture plan

**Original:**
> Start the prompt logs from here.
>
> Go Through the list of deleverables from the assignment.
>
> Act as a Solution arcetect and Create the arcecture for me.
>
> Create an arcecture folder where everything is clearly mentioned and to the point and reasoning behind it. And I want you make the Arcecture and folder structure in the industry standerd way.
> Plan the arcecture.
> And use the best Github prectices.

**Refined:**
> Act as a solutions architect for the Typeform Builder assignment (`Deleverables/Assignment Typeform Clone.docx`).
>
> 1. Read the assignment and pull out every deliverable and requirement: must-have features, placeholders, bonus items, tech stack, evaluation criteria and submission rules.
> 2. Design the system architecture: frontend (Next.js + TypeScript), backend (Python + FastAPI or Django), and the SQLite database schema, the REST API, and the deployment approach.
> 3. Write it all up in an `architecture` folder (under `docs/`, the industry-standard place). Keep each document short and to the point. Give the reasoning behind every major decision, recording key decisions as Architecture Decision Records (ADRs).
> 4. Define an industry-standard monorepo folder structure (`frontend/`, `backend/`, `docs/`, `.github/`).
> 5. Write a phased implementation plan that fits the ~24-hour estimate.
> 6. Follow GitHub best practices: a branching strategy, Conventional Commits, PR and issue templates, `.gitignore`/`.editorconfig`, and a CI plan. Then commit and push the work to Aryan's repository.

---

## Prompt 2 — Phase-wise development with sub-agents and QA

**Original:**
> I want you to divide the task in 4 different phases and Allocated different sub agents to each one. and I want the QA in porcess as well.
> Start the Phase wise development. use my crome if you need to.
> Use the git brances for different features and updation in each one. and then finally merge it in the main for me to test.
>
> Start with the readme commit and push.

**Refined:**
> Begin building the Typeform Builder, following the architecture in `docs/architecture/`.
>
> 1. **Start by landing the docs.** Merge the architecture/README pull request (#1) into `main` so the documentation is the base for all later work.
> 2. **Regroup the implementation plan into 4 phases**, and give each phase its own sub-agent:
>    - Phase 1: foundation — backend core (models, migrations, API, validation, seed data, tests) and the frontend scaffold.
>    - Phase 2: workspace and form builder.
>    - Phase 3: the public respondent flow.
>    - Phase 4: results, placeholders, visual polish and final docs.
> 3. **Build QA into every phase.** After each phase, a separate QA sub-agent independently checks the work: runs lint, type checks, tests and builds, checks it against the requirement checklist, and reports bugs. Bugs are fixed before the phase is merged.
> 4. **Follow the GitHub practices doc.** One feature branch per phase, Conventional Commits authored as Aryan Soni, a pull request for each phase (use Chrome for GitHub web actions if needed), and a squash merge into `main` once QA passes.
> 5. When all phases are done, `main` should contain the complete, working app, ready for me to test locally.

---
