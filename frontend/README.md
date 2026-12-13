# Formflow frontend

The web app of Formflow, a Typeform clone. Creators manage forms in a workspace, build them in a three-pane builder that saves automatically, publish a link and read the results. Respondents open `/to/{slug}` and answer one animated question at a time. All data comes from the FastAPI backend in [`../backend`](../backend/README.md).

|                                                           | Version                               |
| --------------------------------------------------------- | ------------------------------------- |
| Node.js · npm                                             | 22 · 10                               |
| Next.js (App Router, `cacheComponents`) · React           | 16.5.1 · 19.3.1                       |
| TypeScript (strict, `noUncheckedIndexedAccess`)           | 5.9.3                                 |
| Tailwind CSS (v4, CSS-first config)                       | 4.3.3                                 |
| TanStack Query · Zustand · Zod                            | 5.108.7 · 5.1.0 · 4.6.7               |
| Radix UI (dialog, dropdown-menu, select, switch, tooltip) | 1.3.4 · 2.2.4 · 2.4.4 · 1.4.4 · 1.4.4 |
| dnd-kit (core · sortable) · Framer Motion                 | 6.3.1 · 10.0.0 · 15.0.2               |
| Sonner (toasts) · lucide-react (icons)                    | 2.0.8 · 1.91.0                        |
| openapi-typescript · Vitest · ESLint · Prettier           | 7.13.0 · 5.1.2 · 10.17.0 · 3.10.2     |

Exact versions are in `package-lock.json`.

## Quick start

```bash
npm ci
cp .env.example .env.local   # `make install` at the repo root does this for you
npm run dev                  # http://localhost:3000 (start the backend on :8000 first)
```

`/` redirects to `/workspace`. That redirect is configured in `next.config.ts`, not in a page. Open `/to/feedback` to fill in a seeded form.

| Variable              | Meaning                                                                            | Default (if unset)             | Example                                      |
| --------------------- | ---------------------------------------------------------------------------------- | ------------------------------ | -------------------------------------------- |
| `NEXT_PUBLIC_API_URL` | Backend base URL including `/api/v1`; read in `src/lib/api/client.ts`              | `http://localhost:8000/api/v1` | `https://formflow-api.up.railway.app/api/v1` |
| `NEXT_PUBLIC_APP_URL` | This app's URL; used as `metadataBase` for OG/Twitter tags in `src/app/layout.tsx` | `http://localhost:3000`        | `https://formflow.vercel.app`                |

`NEXT_PUBLIC_*` values are inlined at **build** time, so you have to rebuild after changing them. Share links are not built here: the backend returns `public_url`, built from its own `PUBLIC_BASE_URL`.

| Script                        | Does                                                                       |
| ----------------------------- | -------------------------------------------------------------------------- |
| `npm run dev`                 | Dev server (Turbopack). Use `npm run dev -- --port 3010` for another port. |
| `npm run build` / `npm start` | Production build / serve it                                                |
| `npm run lint`                | `eslint .` then `prettier --check .` (this README included)                |
| `npm run format`              | `prettier --write .`                                                       |
| `npm run typecheck`           | `tsc --noEmit`                                                             |
| `npm test`                    | `vitest run`                                                               |
| `npm run gen:api`             | Regenerate `src/types/api.generated.ts` from `../backend/openapi.json`     |

## Architecture

### Routes

Route groups `(creator)` and `(public)` sort the routes into folders without changing the URLs. Pages are thin **Server Components** that render a feature's **Client Component**. Under `cacheComponents`, anything that reads the URL (`useParams`) sits inside `<Suspense>`, so the static shell can be prerendered and the rest streams in.

| URL                        | File                                     | Server / Client                                                                                                                                   |
| -------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                        | `next.config.ts` `redirects()`           | 307 to `/workspace`                                                                                                                               |
| all                        | `app/layout.tsx` → `app/providers.tsx`   | Server root layout (Inter font, metadata) → Client providers: `QueryClient`, `TooltipProvider`, Sonner `Toaster`                                  |
| `/workspace`               | `(creator)/workspace/page.tsx`           | Server header + Client `WorkspaceView`                                                                                                            |
| `/forms/[formId]/*`        | `(creator)/forms/[formId]/layout.tsx`    | Server layout; Client `FormTopBar` (title, tabs, save status, publish) in `Suspense`                                                              |
| `…/create`                 | `create/page.tsx`                        | Client `Builder` (fallback `BuilderSkeleton`)                                                                                                     |
| `…/share` · `…/results`    | `share/page.tsx` · `results/page.tsx`    | Client `SharePanel` · `ResultsView`                                                                                                               |
| `…/workflow`               | `workflow/page.tsx`                      | Server page rendering the Client `LogicEditor`                                                                                                    |
| `/to/[slug]`               | `(public)/to/[slug]/page.tsx`            | **Server** fetches the form (`getPublicForm`) for `generateMetadata` and the page, then renders Client `FormFlow`; `notFound()` → `not-found.tsx` |
| anything else              | `app/not-found.tsx`                      | Server                                                                                                                                            |

### Data flow

```mermaid
flowchart LR
    O[backend/openapi.json] -- npm run gen:api --> G[types/api.generated.ts]
    G --> C["lib/api/client.ts<br/>typed api.get/post/…"]
    C --> Q["queryOptions + mutations<br/>lib/api/forms.ts, features/*/api.ts"]
    Q --> TQ[(TanStack Query cache)]
    TQ --> UI[Client components]
    Z[(Zustand useBuilderStore<br/>selectedId, saveStatus)] --> UI
    C --> SC["getPublicForm (React cache)<br/>Server Component /to/[slug]"]
    SC --> FF["FormFlow: useReducer(flowReducer)"]
```

- **Server data lives only in TanStack Query.** Query keys come from `lib/api/query-keys.ts`. Mutations update the cache optimistically and roll back on error.
- **Zustand is for builder UI state only:** `selectedId` (the selected question) and `saveStatus` (`saved` / `saving` / `failed`). Forms and questions are never copied into it.
- **The respondent flow** doesn't use TanStack Query. The server passes the form as a prop, and local state is a reducer.
- Defaults in `providers.tsx`: `staleTime` 30 s, and no retry on 4xx (`ApiError`), because retrying won't change the answer. `formQuery` uses `staleTime: Infinity`, since while editing the cache _is_ the live copy and a refetch would overwrite unsaved edits.

## Folder and file map

```
src/
├── app/                        routes only (see the table above); icon.svg, not-found.tsx, providers.tsx
├── features/                   one folder per screen; a feature never imports another feature
│   ├── workspace/              api.ts (create / duplicate / delete form), components/workspace-view.tsx,
│   │                           form-item.tsx (list row + grid card + ⋯ menu), rename-dialog.tsx
│   ├── builder/                api.ts (question and form mutations, autosave wiring, publish), store.ts (Zustand),
│   │                           save-queue.ts, autosave.ts, questions.ts (pure edit/reorder helpers),
│   │                           form-edit.ts (theme/settings merge), presets.ts (theme gallery), contrast.ts (WCAG)
│   │   └── components/         builder.tsx (3 panes), question-list.tsx (dnd), canvas.tsx, settings-panel.tsx,
│   │                           design-panel.tsx, thank-you.tsx (canvas + settings), inline-text.tsx,
│   │                           add-question-dialog.tsx, form-top-bar.tsx, form-tabs.tsx,
│   │                           publish-controls.tsx, share-dialog.tsx, share-panel.tsx, share-link.tsx
│   ├── respondent/             api.ts (getPublicForm, submitResponse), flow.ts (reducer), use-form-flow.ts,
│   │   └── components/         form-flow.tsx (animation, keyboard, wheel, swipe), question-step.tsx,
│   │                           screens.tsx (welcome / thank-you), flow-chrome.tsx (progress, arrows, badge)
│   └── results/                api.ts (summary / responses queries, delete), format.ts,
│       └── components/         results-view.tsx (tabs), summary-tab.tsx, responses-tab.tsx, response-drawer.tsx
├── question-types/             the registry (see below)
│   ├── types.ts                QuestionTypeDefinition, CreatorParts, InputProps, SettingsProps, …
│   ├── registry.ts             questionTypes + getQuestionType()  (respondent-safe parts)
│   ├── creator-registry.ts     getCreatorParts(): SettingsPanel, Editor, SummaryView
│   ├── <type>/                 short-text, long-text, email, number, multiple-choice, dropdown, yes-no, rating:
│   │                           index.ts, schema.ts, Input.tsx, optional Settings.tsx / Summary.tsx
│   └── shared/                 validation.ts (Zod helpers + messages), choice.ts, options.ts, options-editor.tsx,
│                               submit-row.tsx, use-hotkeys.ts, text-answer.tsx, summary-bars.tsx, settings.tsx, …
├── components/
│   ├── ui/                     Radix-based primitives: button, dialog, dropdown-menu, input, select, switch,
│   │                           textarea, tooltip
│   └── common/                 question-screen.tsx, ending-screen.tsx, confirm-dialog.tsx, empty-state.tsx, coming-soon.tsx,
│                               soon-badge.tsx, type-badge.tsx, logo.tsx, user-avatar.tsx
├── lib/
│   ├── api/                    client.ts, errors.ts (ApiError), query-keys.ts, forms.ts (formsQuery, formQuery,
│   │                           useRenameForm)
│   ├── notify.ts               showError(), copyLink()
│   ├── theme.ts                themeStyle(), fullTheme(), DEFAULT_THEME, FONTS (the four next/font theme fonts)
│   ├── utils.ts                cn() = clsx + tailwind-merge
│   └── constants.ts            APP_NAME
├── styles/globals.css          Tailwind entry + design tokens
└── types/                      api.generated.ts (never edit) + api.ts (friendly aliases)
```

## Key concepts explained

### The question-type registry and the `creator-registry.ts` split

Every screen asks the registry instead of switching on `question.type` ([ADR-0005](../docs/architecture/adr/0005-question-type-registry.md)). It is split in two:

| File                  | Exports                                                                                                                            | Imported by                               |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `registry.ts`         | `getQuestionType(type)` → `type`, `label`, `icon`, `color`, `defaultProperties`, `Input`, `schema(question)` (Zod), `formatAnswer` | Everything, **including the public form** |
| `creator-registry.ts` | `getCreatorParts(type)` → `SettingsPanel` (or `null`), optional `Editor` (choice options), `SummaryView`                           | Builder and results only                  |

**Why the split:** bundle size. The respondent page needs only inputs and validation. Settings panels, the options editor and summary views would be dead weight on the page that real respondents load. Both maps use `satisfies Record<QuestionType, …>`, so TypeScript fails the build if a type is missing.

Each `schema.ts` mirrors its backend handler, and `shared/validation.ts` holds the **same messages** as the backend ("Please fill this in.", "Please make a selection." …). The `answer()` helper treats empty values the way the server does: an error if the question is required, otherwise skipped.

### `QuestionScreen`: one layout for the preview and the real form

`components/common/question-screen.tsx` renders Typeform's layout ("1 →", title, description, answer). Both the builder's `Canvas` and the respondent's `QuestionStep` use it, so the two can't drift apart:

- `Canvas` passes `InlineText` (a `contentEditable` span) as the title and description, and either the type's `Editor` (choices edited in place) or its `Input` with `mode="preview"`.
- `QuestionStep` passes an `<h1>` and the `Input` with `mode="live"` once the slide has arrived (`"preview"` until then).

The breakpoint is a **container query** (`@xl:`), so the builder's 375 px "Mobile" preview lays out like a real phone.

### Builder autosave

Edits show at once and are saved about 0.6 s after typing stops ([ADR-0006](../docs/architecture/adr/0006-granular-endpoints-autosave.md)). Two small, framework-free modules (both unit-tested):

**`save-queue.ts` → `createSaveQueue({ delay, merge, onBusyChange })`**

- **Debounce per key** (question ID): edits within `delay` are merged (`mergeEdits`: later fields win, `properties` merge key by key) into one PATCH.
- **In order per key:** each save is chained on the previous one for that question (`running` map), so a slow save can't land after a newer one.
- `flush()` sends everything now and waits. `discard(key)` drops unsent edits. `busy` drives the "Saving…" status.

**`autosave.ts` → `createAutosave({ delay, onStatus })`**

```ts
edit(store, id, change) {
  if (!serverCopies.has(id)) serverCopies.set(id, current); // remember the last saved copy
  store.write(id, applyEdit(current, edit));                // optimistic: write into the query cache
  queue.queue(id, edit, send(store, id));                   // debounced PATCH
}
```

- **Server-copy rollback:** if a save fails, the question goes back to `serverCopies.get(id)` without a network call (keeping its current position), pending edits are discarded, a toast explains why, and the status stays `failed` until a later save succeeds.
- **Failure counter:** `failures` counts failed saves per question. A save that was queued _before_ a failure is skipped, because it was built on edits that were just rolled back.
- **Draft options:** new choices get a `draft-…` ID (`shared/options.ts`). `toUpdate` sends them with `id: null`, and `rememberOptionIds` maps them to the real IDs from the response.

`features/builder/api.ts` wires it to the cache (`useEditQuestion`) and to Zustand (`saveStatus`).

**Form-level edits** (theme and thank-you text) go through `createFormAutosave` (`form-autosave.ts`, tested), the same pattern keyed by form ID. `useEditForm(formId)` merges the edit into the cached form at once with `mergeJson` (`form-edit.ts`: objects merge key by key, anything else replaces). A `null` stays `null` in the cache, while the backend removes that key; the two read the same, because the API returns `null` for every unset key. Pending edits merge the same way, so one debounced `PATCH /forms/{id}` carries only the changed keys. The theme and settings as last saved are kept per form; a failed save restores them and shows a toast, and a failure counter skips saves that were queued behind the failed one. The top bar's status combines both queues (`saving` if either is saving, else `failed` if either failed). `useFlushOnLeave` flushes when the builder unmounts. On `beforeunload` it sets `leaving = true`, flushes (the PATCHes go out with **`keepalive: true`**, so they survive the tab closing) and calls `preventDefault()` to show the browser's "leave site?" prompt. Publishing also flushes both queues first (`flushAll`).

### Drag-and-drop reorder

`question-list.tsx` uses dnd-kit: `DndContext` + `SortableContext` (`verticalListSortingStrategy`), with a `PointerSensor` that needs 4 px of movement, so a plain click still selects, and a `KeyboardSensor` (focus an item, press Space, use the arrows). `onDragEnd` calls `useReorderQuestions`, which:

1. computes the new order with `moveQuestion` (`arrayMove` + renumber) and writes it to the cache at once;
2. sends `PUT /forms/{id}/questions/order` with **every** ID, so the server can check the whole order;
3. on error, restores the previous order with `orderBy(before)` and shows a toast.

### Respondent flow

`(public)/to/[slug]/page.tsx` fetches the published form on the server (React `cache()` means `generateMetadata` and the page share one request) and renders `<FormFlow form={form} />`.

**State machine** (`features/respondent/flow.ts`, a pure reducer, tested in `flow.test.ts`):

```mermaid
stateDiagram-v2
    [*] --> Welcome: settings.welcome_screen.title
    [*] --> Answering: no welcome screen
    Welcome --> Answering: next
    Answering --> Answering: answer / next (valid) / back
    Answering --> Submitting: next on the last question (valid)
    Submitting --> Done: submitted (201)
    Submitting --> Answering: failed (422 → jump to the first bad question, or stay on network error)
    Done --> [*]
```

`FlowState` holds `index` (−1 = welcome), `direction` (slide up or down), `answers`, `errors`, `status`, `autoAdvance` and `moving`. Actions: `answer`, `next`, `back`, `arrived`, `submitted`, `failed`.

- **Arrival guard:** changing question sets `moving: true`, and the reducer ignores `answer`, `next` and `back` until `arrived`. `Slide` dispatches `arrived` when the enter animation completes, with a 700 ms fallback timer because animation frames pause in background tabs. Until then the input renders in `preview` mode. A fast double Enter can't skip a question.
- **Auto-advance:** single choice, yes/no, rating and dropdown call `onChange(value, { submit: true })`. The reducer sets `autoAdvance` (never on the last question), and `use-form-flow.ts` dispatches `next` after 300 ms (`AUTO_ADVANCE_MS`). Any other action cancels it.
- **Keyboard:** a window `keydown` handler in `form-flow.tsx` maps Enter to next (Shift+Enter is a line break in long text) and ↑/↓ to back and forward, but inside a text field only once the caret is at the start or end (`caretAtEdge`). ↓ never submits. Each `Input` adds its own shortcuts through `shared/use-hotkeys.ts`: A–Z choices, Y/N, 1–9 and 0 (= 10) for ratings.
- **Wheel and swipe:** a non-passive `wheel` listener groups events less than 200 ms apart into one gesture and steps once past 50 px. A vertical swipe of 60 px or more is one step. `canScroll` gives the gesture to anything that can still scroll (a long answer, an open dropdown).
- **Validation:** `next` runs the registry's Zod `schema` for the current question and shows the first message in place of the OK button. The progress bar counts only valid answers (`countAnswered`).
- **422 mapping:** `useFormFlow` posts `toAnswers(state)` plus `started_at`. On a 422, `failed` copies each `details[].message` to its `question_id` and jumps back to the first invalid question. Any other error shows a toast and keeps the answers.
- **Theme:** `FormFlow` puts `themeStyle(form.theme)` on its `<main>`, so the welcome, question and thank-you screens all inherit the colours and font (see [Custom themes](#custom-themes-and-the-design-panel)). The thank-you screen is the shared `EndingScreen` with `settings.thank_you_screen`, falling back to `ENDING_DEFAULTS` for empty fields.

### Logic jumps

- **Evaluator:** `lib/logic.ts` (shared by the builder and the respondent bundle) has `CONDITIONS` (ops per type), `ruleMatches`, `nextIndex` (first matching rule's target, the next question, or `null` for End) and `computePath`. It mirrors the backend's `services/logic_service.py`, and `lib/logic.test.ts` uses the same cases as `tests/unit/test_logic_path.py`. Rules come with the form, so navigation needs no request.
- **Workflow editor:** `features/builder/components/logic-editor.tsx`. One card per question; each rule is a sentence plus selects for condition, value (options, Yes/No, 1..steps, or a number) and a forward-only target or End. It warns about rules after an Always rule. The rule set autosaves whole with a debounced `PUT /forms/{id}/logic`, on its own queue with its own failed state, and rolls back on error. After a reorder, delete or removed choice that a rule used, the builder reloads the rules and toasts what was removed.
- **Respondent navigation:** `flow.ts` keeps `history`, the questions visited. Next asks `nextIndex` (End submits), Back pops `history`, and changing an earlier answer re-routes from there. Only answers on the path are submitted.
- **Progress:** answered ÷ (visited + the rest of the path the current answers lead to), so the bar and "x of n" shrink or grow as answers change the route.

### Custom themes and the Design panel

- **Theme → CSS variables** (`lib/theme.ts`, tested): `themeStyle(theme)` maps the five colour keys to `--form-bg`, `--form-question`, `--form-answer`, `--form-button`, `--form-button-text` and the font to `font-family`, skipping unset (`null`) keys so the `:root` defaults in `globals.css` apply. `fullTheme()` fills in `DEFAULT_THEME`; a test checks those defaults match `globals.css`. The respondent `<main>`, the builder canvas and each preset card all use it, so they can't differ.
- **Fonts:** Montserrat, Lora, Nunito and JetBrains Mono are `next/font/google` instances with `preload: false`. With preloading off, `subsets` doesn't trim the CSS: the `@font-face` rules for every subset ship with the page (about 2.4 KB of gzipped CSS for the four fonts). The browser downloads a font file only when text actually uses it and its `unicode-range` matches, so a form downloads just its own font (usually one Latin file). Inter is the app font (`--font-inter`), so `"inter"` sets nothing.
- **Design panel** (`design-panel.tsx`, `next/dynamic`, loaded on first open): the top bar's **Design** button (Create tab only) sets `designOpen` in the store, and the panel replaces the right column. It has the 8 `PRESETS` as mini previews (`aria-pressed` on the one matching the current theme), a native `<input type="color">` plus a labelled hex field per colour (a valid hex applies as you type), a Radix font select (each item in its own font), and **Reset to default**, which sends every key as `null`.
- **Contrast** (`contrast.ts`, tested): `contrastRatio(a, b)` is the WCAG 2 formula; `lowContrast(theme)` returns the pairs below AA (4.5:1): questions and answers on the background, button text on the button. The panel lists them in an `aria-live` warning. A test checks that every preset passes.
- **`EndingScreen`** (`components/common/ending-screen.tsx`): the thank-you layout (tick, title, description, button) shared by the respondent flow and the builder canvas, like `QuestionScreen`. Clicking **Endings › Thank you screen** selects it (`selectedId = THANK_YOU`): `ThankYouCanvas` passes `InlineText` fields with the defaults as placeholders, and `ThankYouSettings` edits the button link (http(s) only, checked before saving).

### Results

- `results-view.tsx`: Summary and Responses tabs (WAI-ARIA tabs, ←/→), the response count from `summaryQuery`, and an empty state that links to Share.
- **Summary** (`summary-tab.tsx`): metric cards (responses, average time via `formatDuration`), then one card per question ("X out of Y people answered") whose body is `getCreatorParts(type).SummaryView`: `ChoiceSummaryView`, `YesNoSummaryView`, `RatingSummaryView`, `NumberSummaryView` or `TextSummaryView` (latest 5, "See all N responses").
- **Table** (`responses-tab.tsx`): `responsesQuery(formId, page)` with `PAGE_SIZE = 20` and `keepPreviousData`, so the old page stays visible while the next loads. It has a sticky header and first column, and cells come from `format.ts` `formatAnswer`, which uses the registry and the option labels saved with the answer, marking deleted ones. **Download CSV** is a plain link to `api.url(".../responses/export.csv")`.
- **Drawer** (`response-drawer.tsx`): a Radix `Dialog` styled as a side panel; ↑/↓ or k/j step through the page; focus returns to the row on close. Delete goes through `ConfirmDialog` and `useDeleteResponse`, which removes the row from every cached page and decrements the summary count optimistically, rolls back on error, and refetches responses, summary and the forms list afterwards.

### Generated API types

`npm run gen:api` runs `openapi-typescript ../backend/openapi.json --default-non-nullable false` into `src/types/api.generated.ts` (never edit it by hand) and formats it. `src/types/api.ts` gives the schemas short names (`FormDetail`, `QuestionOut`, …). `lib/api/client.ts` derives each call's types from `paths`:

```ts
const form = await api.get("/forms/{form_id}", { path: { form_id } }); // typed as FormDetail
await api.post("/forms/{form_id}/questions", { path: { form_id }, body: { type: "rating" } });
```

A wrong path, a missing path parameter or a bad body is a compile error. Failures become `ApiError(status, code, message, details)` from the backend's envelope. A network failure becomes `status 0`, `network_error`. CI regenerates the file and fails if it differs.

### Design tokens and CSS variables

`src/styles/globals.css` is the whole Tailwind v4 config:

- `@theme` holds the creator tokens: `canvas`, `panel`, `line`, `ink`, `ink-muted`, `ink-subtle`, `primary`, `danger`, `error`, and the animations `blink`, `shake`, `slide-in`. They become classes like `bg-panel` and `text-ink-muted`.
- `:root` holds the respondent theme variables `--form-bg`, `--form-question`, `--form-answer`, `--form-button` and `--form-button-text`.
- `@theme inline` maps them to `bg-form-bg`, `text-question`, `text-answer`, `bg-button`, `text-button-text`. `inline` keeps the `var()` reference, so overriding a variable at runtime restyles the form without a rebuild.
- A form's theme overrides the `--form-*` variables inline (`themeStyle`, see above). The `pop` animation is the thank-you tick.
- The font is Inter from `next/font` (`--font-inter`). Type colours (`color` in each registry entry) are inline styles on `TypeBadge`.

### Accessibility

- Choices are `role="listbox"` / `role="option"` with `aria-selected`. The dropdown is a `combobox` with `aria-activedescendant`. Errors are `role="alert"` and linked with `aria-describedby`.
- Focus: each slide focuses its field, or itself, once it is live. Slides leaving the screen are `inert`. The drawer opens on Close (not on Delete) and returns focus to its row.
- `role="progressbar"` with `aria-valuenow`. "X of Y answered" and the save status are `aria-live="polite"`.
- Everything works from the keyboard: dnd-kit's keyboard sensor, tabs with arrow keys, table rows reachable through a button in the first cell, `aria-current` on the selected question and the active tab.
- Reduced motion: `MotionConfig reducedMotion="user"`, plus a `prefers-reduced-motion` rule that shortens CSS animations.
- Icon-only buttons have `aria-label`, decorative icons `aria-hidden`, and the page has `<html lang="en">`.

## How to add a new question type

Do the backend half first (see [backend/README.md](../backend/README.md#the-question-type-registry)), then run `make gen-api`. The `QuestionType` union now includes the new value, and `registry.ts` and `creator-registry.ts` stop compiling until you finish the steps below.

1. **Folder** `src/question-types/opinion-scale/`:
   - `schema.ts`: an `OpinionScaleProperties` interface and `schema(question)`, built with `answer(required, zodSchema, message)` and the shared `messages`, matching the backend's rules and wording.
   - `Input.tsx`: a component taking `InputProps<TValue, OpinionScaleProperties>`. Respect `mode` (`preview` is read-only), show `SubmitRow` with `error`, add shortcuts with `useHotkeys(mode === "live", …)`, and call `onChange(value, { submit: true })` if a pick should auto-advance.
   - `index.ts`: export a `QuestionTypeDefinition` with `type`, `label`, `icon`, `color`, `defaultProperties`, `Input`, `schema` and `formatAnswer`.
   - Optional `Settings.tsx` (`SettingsProps`; call `onChange` with only the changed keys; reuse `shared/settings.tsx`) and `Summary.tsx` (`SummaryProps<YourSummary>`), or reuse a shared summary view.
2. **Register** it in `questionTypes` (`registry.ts`) and `creatorParts` (`creator-registry.ts`).
3. **Offer it** in the builder by adding it to a group in `GROUPS` in `features/builder/components/add-question-dialog.tsx`.
4. If the backend added a new summary schema, alias it in `src/types/api.ts`.
5. **Test** valid and invalid answers in `src/question-types/schema.test.ts`, then run `npm run typecheck && npm test`.

## Performance notes

- **Registry split:** the public page imports `registry.ts` only. Builder and results code never reaches respondents. QA measured the respondent page at about 313 KB of gzipped JS.
- **Code-split dialogs:** `AddQuestionDialog`, `ShareDialog` and the Design panel use `next/dynamic` and only load when opened.
- **Theme cost:** themes added about 0.7 KB of gzipped JS to the respondent page (312.2 → 312.9 KB). Theme fonts are not preloaded, so a page downloads only the font its form uses.
- **`LazyMotion features={domAnimation} strict`** with the small `m` components instead of `motion` loads only the animation features the flow uses. `strict` throws if a full `motion` component sneaks in.
- **No chart library:** summary bars are `div`s with a percentage width (`shared/summary-bars.tsx`).
- **`prefetch={false}`** on the respondent page's links back into the app ("Powered by", "Make your own form") keeps respondents from prefetching creator routes they will probably never open.
- **`notifyManager.setScheduler(queueMicrotask)`** in `providers.tsx`: TanStack Query normally sends cache updates to components on a timer. With a microtask, a cache edit re-renders before the next keystroke is handled. Example: Enter in the options editor adds a choice and focuses it before more typing arrives, so no letters land in the old field.
- Other details: a hover on a workspace row prefetches that form's `formQuery`. Paging keeps the previous page on screen (`keepPreviousData`). React `cache()` makes one backend call per public page render.

## Testing

Vitest (`vitest.config.mts`) runs `src/**/*.test.ts` in Node with the `@/` alias. `src/test-setup.ts` stubs `next/font/google`, which only works inside the Next.js compiler. The tests cover pure logic, which is where the tricky behaviour lives; there are no DOM or component tests.

```bash
npm test                          # 13 files, 98 tests, well under two seconds
npx vitest run src/features/builder
```

| File                                         | Covers                                                                                                                         |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `features/builder/save-queue.test.ts`        | Debounce and merge per key, independent keys, ordered saves, `flush`, failure + `discard`                                      |
| `features/builder/autosave.test.ts`          | Optimistic edit, merged save, rollback to the server copy, skipped chained saves, recovery                                     |
| `features/builder/questions.test.ts`         | `mergeEdits`, `moveQuestion`, `orderBy`, `insertAt`, draft option IDs, blank labels                                            |
| `features/respondent/flow.test.ts`           | Welcome start, next/back, arrival guard, valid-only count, required/optional, auto-advance, submit, 422 mapping, network error |
| `question-types/schema.test.ts`              | Empty handling, text length, email, number range, rating, yes/no, choices                                                      |
| `question-types/rating/distribution.test.ts` | `percentOf` rounding, `ratingBars` order                                                                                       |
| `features/results/format.test.ts`            | `formatDuration`, `formatAnswer` with deleted options                                                                          |
| `lib/api/errors.test.ts`                     | `ApiError.fromResponse` with and without an envelope                                                                           |
| `lib/theme.test.ts`                          | Theme → `--form-*` variables and font, defaults match `globals.css`                                                            |
| `features/builder/form-edit.test.ts`         | `mergeJson`: nested merge, queued edits, `null` clears, inputs unchanged                                                       |
| `features/builder/form-autosave.test.ts`     | Merged form PATCH, rollback, a save chained behind a failure is skipped, recovery                                              |
| `features/builder/contrast.test.ts`          | WCAG contrast ratio, low-contrast pairs, every preset passes AA                                                                |

## Conventions

- **File names** are kebab-case (`form-top-bar.tsx`, `use-form-flow.ts`). The one exception is the per-type component files `Input.tsx`, `Settings.tsx` and `Summary.tsx` in `question-types/<type>/`.
- **TypeScript strict** with `noUncheckedIndexedAccess` (array access may be `undefined`). Import through the `@/` alias, and keep `any` to the two commented registry lookups.
- **Feature boundaries:** `features/<x>` imports from `lib/`, `components/`, `question-types/` and `types/`, never from another feature. Shared code moves down into those folders (e.g. `lib/api/forms.ts` serves both the workspace and the builder).
- **Routes stay thin:** `app/` composes features and holds metadata, nothing more.
- **Prettier** (`prettier.config.mjs`): `printWidth` 100 and `prettier-plugin-tailwindcss`, which sorts class names. **ESLint**: `eslint-config-next` core-web-vitals + TypeScript. `npm run lint` checks both. CI (`.github/workflows/ci-frontend.yml`) runs lint, the API-types diff, typecheck, tests and build.

## Interview cheat-sheet

**Why TanStack Query and Zustand, not Redux?** Most state here is server state: caching, refetching and optimistic updates are what TanStack Query does. The only client-only state is the selected question and the save status, which is two fields in a tiny Zustand store.

**How does autosave work, and what happens offline?** Edits go into the query cache at once and into a per-question debounced queue. After 600 ms the merged edit is sent as one PATCH, with saves for the same question in order. If a save fails, the question rolls back to its last saved copy, a toast explains why, and the top bar says "Not saved".

**Why split the registry into two files?** So the public form doesn't download builder settings, the options editor and summary charts. Respondents get only inputs and validation.

**How do you stop the builder preview drifting from the real form?** Both render `QuestionScreen` and the same registry `Input`. The builder passes `mode="preview"` and editable text.

**Why a reducer for the respondent flow?** It is a real state machine (welcome → questions → submitting → done) with guards. A pure `flowReducer` is easy to read and unit-test without rendering.

**What stops a double Enter from skipping a question?** The arrival guard: while the next slide animates in (`moving`), the reducer ignores input. A 700 ms fallback covers tabs where animations pause.

**How do client and server validation stay in sync?** Each type's Zod schema mirrors the backend handler, and the messages are the same strings. The server is still the authority: a 422 is mapped back to the question by `question_id`.

**How are API types kept correct?** They are generated from the backend's OpenAPI with `npm run gen:api`, and `client.ts` infers paths, parameters, bodies and responses from them. CI fails if the generated file is out of date.

**Server or Client Components?** Pages and layouts are Server Components. The public page fetches the form on the server for fast first paint and OG tags. The interactive parts (builder, results, flow) are Client Components inside `Suspense`.

**How do you avoid layout shift and keep it accessible?** Skeletons match the final layout, the question sits at a fixed top so errors don't move it, it uses ARIA listbox/combobox/tabs patterns, focus is managed between slides, and reduced motion is respected.

**How do themes avoid a colour flash?** Mostly. The public page renders the form on the server, and `themeStyle` puts the `--form-*` variables and the font inline on `<main>` in that HTML, so nothing waits for client JavaScript or a `useEffect`. One gap remains: with partial prerendering the static shell streams first, and its `Suspense` fallback uses the default (white) background until the form arrives, so a dark theme can flash white briefly. Fixing that would need the theme before the form is fetched.

**How does the builder preview stay exactly like the themed form?** The canvas applies the same `themeStyle` to its container and renders the same `QuestionScreen` / `EndingScreen` components, and the Design panel's edits update the cached form at once, so the preview changes as you drag a colour picker while the save is debounced.

**How do the client and server agree on the path?** `lib/logic.ts` is a line-for-line port of the backend's `compute_path`, and both test suites run the same hand-copied cases. The server still has the final say: it recomputes the path on submit, and a 422 the client can't place on its path shows "This form has changed".

**Why does Back use a history instead of index − 1?** After a jump, the previous question by position may be one the respondent never saw. The history stack retraces exactly the questions they visited.

**Why `queueMicrotask` for TanStack's notify scheduler?** The default timer lets a keystroke land before the re-render. Microtasks re-render first, so focus moves to a new choice before more typing arrives.
