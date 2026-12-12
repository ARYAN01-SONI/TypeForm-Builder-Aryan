# 05 · Frontend architecture

Next.js App Router, TypeScript strict, in `frontend/`.

## Routes

The URLs follow Typeform's own structure, which makes the app feel familiar.

| URL | Screen | Rendering |
|-----|--------|-----------|
| `/` | Redirect → `/workspace` | Server redirect |
| `/workspace` | Forms list: create, rename, duplicate, delete, status, response count | Client (TanStack Query) |
| `/forms/[formId]/create` | **Builder** | Client |
| `/forms/[formId]/workflow` | **Logic editor** (logic jumps) | Client |
| `/forms/[formId]/connect` | Integrations placeholder | Static |
| `/forms/[formId]/share` | Public link, copy button, publish state | Client |
| `/forms/[formId]/results` | Summary tab + Responses tab | Client |
| `/to/[slug]` | **Public respondent flow** | Server fetches the form (fast first paint, OG metadata); then client-side interaction |

Route groups keep layouts apart:
- `(creator)/` gets the app chrome: top bar and the form tabs Create · Workflow · Connect · Share · Results.
- `(public)/` is bare and full-screen, with no creator chrome.

## Code organisation: feature folders

```
src/
├── app/                    # routes only — thin, compose features
├── features/
│   ├── workspace/          # forms list, form card, create/rename/duplicate dialogs
│   ├── builder/            # sidebar question list, canvas, settings panel, store
│   ├── respondent/         # flow engine, question screen, progress, thank-you
│   └── results/            # summary charts, responses table, response drawer
├── question-types/         # ⭐ registry: one folder per type
├── components/ui/          # design-system primitives (button, dialog, switch…)
├── lib/                    # api client, query keys, utils
└── types/                  # api.generated.ts (from OpenAPI)
```

**Why feature folders?** Everything for one screen lives together. Each feature has its own `components/`, `hooks/` and `api.ts`, and features never import each other's internals. That is the separation of concerns the assignment grades.

## The question-type registry ⭐

The core modularity decision. Each of the 8 types is one folder that exports one definition:

```ts
// question-types/types.ts
export interface QuestionTypeDefinition<TValue, TProps> {
  type: QuestionType;                 // 'rating'
  label: string;                      // 'Rating'
  icon: LucideIcon;
  color: string;                      // Typeform colour-codes each type
  defaultProperties: TProps;
  Input: FC<InputProps<TValue, TProps>>;      // respondent + live preview
  schema: (q: Question<TProps>) => ZodType<TValue>; // client validation
  formatAnswer: (v: TValue, q: AnswerContext<TProps>) => string; // table cell
}

// creator-registry.ts: kept out of the respondent bundle
export interface CreatorParts<TProps, TSummary> {
  SettingsPanel: FC<SettingsProps<TProps>> | null; // builder right panel
  Editor?: FC<EditorProps<TProps>>;                // choice options on the canvas
  SummaryView: FC<SummaryProps<TSummary>>;         // results tab
}
```

```
question-types/
├── registry.ts             # { short_text: shortText, rating: rating, ... } (Input, schema…)
├── creator-registry.ts     # builder/results-only parts (SettingsPanel, Editor, SummaryView), kept out of /to/[slug]
├── short-text/  long-text/  email/  number/
├── multiple-choice/  dropdown/  yes-no/  rating/
```

Builder, respondent flow and results all look up the type in `registry[question.type]` instead of using `switch` statements. Adding a type means adding one folder and one registry line.

## Builder

Three-column layout, like Typeform:

```
┌───────────────┬──────────────────────────────┬──────────────┐
│ Question list │  Canvas (live preview)        │  Settings    │
│ (dnd-kit)     │  = the registry's <Input>     │  Required ⏻  │
│ + Add question│    rendered in "preview" mode │  Type props  │
└───────────────┴──────────────────────────────┴──────────────┘
```

- **Live preview = the real component.** The canvas renders the selected question in the respondent's `QuestionScreen` layout with the registry's `Input` in `preview` mode, the same components the respondent flow uses, on the respondent theme. So the preview can't drift from the real thing. Titles and descriptions are edited inline on the canvas (`contentEditable` text). Choice types render the registry's `Editor` instead, which looks like the answer list but edits the options in place. A desktop/mobile toggle switches the frame to a phone's width (375 px).
- **State:** the form lives in the TanStack Query cache; a small Zustand store holds UI state (selected question, saving status). Edits update the cache instantly. A save queue then sends one debounced (≈600 ms) PATCH per question with only the changed fields, in order per question. On error it restores that question from the server copy it kept before the first unsaved edit (no request needed), shows a toast, and the top bar says *Not saved*. Pending saves are flushed before leaving the builder or publishing.
- **Reorder:** dnd-kit `SortableContext` on the sidebar. On drop, the store reorders optimistically and sends one `PUT .../questions/order`.
- **Design panel:** the top bar's **Design** button swaps the right column for the theme panel (`design-panel.tsx`, loaded on demand). It shows 8 preset themes (`presets.ts`) as mini previews drawn with the same `--form-*` variables, then a native colour picker plus a hex field per colour, a font select and **Reset to default** (every key `null`). A warning lists text colours below WCAG AA (4.5:1) on their background (`contrast.ts`). Edits go through `useEditForm`: applied to the cached form at once, then one debounced `PATCH` of `theme`/`settings`, merged like the backend (`form-edit.ts`), with a rollback to the last saved copy on failure. The top bar's *Saving…/Saved* covers both question and form saves. The canvas wears `themeStyle(form.theme)`, so it looks exactly like the respondent page.
- **Thank-you screen:** the **Endings** item selects it. The canvas renders the shared `EndingScreen` (`components/common/`, also used by the respondent flow) with the title, description and button text editable in place; the right panel holds the button link. Empty fields show the defaults as placeholders.
- **Add question:** a modal type picker grouped like Typeform's (Text · Choice · Rating · Contact info), plus "Coming soon" tiles for payment and file upload.
- **Logic in the builder:** the settings panel shows how many rules start at the selected question, with an *Edit logic* link to the Workflow tab; questions with rules get a branch icon in the list. A reorder, delete or option removal can delete rules on the server, so afterwards the builder reloads them (only when the form has any) and a toast says how many went.
- **Publish:** a button in the top bar; on success, a toast and a share dialog with a copy-link button.

## Workflow tab: the logic editor

`features/builder/components/logic-editor.tsx`. One card per question; each rule is a readable sentence (*If **Q3 Rating** is less than or equal to **2** → jump to **Q9 …***) above three selects: the condition (only the ops the type allows, from `CONDITIONS` in `lib/logic.ts`), the value (the question's options, Yes/No, 1..steps, or a number field) and the target (later questions plus *End*). The card ends with *All other cases → go to* the next question. Edits update `form.logic` in the query cache at once and are saved whole with a debounced `PUT /forms/{id}/logic`, using the same save queue and *Saving…/Saved* status as question edits; a failed save restores the last saved rules and shows a toast.

## Respondent flow

A small state machine: the pure reducer in `features/respondent/flow.ts`, driven by `use-form-flow.ts` (auto-advance timer, submit). Logic jumps decide the next question with `nextIndex` from `lib/logic.ts`, the same evaluator as the server's ([ADR-0009](adr/0009-forward-only-logic-jumps.md)); it runs locally, with no request:

```
welcome? → question[0] → … → question[n-1] → submitting → thank-you
                ↑ back (↑ / wheel up / swipe down)  ↓ next (Enter / OK button / ↓ / wheel down / swipe up)
```

| Concern | Implementation |
|---------|----------------|
| Transitions | Framer Motion `AnimatePresence` with a direction-aware vertical slide + fade; ~400 ms ease-out, like Typeform |
| Keyboard | Enter = OK/next; Shift+Enter = newline in long text; ↑/↓ = previous/next; A/B/C… pick choice options; Y/N for yes/no; 1–9/0 for rating |
| Logic | **Next** goes to the first matching rule's target, or submits on End. **Back** pops a history of the questions visited, so it retraces a jump. Changing an earlier answer re-routes from there; answers left off the path stay in memory but aren't sent. The button reads *Submit* when the next step is End. |
| Progress | Bar at the top plus "x of n": answered / (visited + the rest of the current path) |
| Validation | Zod schema from the registry runs on "next". The inline error ("Please fill this in") shakes slightly and blocks advancing. |
| Submit | On the final OK. A server `422` sends the user back to the first invalid question with the server's message. |
| Mobile | Full-height layout using `dvh` units; tap targets ≥ 44 px |
| Accessibility | Focus moves to each new question's input; `aria-live` announces errors; respects `prefers-reduced-motion` |
| Theme | `themeStyle(form.theme)` (`lib/theme.ts`) turns the colours into the `--form-*` CSS variables and the font into `font-family` on the flow's root, in the server-rendered HTML (only the streaming `Suspense` fallback briefly shows the default background). The four theme fonts are `next/font` instances with `preload: false`, so a page downloads just the font its form uses (Inter is the app font). The welcome, question and thank-you screens all inherit them; the not-found page has no form and keeps the defaults. |

## Results
- **Summary tab:** one card per question, each rendered by the type's `SummaryView` (from `creator-registry.ts`): bar list for choices, average plus distribution for rating, yes/no split, latest answers for text.
- **Responses tab:** a table with a column per question and a row per response (formatted by `formatAnswer`). Clicking a row opens a side drawer with the full response.
- **Data:** one `/summary` request (cards and the header count) and one paginated `/responses` request (table and drawer; no per-response fetch). Deleting a response updates both caches optimistically, then refetches them and the workspace list.

## Design system
- Tailwind theme tokens copy Typeform's visual language: generous whitespace, large type, rounded inputs, the pill-shaped "OK ✓" button, and colour-coded question-type icons.
- Per-form theme values (colours, font) are applied as CSS variables on the respondent root (and the builder canvas), so a theme change is a runtime swap.
- Toasts: Sonner, bottom-centre. Modals: Radix Dialog.

## Data fetching
- `lib/api/client.ts`: a typed `fetch` wrapper that reads `NEXT_PUBLIC_API_URL`, parses the error envelope and throws an `ApiError`.
- `lib/api/query-keys.ts`: a single source of query keys (`['forms']`, `['form', id]`, `['responses', id, page]`).
- `types/api.generated.ts`: generated by `npm run gen:api` from the backend's `openapi.json`. Never edited by hand.
