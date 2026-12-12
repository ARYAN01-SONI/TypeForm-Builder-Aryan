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

## Prompt 3 — Minimal code, performance, separation, README

**Original:**
> I want you to Write minimal code (Dont extend the code with unnecessry lines) and Make sure that everything is processed fast.
> And make sure the segrigation of the backend and frontend is also don Nicely.
> and Make sure you write the readme file. which explains the folder structure and also How to use it along with all the versions as well.

**Refined:**
> Apply these standards to every phase, starting with the Phase 1 work already in progress:
>
> 1. **Minimal code.** Write only what a feature needs: no speculative abstractions, boilerplate, dead code or redundant comments. Prefer small, readable functions and reuse over duplication.
> 2. **Performance.** Keep the app fast: efficient SQL (no N+1 queries, use the indexes), small API payloads, lean frontend bundles (server components where possible, no unnecessary dependencies), and quick startup and test runs.
> 3. **Clean frontend/backend separation.** `frontend/` and `backend/` are fully independent apps. They share nothing except the HTTP API contract (OpenAPI → generated types), each has its own config, dependencies, tests and Dockerfile/deploy target, and neither imports from the other.
> 4. **A complete README** at the repo root that covers:
>    - what the app does;
>    - the folder structure, with a short explanation of each part;
>    - prerequisites and setup;
>    - how to run, test and seed it, and how to use the app (creating, publishing and filling forms, viewing results);
>    - **a versions table** with the exact versions of the runtimes, frameworks and key libraries used.
>
>    Keep the README updated in every later phase.

---

## Prompt 4 — Parallelise with more sub-agents

**Original:**
> use subagents to delecate the tasks and fast completion.

**Refined:**
> Speed up delivery by running the remaining phases in parallel instead of one after another. While Phase 2 is in QA, start Phase 3 (respondent flow) and Phase 4 (results) at the same time. Give each phase its own developer sub-agent, its own git branch and worktree, and its own dev-server ports, so they don't conflict. Keep the QA gate for every phase, then rebase and merge each branch into `main` in order (2 → 3 → 4), followed by a final full-regression QA pass on `main`.

---

## Prompt 5 — Update README and memory; clarify UI requirements

**Original:**
> I want you update the readme and memory till here.
> and One question: Was it mentioned that we have to use these UI elemets only the once those are being used right now? and The UI must be Identical?

**Refined:**
> 1. Update the root README so it reflects the project's current state: all four phases merged, how it was built and QA'd, what is complete, known limitations, and the remaining steps before submission (deployment, making the repo public, the release tag).
> 2. Update Claude's project memory with the same status.
> 3. Answer from the assignment brief:
>    - (a) Does the assignment require specific UI elements or component libraries, i.e. the ones currently used, or were those our own choices?
>    - (b) Does it require the UI to be identical to Typeform's?

---

## Prompt 6 — Testing, completeness and "Coming soon" sections

**Original:**
> Okay,
> So tell me have you tested the app ?
> and Is whatever was mentioned there done?
> and what those coming soon pages means?

**Refined:**
> Give me an honest status report:
> 1. How was the app tested, by whom (agents or you), and what has not been tested?
> 2. Has everything in the assignment brief been completed? Go through each deliverable, must-have feature and bonus item, and say clearly what is done and what is not.
> 3. What are the "Coming soon" sections in the app, why are they there, and is that acceptable under the assignment?

---

## Prompt 7 — Build themes and logic jumps, per-app READMEs, video scripts

**Original:**
> Yess make both of Them and update it in the documentation. add the Md files in the frontend and backend folder saparately so that everything can be easliy understood. (use subagents that can finish the task fast).
>
> 2. I want you to give me 2 Scripts of video that I can get from the eleven labs v4 with emotions about this product.
> video 1: Saas type video that explains the working and the features of the Software from the User's front and how to use it.
> Video 2: That explains the UI/UX and how keeping Clean and light weight Components has been used and the thought process behind going with thi UI.
>
> give me both of the scripts.

**Refined:**
> 1. **Build the two bonus features** that are currently "Coming soon" placeholders, using parallel sub-agents (one developer per feature, each on its own branch, worktree and ports), followed by independent QA and merge:
>    - **Custom themes:** a Design panel in the builder with preset themes plus custom colours and font, applied live to the preview and the public form.
>    - **Basic logic jumps:** per-question "if answer … then jump to …" rules, edited in the Workflow tab, followed by the respondent flow, and respected by server-side validation.
> 2. **Update the documentation** for both features: root README, architecture docs, new ADRs.
> 3. **Add `frontend/README.md` and `backend/README.md`:** standalone guides that explain each app's structure, key concepts, commands, configuration and conventions, so either app can be understood on its own.
> 4. **Write two ElevenLabs voice-over scripts with emotion tags:**
>    - Video 1: a SaaS-style product walkthrough from the user's point of view: what Formflow does, its features and how to use it.
>    - Video 2: a UI/UX deep dive on the design decisions: clean, lightweight components and the reasoning behind the interface.

---
