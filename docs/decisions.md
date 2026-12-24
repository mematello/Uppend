# Uppend — Decisions Log

## [2026-10-28] Settings redesign (Session 32) — split-rail layout, in-page navigation, and per-panel saves
- Context: Redesigning the Settings view (`app/(protected)/settings/`) to align with the warm paper/ink ledger visual language and improve information architecture across Account, Reminders, AI & Keys, Resumes, Data Export, and Danger Zone.
- Decision:
  - **Split-Rail Layout with Server Shell**: Implemented a responsive two-column layout (`lg:grid-cols-[200px_1fr] gap-6`) within a `max-w-6xl` container in `page.tsx`. The left column hosts a sticky anchor rail (`<nav aria-label="Settings sections" className="hidden lg:block lg:sticky lg:top-6">`) containing six `<a>` links with in-page hash links (`#account`, `#reminders`, `#ai`, `#resumes`, `#data`, `#danger`) pointing to the section IDs rendered by `SettingsClient.tsx`.
  - **No Scroll-Tracking / No Tabs**: Tabs and active scroll tracking were explicitly ruled out. Plain native anchor links provide fast, accessible, predictable navigation without scroll listeners, layout shifts, or state synchronization bugs.
  - **Per-Panel Save Architecture**: Maintained independent forms and submit handlers for Profile, Reminders, and Daily Goals (submitting directly to client-side supabase `profiles` updates in `SettingsClient.tsx`; API keys and preferred provider use server actions in `actions.ts`). Provider selection, AI model choice, and dark/light theme autosave on change. A single global save bar was rejected because settings actions are heterogeneous and independent; combining them into a global bar would create partial-save ambiguity and complex rollback requirements.
  - **Plain Link Back**: Back navigation uses a plain `<Link href="/dashboard" className="btn-secondary rounded-ledger min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 mb-4" aria-label="Back"><ArrowLeft className="w-4 h-4" aria-hidden="true" /></Link>` to guarantee return to the dashboard without history traps.
- Schema change: none. Protected API routes untouched.

## [2026-10-28] Settings redesign (Session 32) — shared presentational layout primitives (components/settings/SettingsLayout.tsx)
- Context: Establishing a reusable ruled layout structure for complex settings panels while keeping presentational markup cleanly separated from client state and logic.
- Decision: Created `components/settings/SettingsLayout.tsx` exporting five primitives:
  - `SettingsSection`: Panel with `id`, `role="region"`, `aria-labelledby`, `scroll-mt-6 p-5` and a header with `border-b border-hairline` (eyebrow `font-label text-xs uppercase tracking-widest text-muted-ink`; h2 `font-display text-2xl font-normal text-ink mt-0.5`; description `text-sm text-muted-ink mt-0.5`).
  - `SettingsGroup`: `mt-5` wrapper with an h3 (`font-label text-xs uppercase tracking-wider text-muted-ink`), no card/border, and `mt-2` child container.
  - `SettingsRow`: Ruled grid with `sm:grid-cols-[200px_minmax(0,1fr)]`, `py-3.5 border-t border-hairline first:border-t-0 first:pt-1 sm:gap-x-6 sm:items-start` with label slot, optional hint (`text-sm text-muted-ink mt-0.5`), and `min-w-0` child slot.
  - `SettingsFooter`: `mt-1 pt-3.5 border-t border-hairline grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center` with a `role="status"` line (`text-sm sm:min-h-5 sm:order-1 empty:hidden sm:empty:block`; red on error `text-red-700 dark:text-red-400`, normal `text-ink`) and `sm:order-2` button slot.
  - `SettingsSaveButton`: forwardRef wrapper around Button (variant primary) with `w-full sm:w-auto sm:min-w-[176px] px-4 disabled:opacity-40 disabled:cursor-not-allowed`. There is NO spinner.
- Reasoning: Enforces consistent geometry, font styles, and hairline dividers across all settings groups while decoupling form layout from event handlers.

## [2026-10-28] Settings redesign (Session 32) — ResumeUploader layout prop and dropzone picker
- Context: Re-styling the resume uploader for the settings Resumes panel while preserving identical behavior on `/onboarding`.
- Decision:
  - **Layout Prop**: Added optional `layout?: 'stacked' | 'rows'` prop to `ResumeUploader.tsx`. Defaults to `'stacked'` (retaining the onboarding layout 100% backward-compatible). Settings uses `layout="rows"`, integrating file upload, version label, and default toggle into `SettingsRow` primitives.
  - **Dropzone Picker**: Replaced raw file input styling with a tactile dropzone tile wrapping an opacity-0 native file input. Renders file details, replace hint, and a secondary "Browse" pill.
  - **Logic Region Preservation**: ResumeUploader prefix = the first 54 lines starting at `const router = useRouter();` (state definitions, form submission, FormData building, error/warning handling) remain byte-identical (SHA256 verified) to `main`.
- Reasoning: Upgrades the upload experience to match the ledger design system across both settings and onboarding without branching logic or regressions.

## [2026-10-28] Settings redesign (Session 32) — logic exceptions and unit test additions
- Context: Introducing small utility helpers to handle UI tone mapping and drag-and-drop state, plus typing user credit limits.
- Decision (Owner-approved logic exceptions):
  - **`messageTone` helper** (`lib/utils/message-tone.ts`): Pure utility function `messageTone(message: string): 'success' | 'error'`; regex `/^\s*Error:/` (case-sensitive) returning 'error'; returns 'success' otherwise. Accompanied by 9 unit tests in `tests/message-tone.test.ts`.
  - **`getDropzoneState` helper** (`lib/utils/dropzone-state.ts`): Pure utility function `getDropzoneState(isDragging: boolean, hasFile: boolean): 'drag' | 'selected' | 'idle'`. Accompanied by 4 unit tests in `tests/dropzone-state.test.ts`.
  - **`isDragging` state**: Added `isDragging` boolean state with `onDragEnter`, `onDragLeave`, `onDrop` in `ResumeUploader.tsx` without calling `preventDefault` or `stopPropagation` (the native covering file input continues to handle file drops directly).
  - **`free_ai_uses_remaining` type**: Added optional `free_ai_uses_remaining?: number` property to `Profile` in `lib/types.ts`. Displayed read-only in the AI panel (`{initialProfile.free_ai_uses_remaining} of 5 remaining`) when the user has no custom API keys configured.
- Reasoning: Pure, thoroughly tested helpers prevent complex inline ternary expressions and keep component state machines clean and deterministic.

## [2026-10-28] Settings redesign (Session 32) — palette, contrast, and chip decisions
- Context: Establishing visual consistency and accessible color combinations across settings sections.
- Decision:
  - **Strict Palette (No Green/Amber)**: Avoided green and amber on settings surfaces. Status and destructive states use `text-red-700 / dark:text-red-400`, `border-red-700 / dark:border-red-500`, and `bg-red-700 / dark:bg-red-800` buttons.
  - **10% Ink Tint on Card**: Selected model card and selected dropzone tile use `bg-[color-mix(in_srgb,var(--ink)_10%,transparent)]` with a solid ink border. Added gated contrast checks in `scripts/ui-checks/contrast.mjs` verifying muted text on this surface meets WCAG AA (5.98:1 light, 5.77:1 dark).
  - **Drag-Over Accent Fill**: Active dropzone drag state switches to solid chartreuse accent (`bg-accent text-on-accent border-on-accent`).
  - **Chip Family**: Preferred = solid ink chip (`bg-[var(--ink)] text-[var(--paper)]`), Current (on RESUMES, not "fallback") = ink-outline chip (`border border-ink text-ink`), and Unavailable = red-outline chip (`border-red-700 text-red-700 dark:border-red-500 dark:text-red-400 font-label text-[11px]`), all as inline classes in `SettingsClient.tsx` — NOT `.chip-interview`/`.chip-draft`.
  - **No Opacity on Cards**: Prohibited opacity utilities on cards containing text to preserve contrast. Unavailable models indicate disabled state via dashed hairline borders instead of container opacity.

## [2026-10-28] Settings redesign (Session 32) — native window.confirm, alert(), and delete flow geometry
- Context: Managing user confirmation dialogues and account deletion layout.
- Decision:
  - **Native Alerts Retained**: Retained native `window.confirm()` and `alert()` calls for key deletion, resume deletion, clearing local data, and mutation errors. Full migration to custom portal modals is deferred to the modals/shared states redesign pass.
  - **Inline Delete Flow with Width Caps**: Account deletion remains an inline 3-step state machine (`deleteStep` 0, 1, 2) rather than a modal. The lone delete card (when `hasLocalData` is false) and both confirmation wrappers (`deleteStep === 1` and `deleteStep === 2`) are capped at `max-w-[480px]`.
  - **Accessible Autofocus**: `autoFocus` is retained on the step-1 Cancel button and step-2 confirmation input field; passes ESLint with 0 accessibility warnings.

## [2026-10-28] Settings redesign (Session 32) — logic-preservation hash verification method
- Context: Verifying that presentational redesign passes do not alter business logic, handlers, state, or model fallbacks.
- Decision: Formalized SHA-256 hash comparison of logic-critical code blocks between `main` and feature branch:
  - SettingsClient prelude = from `export default function SettingsClient` up to the first `return (` (486 lines) must match byte-for-byte (`be599c916defe9472b4d069a44939c806c737ed754bc9dc3c52a40c482f38c29`).
  - Model block = from `const isBlocked` through `const isCurrentlyActiveFallback` (32 lines) must match byte-for-byte (`e8a6779e3cc2452051db576a895f373dad81e5245e745f10f19b1e24b25946bd`).
  - Supplemented with `tokens.ps1` regex occurrence counts (tokens.ps1) (`useState`, `useEffect`, `fetch`, `router`, `confirm`, `alert`).
- Reasoning: Cryptographic hash comparison eliminates ambiguity and guarantees zero logic regressions during large JSX restyling tasks.

## [2026-10-28] Documentation correction (Session 32) — Field toggle checkbox uses accent-ink
- Context: Documentation audit of `components/ui/Field.tsx` and design guidelines.
- Decision: Corrected `docs/design.md` section 5 to state that `variant="toggle"` in `components/ui/Field.tsx` uses the standard Tailwind utility `accent-ink` (`className="w-5 h-5 accent-ink shrink-0"`), rather than the arbitrary property `accent-[var(--ink)]` previously described in the 2026-10-25 decision entry and design doc. Per standing documentation rules, historical entries in `docs/decisions.md` are append-only and remain untouched; this entry records the correction.

## [2026-10-28] Verification tooling decision (Session 32) — Windows PowerShell execution environment
- Context: Pre-merge gate failure caused by running PowerShell commands inside WSL bash during Session 32.
- Decision: All verification gates, test suites, builds, and git checks must be executed directly within Windows PowerShell. The project's dependencies (`node_modules`) and git configuration are installed in the Windows environment; executing commands in WSL bash results in most likely a file-mode or line-ending difference (cause not investigated), false positives, and failed builds.

## [2026-10-25] iOS Safari date input layout containment (Session 31)
- Context: On iOS Safari, `<input type="date">` elements on the detail page (`Date Applied` and `Next Action Date`) overflowed and protruded outside their parent container and overlapped adjacent grid cells in `md:grid-cols-2`.
- Decision:
  - **Form Input Contraction (`min-w-0 max-w-full`)**: Added `min-w-0 max-w-full` to `variant="input"` in `components/ui/Field.tsx`. Unlike text/select/toggle inputs, WebKit's native date picker enforces a rigid intrinsic minimum content size (~220px-280px). Setting `w-full min-w-0 max-w-full` allows the native date control to shrink fluidly and strictly adhere to container bounds without overflowing.
  - **Grid Item Contraction (`min-w-0`)**: Added `min-w-0` to the grid cell `<div>` elements inside the Tracking details section in `ApplicationDetailClient.tsx` (and `new/page.tsx`). In CSS Grid, items default to `min-width: auto`, which prevents cells from shrinking below child intrinsic content size; `min-w-0` explicitly overrides this and prevents column blowout and cross-column overlaps on narrow and responsive viewports.
  - **Guardrail Addition**: Added Guardrail 11 to `docs/design.md` to ensure future form inputs and CSS Grid cells maintain these containment safeguards.
- Schema change: none. Data fetching, API routes, and business logic untouched.

## [2026-10-25] Application detail redesign (Session 31) — layout, primitives, and modal architecture
- Context: Redesigning the application detail view (`app/(protected)/applications/[id]/`) to align with the warm paper/ink ledger identity.
- Decision:
  - **Direction B Split Rail**: Adopted the direction B split rail layout (`grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 items-start`). On desktop (`lg`), renders a sticky left rail (`Panel className="lg:sticky lg:top-6"`) displaying live application summary metadata (status chip, priority, role fit, culture fit, next action date, resume version). The right column groups the editing form into three distinct `Panel` sections: "Extracted details" (company, role, salary, location, job URL, source, recruiter name, contact info, tech stack), "Tracking details" (status, priority, date applied, next action, next action date, reminder toggle, resume version preview, cover letter toggle), and "Evaluation and interviews" (interview stage, rejection reason, role fit, culture fit, interview notes, general notes). On mobile, the rail stacks neatly above the form.
  - **Field Primitive `variant="toggle"`**: Implemented `variant="toggle"` in `components/ui/Field.tsx` as a labeled 44px bordered cell (`min-h-[44px] rounded-ledger border border-field-border bg-card px-3 flex items-center justify-between`) forwarding input props to an `accent-ink` styled checkbox switch (`h-5 w-5 rounded-ledger border-field-border accent-[var(--ink)]`). Used on `/applications/[id]` for the Reminder enabled and Cover letter sent fields. The checkbox on `/new` was left untouched to avoid cross-page regressions.
  - **Plain Link Back**: Used a standard `<Link href="/dashboard" className="btn-secondary rounded-ledger min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 mb-4" aria-label="Back"><ArrowLeft className="w-4 h-4" aria-hidden="true" /></Link>` without `resolveBackNavigation`. Because reminder emails deep-link directly to `/applications/[id]`, relying on `window.history.length > 1` could navigate users back out of the application to their external email provider. A plain link guarantees predictable return to the dashboard.
  - **STATUS_CHIP Local Duplication & Derived `statusLabel`**: `STATUS_CHIP` mapping is duplicated locally in `ApplicationDetailClient.tsx` rather than exported from `DashboardClient.tsx` to maintain decoupling between routes. To format chip text, `statusLabel` is implemented as a module-level derivation (`const statusLabel = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);`) rather than a literal map, ensuring exact status rendering (Draft, Applied, Screening, Interview, Offer, Rejected, Withdrawn, Ghosted) while avoiding false-positive dead-class scanner warnings.
  - **Eyebrow & Title Fallback**: Header uses numbered mono eyebrow `"03 / APPLICATION"` following the sequence established in Session 29 (`01 / DASHBOARD`) and Session 30 (`02 / NEW`). The title combines role and company name (`[formData.role, formData.company_name].filter(Boolean).join(' at ')`), falling back to `"Untitled application"` if both are empty.
  - **Delete Modal Restyling**: Retained the complete modal state machine (`isDeleteModalMounted`, `isDeleteModalVisible`, 10ms mount and 200ms unmount timings, Esc key listener, backdrop click dismiss, card `stopPropagation`, and `executeDelete`). Restyled with `bg-scrim` backdrop (no blur), `bg-card rounded-ledger border-hairline` card, accessible dialog semantics (`role="dialog"`, `aria-modal="true"`, `aria-labelledby="delete-dialog-title"`), `.btn-secondary` Cancel button, and a Delete confirm button (`min-h-[44px] px-4 rounded-ledger bg-red-700 dark:bg-red-800 text-white font-medium hover:opacity-90 transition-opacity focus-ink`). Both Light (`#FFFFFF` on `--color-red-700`, 6.42:1) and Dark (`#FFFFFF` on `--color-red-800`, 8.36:1) pairs are verified in `scripts/ui-checks/contrast.mjs` against WCAG AA >= 4.5:1.
  - **Textarea Conformance**: Notes textareas (`interview_notes`, `notes`) enforce `min-h-48 resize-y` across all breakpoints, conforming strictly to `docs/design.md` section 11 rule 3.
  - **Sentence-Case Headings & Shortened Labels**: Labels were simplified to single words where appropriate ("Company Name" $\rightarrow$ "Company", "Salary Range" $\rightarrow$ "Salary"). Section headings use sentence case ("Extracted details", "Tracking details", "Evaluation and interviews", "Delete application").
  - **Full-Bleed Sticky Save Bar with Single Toast**: Deleted the redundant top toast block and in-form save bar container. Placed a full-bleed sticky save bar (`sticky bottom-0 z-10 bg-card border-t border-hairline pb-[max(0.75rem,env(safe-area-inset-bottom))]`) outside the `max-w-6xl` container as a direct child of the outer fragment. The save button targets the form via `form="application-detail-form"`. Toasts are consolidated into a single plain-text notification inside the bar (`role="status"`, `text-ink` for success / `text-red-700 dark:text-red-400` for error).
  - **Accessible Form Labeling**: Every visible input has an explicit `<label htmlFor="...">` bound to the `<Field id="...">`, and toggle/tech-stack cells use accessible wrapping labels.
- Schema change: none. Protected routes untouched.

## [2026-10-25] /new redesign (Session 30) — plain-text save bar toast and neutral success tone
- Context: Notification styling in the sticky save bar and tone treatment for success states on the `/new` page.
- Decision: Replaced the `<Alert>` component wrapper inside the save bar toast slot with a plain paragraph element (`<p role="status" className={`text-sm ${toast.type === 'success' ? 'text-ink' : 'text-red-700 dark:text-red-400'}`}>{toast.message}</p>`) in commit `50e227d`. Wrapped in the same scrollable container (`flex-1 min-w-0 max-h-16 overflow-y-auto`). The `<Alert>` component's success tone was modified in commit `0f51144` to use a neutral ink tint (`border-ink bg-[color-mix(in_srgb,var(--ink)_10%,transparent)] text-ink`) rather than green.
- Reasoning: The `<Alert>` wrapper originally committed for save bar toasts contradicted the approved plan's plain-text design; removing the enclosing card, border, and background restored clean alignment with the save button. The neutral success tone aligns success alerts with the editorial ledger identity, keeping green strictly reserved for the positive Offer status chip.

## [2026-10-25] /new redesign (Session 30) — analyzing status reserved slot
- Context: Layout stability and preventing button shift when AI extraction and match analysis trigger in `/new`.
- Decision: Removed the top-level status banner above the Extract button and created an always-rendered `<div className="min-h-5 text-center lg:text-right">` slot directly beneath the button in commit `2896da8`. When `isMatching` is true, displays `<span role="status" className="font-label text-xs uppercase tracking-wider text-muted-ink animate-pulse">Analyzing fit...</span>`; otherwise displays `{freeUses} of 5 free AI uses remaining` (or empty when BYOK/null).
- Reasoning: Dynamically injecting the status indicator above the Extract button previously caused vertical layout shift on desktop and disrupted the 50/50 action grid on mobile. Permanently reserving 20px (`min-h-5`) beneath the button guarantees the Extract button never moves when analysis starts or ends.

## [2026-10-25] /new redesign (Session 30) — L2 history-aware back button
- Context: Back button navigation from `/new` to `/dashboard` or previous referrer.
- Decision: Implemented `resolveBackNavigation(historyLength: number, isDirty: boolean): 'back' | 'dashboard'` in `lib/utils/navigation.ts` (commit `bbd25bf`) and wired it to the Back Link (commit `7e0a904`, with modified-click bypass in `ced487f`). When clean and `window.history.length > 1`, calls `e.preventDefault(); router.back()`. When dirty, the `useUnsavedChangesWarning` capture-phase anchor listener intercepts the click, calls `preventDefault()` and `stopPropagation()`, and opens `UnsavedChangesModal`. When confirmed, the modal executes `router.push('/dashboard')`. Modified clicks (`metaKey`, `ctrlKey`, `shiftKey`, `altKey`, or `button !== 0`) bypass the handler.
- Reasoning: Provides native-feeling back navigation to the previous referrer when clean, while preserving unsaved change protection when dirty. Accepted limitation: `window.history.length > 1` may navigate back externally if the user arrived at `/new` via direct link in an existing browser tab.

## [2026-10-25] /new redesign (Session 30) — L1 resolveExtractedSource contract
- Context: Resolving the job application Source field upon AI extraction (`lib/constants.ts`, commit `8605818`, `db6580b`).
- Decision: Defined `resolveExtractedSource(extractedSource: string | undefined, currentSource: string): { source: string; isAiSuggested: boolean }`. If `currentSource` has non-whitespace characters, it is preserved verbatim (`hasSource = true`). If empty/whitespace-only, matches extracted source to `SOURCE_OPTIONS` or falls back to `'Other'`. Tag carry-over is placed inside the `newSuggested.size > 0` block. Accepted limitation: click-time source changes during active extraction are evaluated based on state when the extraction handler resolves.
- Reasoning: Solves the issue where user-selected source values (e.g. from pasted URL auto-selection) were wiped out if the AI extraction payload omitted a source.

## [2026-10-25] /new redesign (Session 30) — save bar sticky and full-bleed outside container
- Context: Save bar layout and viewport spanning in `/new`.
- Decision: Structured the save bar as `sticky bottom-0 z-10 bg-card border-t border-hairline` as a direct child of the outer page fragment, placing it outside the width-capped `max-w-7xl` / `max-w-4xl` container (corrected in `dd62355`). The inner flex row matches the container width. The initial placement inside the container was a planning chat error that caused the background and hairline border to truncate on screens wider than the cap. Fixed positioning was ruled out because `app/globals.css:45` `.animate-page-fade-in` ends on `to { opacity: 1; transform: scale(1); }` (`app/globals.css:218`), creating a CSS containing block that breaks fixed positioning.
- Reasoning: Ensures the save bar surface and top hairline border span 100% of the viewport width while keeping interactive elements aligned with the page grid.

## [2026-10-25] /new redesign (Session 30) — model fallback badge quota tracking key limitation
- Context: Fallback badge display on `/new` when secondary models are used.
- Decision: Retained the model fallback badge condition from `main` (`activeModelName && activeModelName !== preferredModel`). The badge currently displays the quota tracking key (e.g. `groq:shared-bucket`) rather than the human-readable model name because `/api/extract` (lines 176, 254, 282) and `/api/match` (lines 136, 188) assign and return `modelConfig.trackingName` as `model_used`.
- Reasoning: Modifying the API return payload requires changing `/api/extract` and `/api/match`, which are protected routes under standing agent rules. Resolving the display name requires a dedicated protected-route cycle and a client-safe display helper.

## [2026-10-25] /new redesign (Session 30) — contrast.mjs Alert pairs and Dark Field Border verification
- Context: WCAG AA contrast additions for Alert primitive tones.
- Decision: Added contrast test pairs for Alert Success Text, Alert Error Text, Alert Success Border, and Alert Error Border in `scripts/ui-checks/contrast.mjs` (commit `3b40c7e`, updated in `0f51144`). Review of `git log --format='%h %s' -- scripts/ui-checks/contrast.mjs` confirms that between `489590b` and `0f51144`, only Alert pairs were added. The diff proves zero code changes to Dark Field Border or Offer-outline pairs; any variance in reported ratios between test runs was not caused by code edits to those checks in `contrast.mjs`.
- Reasoning: Extends automated contrast regression gates to all new Alert tones while documenting verification consistency.


## [2026-10-23] Redesign process rules
- Context: Establishing standard operating procedures for redesign branches, verification evidence discipline, and handling logic modifications on presentational tasks.
- Decision:
  - **Per-page loop**: Every page redesign follows a fixed sequence:
    1. Step 0 inventory (route, components, tokens, existing classes, tests, lint baseline).
    2. Two static HTML previews for user review and approval.
    3. File-level implementation plan approved before code edits.
    4. Implementation divided into structured commit groups.
    5. Exactly one batched verification block per group.
    6. Owner real-device review.
    7. Owner-terminal merge gate (`tsc --noEmit`, `npm test`, `npm run build`, clean working tree) with `--no-ff` merge into `main`.
  - **Evidence rules**:
    - Verification blocks contain raw command output only (no headers, explanations, placeholders, or hand-edited tables inside the block; explanations follow after).
    - ESLint baseline measured via stdin against `main` (`git show "main:$f" | npx eslint --stdin --stdin-filename $f`) for a net-zero comparison without mutating workspace files.
    - Test summary parsed with ANSI color escape codes stripped for reliable verification.
    - Fresh production build (`npm run build`) required before running dead-class scanning (`dead-class-scan.mjs`) to scan compiled CSS chunks.
  - **Logic exceptions**: Page redesign branches are strictly presentational by default. Any logic exception requires explicit owner approval beforehand, its own dedicated commit, and accompanying unit tests (precedent: sortable Fit column on the dashboard table).
- Reasoning: Ensures deterministic quality gates, eliminates manual verification discrepancies, protects production stability, and keeps presentational updates decoupled from behavioral logic changes.

## [2026-10-23] Status chip class names are .chip-*
- Context: Standardizing status badge utility classes in `app/globals.css`.
- Decision: Standardized status chip utility classes in `app/globals.css` use `.chip-*` naming (`.chip-draft`, `.chip-applied`, `.chip-screening`, `.chip-interview`, `.chip-offer`, `.chip-rejected`, `.chip-withdrawn`, `.chip-ghosted`), superseding the earlier `.status-*` naming mentioned in the 2026-10-22 entry.
- Reasoning: Matches the presentational `.chip-*` classes defined in `app/globals.css` and aligns with `components/ui/Chip.tsx`.

## [2026-10-23] Dashboard redesign (Session 29) — streak cell single-row-on-mobile layout
- Context: In Group 3c (commit 33), aligning the streak cell with the rest of the stats strip on mobile and desktop.
- Decision: Configured Cell 3's toggle `<button>` as `flex flex-row flex-nowrap items-center justify-start gap-x-3` below `lg`, transitioning to `lg:flex-col lg:items-start lg:justify-start lg:gap-3` on desktop. Label and numeral wrappers use `shrink-0` with `whitespace-nowrap` on the count. The tail wrapper (`min-w-0 flex-1 flex items-center lg:flex-none lg:min-h-[1rem]` when at_risk, `hidden lg:block lg:min-h-[1rem]` otherwise) allows the warning copy ("apply today to keep it!") to wrap inside its own box without shifting the label or numeral position.
- Reasoning: Ensures a single compact horizontal row on mobile with vertical centering while maintaining the exact three-row numeral/label/footer structure shared across all stat cells on desktop.

## [2026-10-23] Dashboard redesign (Session 29) — verification tooling decisions
- Context: Establishing deterministic, reproducible automated gates for UI verification across the dashboard redesign.
- Decision:
  - Added `scripts/ui-checks/contrast.mjs` validating text (>= 4.5:1), functional borders (>= 3.0:1), and heatmap tiles (`blendHex` helper against `--card`).
  - Added `scripts/ui-checks/dead-class-scan.mjs` checking parsed JSX class tokens against compiled CSS in `.next/static/chunks/*.css` and `.next/static/css/*.css`. Added bare identifier resolution (`const <ident> = ...`) so local constant class variables (such as `skel` in `loading.tsx`) are verified as static classes.
  - Added `scripts/ui-checks/token-delta.mjs` reporting token additions/removals and preventing unauthorized raw hex/rgba literals in component TSX.
  - Standardized on the `git show "main:$f" | npx eslint --stdin --stdin-filename $f` stdin method for net-zero ESLint baseline verification without modifying working tree files.
  - Stripped ANSI color codes from `npm test` summaries for reliable CLI parsing and logs.
- Reasoning: Automated local tooling eliminates manual inspection gaps, enforces token discipline, prevents silent regressions, and works cleanly across webpack and Turbopack builds.

## [2026-10-23] Dashboard redesign (Session 29) — mobile nav disclosure menu and sticky nav (z-index stack)
- Context: Designing mobile navigation for the authenticated dashboard (Group 2d / 3).
- Decision: Created `components/MobileNavMenu.tsx` providing a tap-friendly disclosure dropdown menu with quick action and links (`Dashboard`, `New Application`, `Settings`, `LogoutButton` via `menuItem` prop). The app nav bar is pinned sticky on mobile (`sticky top-0 z-30 bg-paper sm:static sm:z-auto sm:bg-transparent`). Z-index stack is codified as: overlay backdrops = `z-10`, anchored popovers/dropdowns = `z-20`, sticky app nav = `z-30`, modal portals = `z-[100]`.
- Reasoning: Solves mobile navigation without crowding the header, ensures the app bar stays visible while scrolling long application tables, and prevents layering bugs across popovers and modal backdrops.

## [2026-10-23] Dashboard redesign (Session 29) — Fit sort is an owner-approved logic exception
- Context: Making the "Fit" match score column sortable on the dashboard table (Group 2e, commit 25).
- Decision: Added `'fit'` to `SortField` and implemented numeric sorting via `compareNullsLast` in `lib/utils/ledger-format.ts`, with dedicated unit tests in `tests/ledger-format.test.ts`. This was explicitly approved by the owner as a permitted logic enhancement on an otherwise presentational branch.
- Reasoning: Allows users to sort applications by AI match percentage to prioritize follow-ups, treating unextracted/null fit scores cleanly at the bottom of the list.

## [2026-10-23] Dashboard redesign (Session 29) — Next Action Date removed from the dashboard table only
- Context: Redesigning table columns into a streamlined ledger sheet (Group 2e, commit 24).
- Decision: The dashboard table columns are standardized to: Company, Role, Status, Applied, Fit, and Priority. Next Action Date was removed from the dashboard table view to avoid visual clutter and maintain legible columnar alignment. Next Action Date remains intact in the underlying database schema and on the application detail page.
- Reasoning: Focuses the primary dashboard view on core ledger tracking metrics while reserving scheduling details for the dedicated detail view.

## [2026-10-23] Dashboard redesign (Session 29) — scrim token and --field-border (3:1 form borders)
- Context: Meeting WCAG AA 3.0:1 contrast requirements for interactive form borders and providing a standardized backdrop for modal overlays.
- Decision:
  - Added `--scrim` (`rgba(18, 18, 18, 0.6)` in :root and .dark) mapped to `bg-scrim` under `@theme inline` for `document.body` modal portals (`z-[100]`).
  - Added `--field-border` (`#8E887E` light / `#6E685D` dark) mapped to `--color-field-border: var(--field-border)` under `@theme inline` for form inputs and selects in `components/ui/Field.tsx`, guaranteeing >= 3.0:1 contrast against both `--paper` and `--card` backgrounds.
  - Bound `--color-on-accent` to `var(--on-accent)` (`#121212` in both light and dark themes).
- Reasoning: Fulfills accessibility contrast standards for functional input boundaries while removing arbitrary opacity literals from component markup.

## [2026-10-23] Dashboard redesign (Session 29) — radius-ledger namespaced instead of overriding rounded-sm
- Context: Standardizing border radii across dashboard panels, popovers, and ledger components.
- Decision: Defined `--radius-ledger: 0.125rem` (2px) and mapped it to utility class `rounded-ledger` under `@theme inline`. Avoided overriding Tailwind's default `rounded-sm` utility.
- Reasoning: Namespacing prevents unintended side effects across third-party components or pages that rely on Tailwind's default radius scales, while giving ledger elements a distinct, disciplined 2px corner.

## [2026-10-23] Dashboard redesign (Session 29) — direction A and primitives (components/ui/*)
- Context: Establishing presentational UI primitives for the dashboard redesign.
- Decision: Created lightweight, presentational UI primitives in `components/ui/`: `Button` (variants `'primary'` | `'secondary'`, `isTouchTarget`), `Chip` (hairline badge wrapper forwarding ref/props), `Panel` (container surface with `bg-card border-hairline rounded-ledger`), `PageHeader` (`eyebrow`, `title`, `actions`, `hideActionsOnMobile`), and `Field` (variants `'input'` | `'select'`, `tone="chip"`, `wrapperClassName`, ref/props forwarding). All primitives use `React.forwardRef` and avoid internal data-fetching or state logic.
- Reasoning: Eliminates duplicated className chains across dashboard views while keeping components focused purely on presentation.

## [2026-10-23] Dashboard redesign (Session 29) — heatmap popover token migration
- Context: Restyling `ActivityHeatmapDropdown.tsx` (Group 3, commit 28) to use design tokens instead of arbitrary Tailwind values.
- Decision: Replaced all arbitrary color classes with token primitives: panel uses `bg-card rounded-ledger border-hairline`; tile color ramp uses `color-mix(in srgb, var(--ink) N%, transparent)` at five opacity levels (8%, 25%, 45%, 70%, 100% ink); today-ring uses `ring-1 ring-[var(--ink)]`; navigation buttons use `.btn-secondary` touch targets with `disabled:opacity-40 disabled:cursor-not-allowed` (faded rather than hidden); month/year label uses `.font-label text-sm uppercase tracking-wider` with `.font-mono tabular-nums`.
- Reasoning: Keeps all color decisions inside the token system so a theme change propagates automatically to the heatmap without hunting down arbitrary hex values.

## [2026-10-23] Dashboard redesign (Session 29) — loading skeleton as server component with token primitives
- Context: Replacing the previous stub `loading.tsx` with a real layout-mirroring skeleton (Group 3, commit 30).
- Decision: `app/(protected)/dashboard/loading.tsx` is implemented as a plain server component (no `'use client'`, no React state or effects). It mirrors the final dashboard layout structure (nav bar, stats grid, toolbar, ledger rows, pagination) using `animate-pulse` with `bg-[color-mix(in_srgb,var(--ink)_10%,transparent)] rounded-ledger` blocks. No skeleton-specific component abstraction was introduced.
- Reasoning: A server component skeleton renders immediately from the server without a JS hydration round-trip, which is optimal for a loading placeholder. Keeping it as a flat file avoids over-engineering.

## [2026-10-22] Landing identity and palette
- Context: Redesigning the marketing landing page (Session 28) to give Uppend a tactile, trustworthy, and distinct visual identity.
- Decision: Adopted an editorial "ledger/terminal" aesthetic built on warm paper (`#F6F3EC` in light mode, `#0E0E0C` in dark mode), crisp ink (`#121212` in light mode, `#EDEAE2` in dark mode), vibrant chartreuse accent (`#D4F03C`), muted tones, and subtle hairline borders (`rgba(18, 18, 18, 0.12)` light / `rgba(237, 234, 226, 0.14)` dark). Typography pairs Google Fonts Fraunces for display headings (`--font-landing-fraunces`) with JetBrains Mono (`--font-landing-mono`) for metadata and code elements, loaded via `next/font/google` in `lib/fonts.ts`. The interactive flow demo uses a fixed-height card layout with 4 distinct beats.
- CORRECTION: The landing hairline values recorded above as rgba(...) are wrong. The code uses `#E5E0D4` (light) / `#23221E` (dark) and subtle `#ECE8DE` / `#191815`, as verified by `git show main:components/landing/landing.module.css`.

## [2026-10-22] Local Mode copy and CTA separation (No AI in Local Mode)
- Context: Clarifying product capabilities and calls to action across landing page hero and feature sections.
- Decision: Local Mode operates purely client-side via IndexedDB with zero cloud storage and no AI extraction or resume matching capabilities. Landing page hero copy and CTAs explicitly separate Local Mode from AI features: "Try locally without an account" directs users to local offline tracking, while AI extraction and fit analysis copy explicitly clarifies that an account or custom API key (BYOK) is required. This avoids misleading users into thinking AI features can run offline or without API credentials.

## [2026-10-22] Privacy copy rules (zero-transmission and BYOK claims)
- Context: Drafting the landing page Privacy Notice section and security disclosures.
- Decision:
  - Do NOT claim "zero-data transmission": when AI extraction or matching is invoked, job description text and resume content are transmitted to the active provider (Google or Groq).
  - Do NOT make blanket assertions regarding BYOK terms (e.g. claiming user-provided keys never train models): data handling depends strictly on the user's direct agreement and pricing tier with Google or Groq (e.g., Google free-tier terms permit human review and training, paid tiers do not).
  - Clearly state that Local Mode keeps all data in the visitor's browser, while AI usage transmits data to the selected AI provider.

## [2026-10-22] Feedback channels and donation deferral
- Context: Configuring SiteFooter contact, feedback, bug reporting, and project support links.
- Decision: User feedback and bug reporting are directed to GitHub Issues and direct email (`support@uppend.com`). Third-party donation platform integrations (e.g., Buy Me a Coffee, GitHub Sponsors, Ko-fi) are deferred until a dedicated legal entity or payment processing workflow is established.

## [2026-10-22] Neutral ramp tuning for contrast (gray=light, zinc=dark)
- Context: Overriding Tailwind v4's default neutral ramps across the application to align with the warm paper/ink palette without breaking hundreds of legacy color classes.
- Decision: In `app/globals.css`, aliased `gray-*` and `zinc-*` color channels directly to the warm stone scale under `@theme`. Verified the application mode-split: `gray-*` is used exclusively in light mode and `zinc-*` in dark mode. Tuned oklch lightness values for `gray-400` / `gray-500` and `zinc-400` / `zinc-500` against `var(--paper)` and `var(--card)` backgrounds to guarantee >= 4.5:1 WCAG AA contrast ratio for body and secondary text.

## [2026-10-22] Status chip scheme
- Context: Restyling application status badges across the dashboard and application detail pages.
- Decision: Standardized on hairline status chips (`.status-*`) defined in `app/globals.css`. Chips use a 1px hairline border, subtle background tint derived from semantic CSS variables (`--color-success`, `--color-warning`, `--color-danger`, `--color-info`, `--color-muted`), and matching foreground text, replacing hardcoded Tailwind v3 pill classes.

## [2026-10-22] Class-only app retheme with standing dead-class scan gate
- Context: Retheming the authenticated application to match the landing page palette.
- Decision: Retheme changes were strictly limited to CSS class strings, token definitions, and utility classes in `globals.css`. Never altered layout, DOM hierarchy, component props, state, event handlers, or data-fetching logic. Established a dead-class scan (checking markup class references against compiled Tailwind utilities) as a standing verification gate to ensure no uncompiled, dead, or typo classes enter the codebase.

## [2026-10-22] Two --no-ff merges into main and single push policy
- Context: Merging the landing redesign (`feature/landing-redesign`) and app retheme (`feature/app-retheme`) into `main`.
- Decision: Merged both branches into `main` using `--no-ff` merge commits (`1208c60` and `eb96472`) executed directly in the owner's terminal to preserve distinct branch topology and commit history. Changes are pushed to origin in a single push only after full verification and documentation closeout.

## [2026-10-12] Provider timeout mechanism
- Context: Adding per-call timeouts for Google and Groq providers (Session 27).
- Decision: own AbortController + setTimeout, not AbortSignal.timeout (not driven by vitest fake timers) and not httpOptions.timeout (the SDK raises the global undici dispatcher timeouts with Math.max at index.mjs ~13783). PROVIDER_TIMEOUT_MS = 45000 is a ceiling-safe starting value, NOT measured: 5 calls x 45s = 225s plus DB overhead under the 300s Default Max Duration (owner-reported dashboard value; Fluid compute toggle unconfirmed). Revisit with real call durations. Supersedes the 2026-10-04 "maxDuration fix as its own cycle" entry: no maxDuration config change was needed or made.

## [2026-10-12] Classification via isUnavailableError=true
- Decision: Classification via isUnavailableError=true so the existing check in /api/extract (route line ~257) rethrows to the fallback loop; avoids editing protected routes. Model block is retryAfterSeconds=30 (shared pool).

## [2026-10-12] Operator alert on exhaustion and Groq shared-bucket timeout
- Decision: Accepted: operator alert when every model times out (checkAndRecordExhaustion); 30s block of both Groq models via groq:shared-bucket (related to the open 5xx shared-bucket question).

## [2026-10-12] Parser side changes
- Decision: statusCode only accepts numeric `code` in 100..599 (DOMException legacy codes 20/23 would otherwise count as HTTP status); rawMessage now read from errObj.message first (affects non-Error objects only; needed by two parser tests using plain objects).

## [2026-10-12] Corrected call counts
- Decision: Corrected call counts (from the route loop and getAvailableModel read in owner terminal): shared pool max 4 provider calls (3 Gemini + 1 Groq, because groq:shared-bucket is blocked after the first Groq failure), 5 only if blockModelInDb fails (it swallows errors); BYOK Google-only 3, Groq-only 2, both 5.

## [2026-10-09] Post-lockdown advisor result and deferrals
- Context: Supabase advisor scan (2026-10-09 01:27 UTC) confirmed `auth_users_exposed` is gone without restructuring the view. The scan reported 0 errors, 13 warnings, and 5 suggestions.
- Finding: Warnings included `function_search_path_mutable` on 8 public functions (`set_updated_at`, `handle_new_user`, `increment_model_usage`, `protect_free_ai_uses`, `decrement_free_ai_uses`, `record_exhaustion_event`, `redeem_reengagement_token`, `block_model`); `anon` AND `authenticated` can execute `handle_new_user` and `redeem_reengagement_token`; leaked password protection disabled. Suggestions: RLS enabled with no policy on `action_tokens`, `interview_stages`, `system_alerts_state`, `system_events`, `users`.
- Decision:
  - Restructuring `v_reengagement_candidates` to join `public.users` is DROPPED (advisor cleared without it).
  - Default privileges: still an open question (no views-only default exists; see the existing open item). No migration drafted.
  - `search_path` pinning: scope is all 8 flagged public functions, not only `SECURITY DEFINER` ones; its own migration cycle, tested per function.
  - `handle_new_user`: warning is anon/authenticated `EXECUTE` on a trigger function. Direct RPC call is expected to error (UNVERIFIED). Needs a read-only check of the live trigger definition first; the trigger is not in migrations.
  - `redeem_reengagement_token` stays executable by `anon` and `authenticated` (needed by `/api/reengagement`). Open item: review its validation (expiry, single use, action check).
  - Leaked password protection: the app uses magic-link auth (decision 2026-08-16). Open item: check whether password signups are enabled in Supabase Auth settings; whether the feature exists on the current plan is UNVERIFIED.

## [2026-10-09] DB Privilege Lockdown & Exposure Window
- Context: A Supabase advisory email dated 2026-10-07 (auth_users_exposed) flagged a security issue, which was confirmed via live queries on 2026-10-09. `v_reengagement_candidates` and four sensitive `SECURITY DEFINER` RPC functions (`decrement_free_ai_uses`, `increment_model_usage`, `block_model`, `record_exhaustion_event`) were unintentionally accessible. The cause was Supabase's default grants on public-schema objects to `anon` and `authenticated` (and for the functions, also PostgreSQL's default `EXECUTE` grant to `PUBLIC`). The live check cannot tell which grant path applied.
- Finding: The view joined `auth.users` without `security_invoker = true`, exposing `email`, `full_name`, `reminder_timezone`, `last_application_at`, and `reengagement_status` to anyone with the `anon` or `authenticated` key. The four functions were callable by anyone with the `anon` key. It is unknown whether anything was exploited. The exposure window was from when the 20260920212200 migration was applied (apply date: date not recorded; no earlier than 2026-09-20 (migration file date)) until 2026-10-09.
- Decision: Explicitly revoked `anon` and `authenticated` access from the view, and revoked `EXECUTE` on the four functions from `public`, `anon`, and `authenticated`, explicitly granting them to `service_role`. `redeem_reengagement_token` was intentionally left public because `/api/reengagement` invokes it via the standard cookie client.
- Reasoning (Rejected Alternative): Setting `security_invoker = true` on the view was rejected because a live check confirmed that the `service_role` natively lacks `SELECT` privileges on `auth.users`. Enabling `security_invoker` would have broken the backend cron query (`app/api/cron/reminders/route.ts:454`), which depends on the `service_role` bypassing RLS.

## [2026-10-08] Correction: Vercel Hobby function duration
- Context: the 2026-09-15 "Cron Reminders: Time-Budget-Aware Retry" entry assumed an implicit ~10s Vercel Hobby execution cap. Finding: Vercel's current docs list a 300s default and maximum for Hobby with Fluid compute; the 2026-09-15 entry itself records runs reaching 12-13s without being killed, which is consistent with that. The cause of the cron "Timeout" is therefore not established as a Vercel kill. The retry time budget stays in place, but its stated rationale is superseded.

## [2026-10-03] Privacy Policy AI Processors
- Context: Updating legal pages to accurately reflect the AI processors used in Phase 1 (Google Gemini and Groq).
- Decision: Privacy Policy names Google and Groq explicitly; no sub-processor page for now; Groq no-training claim intentionally not stated.

## [2026-10-03] BYOK Multi-Provider Fallback (Phase 1)
- Context: Users need the ability to supply keys for multiple AI providers (Google, Groq) and have them used in a fallback chain.
- Decision: Implemented multi-provider BYOK fallback in a fixed, preferred-first order. BYOK users exclusively use their own keys (never falling back to the server's shared keys) and their failures do not trigger global exhaustion events. Keys are decrypted lazily per provider. The `hasCustomKey` state is derived from allowlisted providers rather than dynamically parsing user keys. A key is only rejected on a 401/403 or a Gemini 400 matching `API_KEY_INVALID`. A 401 is only returned to the client when ALL provided keys are rejected; otherwise a 429 is returned with per-provider details rather than a generic 503.
- Reasoning: Strict isolation prevents a user with a bad key from silently consuming shared server quota, and ensures their failures don't trip global operator alerts. A preferred-first ordering allows user choice without complex UI for building custom chains.

## [2026-10-03] BYOK Provider Isolation
- Context: A bug in BYOK fallback logic could allow the chain to route Groq model names to the Google Gemini provider if the preferred provider failed.
- Decision: BYOK chains are now strictly restricted to the key's own provider.
- Reasoning: Prevents "Invalid API Key" cross-provider routing errors.

## [2026-10-03] Vitest Harness Implementation
- Context: Implementing a testing harness for the AI fallback chain and routing logic.
- Decision: Chose `vitest@2` (because the project pins `@types/node` 20) with `vitest.config.ts` containing inline PostCSS configuration so `postcss.config.mjs` is left untouched. The tests use mocks for AI providers and Supabase but use the real `getAvailableModel` implementation.
- Reasoning: Avoids breaking the Next.js build which relies on specific PostCSS configurations. Tests validate the fallback routing logic natively without risking live DB mutations or API usage.

## [2026-10-03] Google Gemini API Tier & Privacy Disclosure
- Context: Google's Gemini API terms state that unpaid/free-tier data may be used to improve Google's products and may be subject to human review.
- Decision: The shared `GEMINI_API_KEY` is on Google AI Studio's unpaid free plan (stated by the owner on 2026-10-03). The Privacy Policy now explicitly discloses this free-tier data use to users.
- Reasoning: Transparency is required because the shared pool processes user data through a tier that permits data training.

## [2026-10-03] Merge Strategy
- Context: Preserving git history and branch intent when merging feature branches to `main`.
- Decision: Merges to `main` must use `--no-ff` (no fast-forward).
- Reasoning: This preserves the explicit branch context and makes rollbacks or auditing of feature sets significantly easier by keeping the merge commit as a distinct node.

## [2026-09-30] Groq as Fallback AI Provider
- Context: The primary Gemini fallback chain occasionally exhausted entirely, breaking the core AI extraction and matching features. We needed a reliable secondary fallback provider.
- Decision: Selected Groq over alternatives (Mistral, DeepSeek, OpenRouter).
- Reasoning: Groq offers a generous free tier (1,000 requests per day) with an OpenAI-compatible API, making integration seamless without new SDK dependencies. It explicitly guarantees no training on user data in its free tier (unlike Mistral/DeepSeek), preserving privacy. OpenRouter was rejected because it requires a minimum $10 pre-funded balance for its "free" models to reliably avoid strict low-priority rate limits.
- Addendum (2026-10-03): The claim that Groq does not train on free-tier data comes from Groq's DPA, which has not been read. The linked documentation (https://console.groq.com/docs/your-data) details retention defaults, not training practices, so the no-training claim remains unverified pending legal review.

## [2026-09-30] Fallback Models: gpt-oss-120b & gpt-oss-20b
- Context: Selecting specific models on Groq for the fallback chain.
- Decision: Chose `groq:openai/gpt-oss-120b` as the primary Groq fallback, followed by `groq:openai/gpt-oss-20b`.
- Reasoning: Llama models were evaluated but confirmed to be unavailable or severely limited on Groq's current free tier. The `gpt-oss` models are stable and performant. `120b` is prioritized first for higher extraction quality, with `20b` serving as the final safety net.

## [2026-09-30] Groq Shared-Quota Bucket Design
- Context: Managing rate limit blocking for the two Groq models, which share a single 1,000 RPD / 8,000 TPM account-level free tier limit.
- Decision: Implemented a shared-quota-bucket design where both `gpt-oss-120b` and `gpt-oss-20b` map to the identical `trackingName` (`groq:shared-bucket`) in `AI_MODELS`.
- Reasoning: If `120b` fails with a 429 quota exhaustion error, the `blockModelInDb` function writes a blocking row for `groq:shared-bucket`. The fallback loop immediately evaluates `20b` next, but naturally skips it because its tracking key (`groq:shared-bucket`) is already blocked. This emergent behavior elegantly guarantees that a 429 exhaustion on Groq blocks the entire provider, while a 5xx failure on `120b` still allows `20b` to be tried, all without explicit special-case logic in the fallback loop.
- **[Update 2026-10-02] Correction:** The reasoning above contained a flawed assumption. In reality, `blockModelInDb` also blocks the tracking name for 300 seconds on a 5xx error. Therefore, a 5xx error on `120b` *does* block the shared bucket, and `20b` is skipped. This is an open design question (whether 5xx should block the whole bucket or not).

## [2026-09-30] BYOK Scope Deferred to Phase 2
- Context: The new Groq models share the backend provider infrastructure, but BYOK currently only supports Gemini.
- Decision: Scoped Phase 1 strictly to the shared-pool fallback implementation. Extending BYOK to allow users to supply their own Groq or other provider keys is explicitly deferred to a planned Phase 2.
- Reasoning: Fixing the core feature outage (shared pool exhaustion) was urgent and required immediate shipping. Expanding the settings UI and routing logic for multi-provider BYOK is a separate concern that can be tackled safely later.

## [2026-09-30] AI Fallback Chain Exclusion Bug Fix
- Context: A bug in the fallback chain caused it to exclude the `trackingName` (e.g. `groq:shared-bucket`) instead of the specific model name (`groq:openai/gpt-oss-120b`). For models that share a quota bucket, this meant if the first model failed (even due to a temporary 5xx error), the shared `trackingName` was added to `excludedModels`, immediately skipping all remaining models in that bucket.
- Decision: Updated the fallback loop in `/api/extract` and `/api/match` to cache and push the specific requested `configModelName` to `excludedModels`, rather than the resolved `activeModelName` (which is the tracking key).
- Reasoning: `excludedModels` must strictly act as a "skip this specific model in the chain next time" mechanism. It should not be used to enforce quota blocking across models—that is the explicit job of the database-backed `ai_model_usage` table. This separation of concerns ensures a 5xx on the 120b model doesn't incorrectly skip the 20b fallback.
## [2026-09-19] Profiles-Users Join Limitation (Cron Job)
- Context: During the Gamification Phase 3 cron implementation, we needed to query `profiles` and join the `auth.users` email.
- Decision: Reverted a direct `users!inner(email)` PostgREST join and implemented a two-step query sequence (fetching `profiles`, then fetching emails from `users` based on the IDs).
- Reasoning: The `public.users` table does not have a foreign key to `profiles`. Both tables independently reference `auth.users(id)`. Since PostgREST requires a direct explicit foreign key between the two queried public tables, the `!inner` join failed with a `PGRST200` error. The two-step query is lightweight, cache-friendly, and operates reliably on the Service Role client.

## [2026-09-19] Daily Summary Testing Constraints
- Context: The daily summary email cron job sends live emails to users when it processes.
- Decision: Enforced a strict procedural rule that testing of the cron route must only be done using a synthetically created user (via `auth.admin.createUser`) with a controlled email address.
- Reasoning: Using the Service Role client against live users runs the risk of sending accidental real emails during development or testing, which caused a past incident. Testing against synthetic data strictly isolates the test environment while fully verifying the end-to-end execution, including the atomic lock mechanics.

## [2026-09-19] Quote of the Day: Local Pool Over External API
- Context: ZenQuotes `/today` endpoint was initially chosen for the dashboard's daily quote, but testing revealed it has no topic filtering and returned unrelated, off-theme quotes.
- Decision: Replaced the ZenQuotes API fetch with a curated local quote list and a deterministic day-of-year rotation algorithm, completely removing the external dependency.
- Reasoning: A local pool guarantees topical relevance for a job search app. It also avoids adding a second unreliable third-party quotes API (after Quotable was already ruled out due to API outages), maintaining consistency with the app's existing skepticism toward fragile external dependencies.

## [2026-09-18] Streak Weekend Exemption
- Context: Weekends shouldn't break an application streak.
- Decision: Amends the 2026-09-17 "Streak Feature Core Mechanics" and "Streak 3-State Model". `at_risk`/`active` now key off a "covered" day (application OR weekend) rather than application alone. The streak count still only increments on days with a real application, so idle weekends don't inflate it. Weekends are hardcoded as Sat/Sun with no regional configurability, accepted as reasonable for a single-user personal tool. Kept live-computed with zero schema change, consistent with the original architecture rationale.

## [2026-09-17] Streak Feature Core Mechanics
- Context: Defining the bounds and architecture for the new application streak feature.
- Decision: A streak counts consecutive calendar days (in the user's local timezone) where at least one application was created. Drafts count equally to submitted apps; edits do not count. The streak must include today to be considered "active". The streak is computed live from `applications.created_at` on every read, rather than being stored in the database.
- Reasoning: Live computation avoids drift if a state-update is ever missed, directly mirroring the self-healing time-match philosophy already successfully used in the cron reminders route.

## [2026-09-17] Streak 3-State Model
- Context: Determining how to represent streaks and lapses to the user.
- Decision: Implemented a 3-state model (`active`, `at_risk`, `none`). "Active" means today is covered. "At risk" means yesterday is covered but today is not. "None" means a gap of >1 day, or a brand new user with 0 apps.
- Reasoning: Deliberately chose to hide the badge entirely on any gap >1 day, treating a lapsed streak identically to a brand new user. No separate "lapsed" state UI is needed; the absence of the badge is the signal.

## [2026-09-17] Activity Heatmap Layout and Scope
- Context: Displaying the historical volume of applications via a GitHub-style activity grid.
- Decision: Chose a single-month view with standard 7-column calendar layout and month-by-month navigation (clamped to account creation month) rather than the original proposal of an indefinite horizontal scroll with weeks as columns.
- Reasoning: A single-month calendar view with standard orientation is significantly more readable on mobile and provides better temporal anchoring than an ever-growing horizontal scroll.

## [2026-09-17] Activity Heatmap Anchored Dropdown
- Context: Determining the trigger and container for the Activity Heatmap.
- Decision: Replaced the initial full-screen modal implementation with an anchored dropdown panel attached to the streak badge, reusing the existing custom button+dropdown pattern used for the dashboard status filter and `/new` model selector.
- Reasoning: The full-screen modal felt overly heavy for an activity check. Reusing the existing anchored dropdown pattern maintains UI consistency across the app and avoids introducing a net-new presentation pattern just for this feature.

## [2026-09-17] Reminder Email App-Wide Timing Policy
- Context: Deciding when the unified daily streak+goal reminder email should be sent.
- Decision: Deliberately chose a fixed app-wide time policy (~8PM local via `reminder_timezone`) rather than reusing the existing user-configurable `reminder_send_time` (which is used for next-action reminders).
- Reasoning: Next-action reminders are tactical and user-directed (when do I want to do this work), whereas gamification/streak reminders are behavioral nudges that are most effective at the end of the day when reflecting on activity. Keeping them distinct prevents overloading a single user preference.

## [2026-09-13] Intent-Based Auth Threading
- Context: Differentiating a login from a signup post-auth to determine the default UX for local data migration.
- Decision: Explicit `intent=signup`/`intent=login` query param threaded through `emailRedirectTo` chosen over a `created_at`-freshness heuristic.
- Reasoning: Freshness heuristic was rejected due to magic-link click delay making any time window unreliable.

## [2026-09-13] Universal Local-Data Merge Prompt
- Context: Deciding when to show the local-data merge confirmation prompt.
- Decision: Always show the local-data merge confirmation prompt on both intents (not just login).
- Reasoning: An earlier direction of skipping the prompt on signup was reconsidered and rejected, since a new signup on a shared device could otherwise silently inherit a previous guest's local data, the same class of risk the prompt exists to prevent.

## [2026-09-13] Three-Way Decline Handling for Local Data
- Context: Handling the user's choice to decline merging local data.
- Decision: Implemented three-way decline handling ("Yes, add them" / "Skip for now" / "Not mine — delete it") over a single binary decline.
- Reasoning: A single "No, delete" was rejected because it would destroy a returning user's own legitimate local data in the common login case; the two-option split separates "not now" from "not mine."

## [2026-09-13] Intent-Based Visual Weighting for Prompts
- Context: Styling the local-data merge prompt based on intent.
- Decision: Primary-styled "Yes" on signup (expected common case per the product's Local-Mode-then-signup flow), equal weight across all three options on login (forces an unforced choice given higher stakes of an existing account absorbing stray data).

## [2026-09-10] Uppend Name Selection
- Context: Rebranding the application.
- Decision: Chose "Uppend" after investigating that "ApplyFlow" was already taken. Confirmed npm package name availability, no conflicting SaaS/consumer product found, informal search found no trademark conflict (formal USPTO clearance search not performed).

## [2026-09-10] Rebrand Scope Constraints
- Context: Defining the bounds of the rebranding effort.
- Decision: Repo rename, Vercel project rename, and Supabase project_id label were deliberately deferred/excluded. Repo and Vercel renames are pending manual updates to match the live rebrand. The Supabase label was intentionally left as `applyFlow` permanently since it's internal-only and never user-facing, not worth the churn.

## [2026-09-10] IndexedDB Migration over Silent Break
- Context: The IndexedDB `DB_NAME` needed to be changed due to the rebrand.
- Decision: Implemented a migration rather than a silent break.
- Reasoning: Local Mode is a public no-signup feature, meaning other people's browsers may hold data under the old name, not just the admin's. A migration prevents data loss for these users.

## [2026-09-10] Gmail Address Migration Approach
- Context: Migrating to a new Gmail address for SMTP following the rebrand.
- Decision: Used Google's account-rename feature (which preserves account history and alias, not a cold new mailbox) rather than creating a new account from scratch.
- Reasoning: Specifically chosen to avoid restarting SPF/DKIM and sender reputation from zero.

## [2026-09-09] Dashboard Applications Caching Strategy
- Context: Dashboard load time was impacted by sequential, uncached Supabase queries.
- Decision: Wrapped the applications query in Next.js `unstable_cache` tagged by `user_id`, and added `revalidateTag` to all mutation routes. 
- Decision: Used the `serviceClient` inside the cache closure instead of the standard cookie-based client. This intentionally bypasses RLS because Next.js prohibits dynamic functions like `cookies()` inside `unstable_cache`. Security relies entirely on the explicit `.eq('user_id', userId)` scoping in the query.

## [2026-09-09] Dashboard Data Fetch Parallelization
- Context: The dashboard sequentially fetched the user profile and then the applications query.
- Decision: Parallelized both queries using `Promise.all`.
- Trade-offs: A brand-new user with no profile will now trigger an applications fetch (and populate an empty cache entry) before being redirected to `/onboarding`. This small unnecessary work for an edge case was accepted for the performance gains of concurrency on all normal dashboard loads.

## [2026-09-09] Shared DB Environment Gap
- Context: Manual verification of feature branches currently happens against the live production database environment.
- Decision: Flagged this as a significant gap. Testing against production risks accidental mutations or lingering test data (e.g. test applications). Moving forward, we need to separate environments (using synthetic local/mock data or a dedicated staging instance) to isolate testing from live data.

## [2026-09-08] Source field dropdown design
- Context: Source field needed to be converted from free text to a dropdown.
- Decision: Chose dropdown+free-text-fallback with substring/keyword AI-auto-match over a strict fixed dropdown. Rejected two keywords ("direct", "meta") from the initial keyword list during plan review for false-positive risk.
- Reasoning: `/api/extract` returns open-ended text and a strict list would silently discard or block legitimate AI-extracted values.

## [2026-09-08] Dashboard dropdown
- Context: Needed to replace the native `<select>` for the dashboard status filter.
- Decision: Chose to replicate the existing custom button+dropdown pattern (from the model selector) over adopting shadcn/ui.
- Reasoning: shadcn isn't currently a dependency anywhere in this codebase and introducing it for one dropdown wasn't worth the new surface area.

## [2026-09-08] Ghosted Status Validation & UI Sync
- Context: The "ghosted" status was previously added to the database enum and the Dashboard filter, but was omitted from the Zod validation schemas (`PatchSchema`, `ApplicationInsertSchema`) and the individual application edit/create UI dropdowns. This caused optimistic UI updates to fail with a 400 error on save.
- Decision: Added `'ghosted'` to the Zod schemas and the `<select>` options in `ApplicationDetailClient.tsx` and `page.tsx` to achieve full parity across the application stack.
- Reasoning: A database enum addition must always be accompanied by corresponding updates to API boundary validation schemas and frontend forms to prevent validation failures.

## [2026-09-07] Resume Extraction Failure Signal — Additive API Field
- Context: `/api/resumes` silently caught PDF/DOCX extraction errors and saved the resume with `extracted_text: null`, with no signal in the response at all. The only existing indicator was a red label in the Settings resume list, discoverable only after the fact.
- Decision: Added `extractionFailed: boolean` to the existing success response (200), derived from the already-computed local `extractedText` variable. Non-breaking: response shape for the working case is unchanged.
- Reasoning: The upload itself succeeds even when extraction fails, so this should surface as a warning at the point of action, not a hard error — consistent with treating file-upload success and text-extraction success as separate signals.

## [2026-09-07] Save-Confirmation Toast — Additive, Not Relocated
- Context: A save-confirmation toast already existed on `/applications/[id]` but rendered at the top of a long form while the sticky "Save Changes" button lives at the bottom — invisible in practice without scrolling up.
- Decision: Added a second toast instance anchored next to the sticky save button, reusing the same `toast` state rather than introducing new state. The original top toast was left in place rather than relocated.
- Rejected alternative: Auto-scrolling to the top on save. Rejected as inconsistent with how the app otherwise avoids overriding user scroll/navigation state (cf. the Unsaved Changes modal's respect for user-initiated navigation), and disruptive to anyone continuing to edit further down the page.

## [2026-09-07] Save Toast Dismissal Tied to Existing Dirty-State Pattern
- Context: With two toast instances now sharing one `toast` state, a successful save's confirmation could persist indefinitely as the user continued editing without saving again — including for tech-stack chip edits, which set `isDirty` via `handleTechKeyDown`/`removeTech` rather than `handleInputChange`.
- Decision: `setToast(null)` added at all three existing `setIsDirty(true)` call sites (`handleInputChange`, `handleTechKeyDown`, `removeTech`), rather than a time-based auto-dismiss.
- Reasoning: Mirrors the existing dirty-state convention (`decisions.md`, 2026-09-06: boolean flag set on first interaction, no deep-equality diffing) instead of introducing a new pattern. A stale "success" toast surviving through unsaved edits is misleading regardless of how long it's been on screen, so tying dismissal to the edit action itself is more correct than a timer.

## [2026-09-06] Save-Confirmation UX & Sticky Footer Toast
- Context: The application detail save confirmation rendered at the top of the form, leaving users without immediate feedback when clicking the bottom-anchored sticky "Save Changes" button.
- Decision: Reused the existing `toast` state to render an identical inline confirmation immediately adjacent to the "Save Changes" button. Added logic to automatically dismiss the toast (`setToast(null)`) across all three dirty-state functions (`handleInputChange`, `handleTechKeyDown`, `removeTech`) as soon as the user resumes editing.
- Reasoning: A bottom-anchored toast provides proximate feedback where the user's cursor is. However, a persistently floating success message in a sticky footer is distracting, hence the choice to auto-dismiss on edit rather than persisting until the next save attempt.

## [2026-09-06] Resume Extraction Silent-Failure UX
- Context: The backend (`/api/resumes`) silently catches extraction failures and saves the resume with `extracted_text: null`. The frontend failed to surface this at upload time, and the `/new` extraction flow silently skipped match analysis without context.
- Decision: Appended an `extractionFailed` boolean flag to the existing success response of `/api/resumes`, rather than treating it as a hard HTTP error (because the file upload itself succeeds). Added a persistent warning to the upload component, and updated the `/new` toast logic to explicitly differentiate between "no default resume" and "current resume lacks text".
- Reasoning: Treating extraction failure as a hard error would break the primary intent (uploading the file), but failing to signal it leaves the user confused when downstream AI features (match analysis) silently fail to run.

## [2026-09-06] Unsaved Changes Navigation Guard (Custom Modal)
- Context: Native `window.confirm()` was used in `popstate` to prevent users from losing unsaved changes via iOS Safari's swipe-back gesture.
- Decision: Replaced `window.confirm()` with a custom React modal (`<UnsavedChangesModal />`) injected via `createPortal` to `document.body`.
- Reasoning: Safari silently suppresses `window.confirm` during gesture-triggered `popstate` events, returning `false` automatically. This instantly re-pushed the guard state, effectively trapping mobile users on the page with no UI. `createPortal` was also specifically chosen to prevent transformed ancestors from hijacking the modal's `fixed` positioning on long forms.

## [2026-09-06] Unsaved Changes Dirty State Tracking
- Context: Need to track whether the form has unsaved changes to trigger the navigation guard.
- Decision: Opted for a simple boolean flag (`isDirty`) set on the first user interaction, rather than deep equality diffing against the initial state.
- Trade-offs: Deep equality adds significant complexity (especially with AI-suggested fields) for a marginal cosmetic UX improvement (un-flagging `isDirty` if a user types and deletes a single character). The boolean flag perfectly fulfills the core requirement (preventing data loss) without introducing brittle comparison logic.

## [2026-09-06] Textarea Sizing Platform Constraints
- Context: Need textareas (`notes`, `interview_notes`) to be taller on mobile for better usability.
- Decision: Used Tailwind `min-h-48 resize-y` across all long-form textareas. 
- Constraint Noted: iOS Safari natively lacks support for the CSS `resize` property. Drag-resize is a desktop-only feature. The actual fix for mobile usability is the `min-h-48` class; the lack of a drag handle on iOS is a platform limitation, not a bug to be fixed.

## [2026-09-06] Email URL Resolution Fallback Chain
- Context: The cron reminder emails were constructing links using `process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'`, resulting in `localhost` links in production because Vercel doesn't auto-set `NEXT_PUBLIC_APP_URL`.
- Decision: Implemented a robust `getBaseUrl()` helper fallback chain: `APP_URL` → `VERCEL_PROJECT_PRODUCTION_URL` → `VERCEL_URL` → `http://localhost:3000`.
- Reasoning: Leverages Vercel's built-in system environment variables to guarantee a valid production URL without requiring manual env var configuration, while still allowing local overrides via `APP_URL`.

## [2026-09-05] Filter Row Redesign & Information Density
- Context: The dashboard status filter row (10 chips) was overflowing on mobile and causing horizontal scroll bars on desktop, violating the design goal of a clean, app-like interface.
- Decision: Replaced the 10 chips with an `[Active]` chip, `[All]` chip, and a status `<select>` dropdown.
- Reasoning: Chosen over adding a custom scroll affordance or a two-row wrap layout because it solves the root information density problem rather than just managing the overflow, and scales elegantly to mobile viewports without requiring custom breakpoints.

## [2026-09-05] Ghosted/Rejected Hiding Strategy
- Context: Users need a way to filter out dead applications (rejected, withdrawn, ghosted) from their main view.
- Decision: Implemented this via a status-based dashboard filter defaulting to "Active", rather than introducing a separate `is_archived` boolean flag.
- Reasoning: Avoids creating a second, independent state axis that would need to be kept synchronized with the `status` enum.

## [2026-09-05] Legacy Profile Timezone Default
- Context: Added `reminder_timezone` and `reminder_send_time` to profiles. Legacy users without these fields need a safe fallback.
- Decision: Existing users default to UTC timezone and `09:00:00` send time until they explicitly configure their preferences in Settings.
- Trade-offs: Requires a one-time manual backfill via the live SQL editor for the admin's own account (to set `Asia/Manila`), rather than attempting an automated data migration, adhering to the standing convention that one-off data adjustments for a single admin account do not warrant a migration script.

## [2026-09-05] Timezone Detection Strategy
- Context: Capturing the user's timezone during onboarding to accurately send reminders in their local time.
- Decision: Timezone detection relies exclusively on the browser's `Intl.DateTimeFormat().resolvedOptions().timeZone` API, with no IP-based geolocation fallback.
- Trade-offs: Accepted limitation for users who actively block or misreport their browser timezone (e.g., via strict privacy extensions), as they will need to manually correct it in Settings.

## [2026-09-05] External Scheduler for Reminders
- Context: Need to trigger `/api/cron/reminders` every minute to ensure timezone-accurate delivery, but Vercel's Hobby (free) tier strictly restricts native cron jobs (`vercel.json`) to once daily.
- Decision: Removed Vercel native cron entirely and opted to use a third-party free scheduler (cron-job.org) hitting the endpoint every minute with the existing `CRON_SECRET` bearer token, rather than upgrading to Vercel Pro.
- Trade-offs: Introduces a third-party dependency with no SLA and no retry guarantees. 
- Mitigation: To protect against missed ticks silently dropping reminders permanently, the `/api/cron/reminders` route was explicitly designed with self-healing `>=` time-match logic (checking if the local time is `>=` the send time on the target date, rather than exact-minute equality).
## [2026-08-25] Vercel Speed Insights Disabled
- Context: We enabled Vercel Analytics earlier but left Speed Insights unverified.
- Decision: Explicitly decided to leave Speed Insights disabled and toggle it off in the Vercel dashboard. This is an intentional choice to conserve the Vercel free-tier allocation (which is being shared with another project). It is not an open gap.
## [2026-08-25] AI Extraction Confidence Gate Refinement
- Context: `/api/extract` was throwing false positives for legitimate job descriptions that were anonymous (omitted the hiring company's name). The model correctly scored `company_name` confidence as 'low' (because "Unknown" is not a confident hiring company), which triggered our prompt-injection rejection gate.
- Decision: Removed `company_name` from the downstream rejection condition (`validated.extraction_confidence?.company_name === 'low'`). The gate now exclusively checks if `role === 'low'`.
- Trade-offs: A genuine job posting always has some role/title, serving as a reliable anchor, whereas an anonymous posting will lack a company name. Option 1 (`company_name === 'low' && role === 'low'`) was rejected because it relied on an unverified assumption that injections would always fail both, which could pass plausible-sounding role injections through if they included garbage company data.
- Future Hardening Item: Option 3 (schema change to separate "missing data" from "injection attempt" via an explicit `is_injection_attempt: boolean` signal) is the correct long-term architecture but was deferred as scope creep for a small bug fix.

## [2026-08-24] BYOK Default Provider Fallback
- Context: `profiles.preferred_provider` was acting as a hard gate for checking `user_api_keys`, causing users with a saved key but a null preferred provider to be blocked by the free-tier limit.
- Decision: Decoupled the key check by querying `user_api_keys` for `preferred_provider || 'google'`. We default to 'google' when null rather than querying across all providers. This avoids multi-provider complexity and is safe because BYOK is currently locked to Gemini-only.
## [2026-08-23] PDF Extraction Vercel Serverless Architecture Fixes
- Context: Resume extraction failed in production with "Cannot find module" and then "DOMMatrix is not defined".
- Root cause #1: `execSync`-based subprocess extraction wasn't traceable by Vercel's Node File Trace, causing `Cannot find module` in production. 
- Fix: refactored to direct `await import('pdf-parse')` inside the route handler.
- Root cause #2: `pdf-parse@2.x`'s underlying `pdfjs-dist` dependency requires browser-standard canvas APIs (`DOMMatrix`, `ImageData`, `Path2D`) even for text-only extraction, which don't exist in Node's serverless runtime. 
- Fix: added `@napi-rs/canvas` and injected polyfills into `globalThis` before the `pdf-parse` import, plus `serverExternalPackages` and `outputFileTracingIncludes` config in `next.config.ts`.
- Trade-off/accepted risk: injecting `DOMMatrix`/`ImageData`/`Path2D` into `globalThis` persists for the lifetime of a warm Lambda container, meaning it affects all subsequent requests on that container, not just PDF extraction ones. Accepted risk: low likelihood, but if any other dependency uses `typeof DOMMatrix !== 'undefined'` as a browser-vs-server detection heuristic, this could cause it to misbehave. Not currently known to affect anything in this codebase; flagged for awareness if unexplained behavior ever surfaces elsewhere. Note that Option B (scoped canvasFactory injection instead of global mutation, avoiding this risk) was not pursued due to time — flag as a possible future hardening item, not urgent.

## [2026-08-20] Resend to Nodemailer/Gmail SMTP Migration
- Context: We were using Resend for cron reminders and operator alerts, and Supabase's custom SMTP (via Gmail) for auth.
- Decision: Completely removed Resend and migrated all system emails (auth, cron reminders, operator alerts) to a shared Nodemailer transporter using Gmail SMTP (`uppend.noreply@gmail.com`).
- Trade-offs & Risks Accepted: This creates a consolidated single point of failure. All communications now depend on one personal Gmail account with no custom domain, a ~500/day volume ceiling, and a risk of suspension (Gmail is not designed for automated app sending) with no fallback.
- Mitigation: A deliverability spot-check via Mail-Tester scored 9.5/10 (SPF/DKIM passing), but this was a single-point-in-time test and does not constitute ongoing monitoring. This risk is acknowledged and accepted for the current scale.

## [2026-08-20] Operator Alerting Dedup/Threshold Tradeoff
- Context: Need to alert operators when all AI models fail, without causing alert spam during a true failure cascade.
- Decision: Implemented a deduplication threshold (1-hour suppression window, 3-event threshold) backed by an atomic state lock in Postgres. Because `/api/extract` and `/api/match` fire in parallel, a single system-wide outage generates 2 events at a time. We explicitly accepted the tradeoff that this parallel structure means the 3-event threshold is reached on the *second* user attempt (4 events) rather than the third. It biases toward alerting slightly early, which is acceptable.

## [2026-08-20] AI Provider Error Classification & Regex Use
- Context: `parseGeminiError` conflated transient quota failures with permanent model deprecations and malformed request schemas. 
- Decision: Introduced a strict 3-way classification (`TEMPORARY_PROVIDER`, `PERMANENT_PROVIDER`, `TERMINAL_EXECUTION`). Because the Gemini API does not cleanly isolate a "deprecated" error code (it returns a generic 400), we rely on a keyword regex (`/(model|unsupported|deprecated|not found|retired)/i`) for 400s to classify `PERMANENT_PROVIDER`. This is a known fragility point accepted because no better signal exists. Unrecognized 4xx/5xx codes default safely to `TERMINAL_EXECUTION`.

## [2026-08-20] Permanent AI Block Duration
- Context: Deprecated models (`PERMANENT_PROVIDER`) must be removed from the fallback chain so they stop burning request latency.
- Decision: Set the block duration for permanently failed models to 30 days (`2592000` seconds). This is long enough to effectively auto-disable the model for the immediate future, giving operators ample time to push a code update removing it from `models.ts` without needing an emergency hotfix.

## [2026-08-20] Cookie Consent Scope
- Context: Need to add a cookie consent banner for compliance.
- Decision: Implemented an essential-only disclosure banner (no accept/reject toggle) because an audit confirmed there is zero analytics/tracking code in the codebase.

## [2026-08-20] extraction_confidence Schema Handling
- Context: `extraction_confidence` needed to be added to validate low-confidence soft-rejections.
- Decision: Added to `JobExtractionSchema` and the DB insert schema independently, preserving the existing AI Extraction Schema Decoupling decision to prevent tight coupling.

## [2026-08-20] Free-Tier Race Condition Fix
- Context: The `decrement_free_ai_uses` logic was vulnerable to race conditions under concurrent requests, allowing negative balances.
- Decision: Fixed via an atomic check-and-decrement RPC (`0013_atomic_decrement.sql`) and a route-level `decrementOrThrow` helper rather than application-level locking. Decrement only fires post-success to preserve the multi-model fallback resiliency guarantee.

## [2026-08-19] Auth SMTP State — Gmail SMTP Permanent
- Context: Supabase default mailer (~2 emails/hr) was blocking testing. Previously considered temporary until a domain purchase for Resend.
- Decision: Decided to stay on Gmail SMTP (uppend.noreply@gmail.com, App Password auth, smtp.gmail.com:465 SSL) permanently for auth emails in exchange for zero cost. No custom domain purchase is planned.
- Scope: Supabase Auth magic-link delivery only. /api/cron/reminders is unaffected — separate Resend API code path, untouched.
- Trade-offs & Risks Accepted: Non-custom sender header, ~500/day volume cap, and account-suspension risk (Gmail isn't designed for automated app sending).
- Mitigation: If the Gmail account sending is ever flagged or suspended, auth emails will fail app-wide with no automatic fallback. A monitoring and alerting plan will be necessary if launch volume grows.

## [2026-08-19] Free-Tier AI Limits
- Context: Need to control API costs for users without their own API keys.
- Decision: Implemented 5 lifetime free AI uses (not recurring/resettable). This is enforced server-side with a hard stop until BYOK is added, and protected by a PostgreSQL trigger preventing client-side bypass via RLS.

## [2026-08-19] Data Export Formatting
- Context: The previous CSV export derived column headers dynamically from `Object.keys()` of the first application row, leading to misaligned columns when subsequent rows had fields the first row lacked (e.g. nulls).
- Decision: Implemented a strict 25-field explicit allowlist to ensure export column stability. `raw_jd` (large free text) is included in JSON exports but excluded from CSV/XLSX for tabular readability. `interview_stages` are chronologically sorted and flattened into a single string (`all_interview_stages`) for tabular exports. The `resumes` table is excluded.

## [2026-08-19] AI Extraction Schema Decoupling
- Context: A bug caused by a shared schema (`salary_max` leak into DB) demonstrated the risks of tightly coupling the AI extraction shape to the database insert shape.
- Decision: `JobExtractionSchema` and DB insert/update schemas (`ApplicationInsertSchema`) must never be coupled via `extend()` or `pick()`. They will be kept fully independent going forward.

## [2026-08-19] Dashboard Mobile Layout
- Context: The dashboard applications table was causing horizontal scrolling issues on narrow screens.
- Decision: Switched the table to a stacked-card layout on mobile (`md:table-row` / `block` pattern) instead of using scroll hints or horizontal scroll bars, providing a much better native mobile experience.

## [2026-08-19] Local-Mode Application Detail Routing
- Context: Users in local-only mode need access to application detail pages without triggering auth redirects.
- Decision: Added local-mode application detail access to the `middleware.ts` public route allowlist, scoped strictly to the `/applications/[id]` regex pattern.

## [2026-08-16] Impeccable Design Tool Experiment
- Context: Explored using the Impeccable design system to elevate the UI.
- Decision: The experiment was conducted on a separate branch and evaluated. We decided to discard it; the branch was deleted, and no changes were merged to `main`.

## [2026-08-16] BYOK Gemini-Only Scope
- Context: Multi-provider BYOK implementation highlighted schema-format mismatches (Type.OBJECT vs JSON Schema) between providers (OpenAI/Anthropic vs Gemini).
- Decision: Deferred support for other providers. BYOK UI and logic are strictly locked to Google Gemini for now, though underlying architecture (e.g., `getProvider()`) remains intact for future expansion.

## [2026-08-16] Magic Link Auth & SMTP State
- Context: Restructuring authentication and addressing email delivery blocks.
- Decision: Chose Magic Link (signInWithOtp) over Email+Password for both `/login` (shouldCreateUser: false) and `/signup` (shouldCreateUser: true). 
- Decision: Resend SMTP is in a temporary default-SMTP state pending a custom domain purchase due to sandbox restrictions.

## [2026-08-13] Multi-Model Fallback for Resiliency
- Context: A single provider outage (e.g. Gemini 503 or 429 quota errors) shouldn't fail the extraction process completely.
- Decision: Implemented a fallback chain (`gemini-3.5-flash` → `gemini-3-flash-preview` → `gemini-3.1-flash-lite-preview`) that automatically catches provider errors, temporarily blocks the failing model in Postgres, and retries the next model.
- Rejected alternatives: Relying solely on client-side retries or showing the raw provider error.

## [2026-08-13] Parallel AI Execution
- Context: Processing both the job description extraction and resume matching sequentially was too slow.
- Decision: Fired both requests concurrently since they don't depend on each other.

## [2026-09-16] Native Select Dropdown Arrow Styling
- Context: browser-default `<select>` arrows sat flush against the edge
  across all 8 native selects in `/new` and the application detail page.
- Decision: kept every select as a plain native `<select>` element
  (no new shared component/abstraction) and applied `appearance-none` +
  rebalanced padding + an absolutely-positioned Lucide `ChevronDown`
  icon identically to all 8, rather than introducing a custom
  select component.
- Reasoning: this is a pure styling fix with no behavior change; a new
  shared component would have been a larger architectural change than
  the problem warranted, and risked introducing prop/behavior mismatches
  across 8 existing call sites with slightly different conditional
  className logic (e.g. priority's AI-suggested border).

## [2026-09-16] Source Field AI-Suggested Visual Cue Removed
- Context: the source field's URL-auto-detect feature initially reused
  the app's existing `aiSuggestedFields` pattern (Sparkles icon + blue
  border) to visually flag an auto-guessed value, matching how
  priority/role_fit/culture_fit/notes already work when AI-extraction
  fills them.
- Decision: removed the visual cue for source entirely, and did not
  extend it to the AI-extraction flow (which also sets `source` but
  never flagged it as AI-suggested).
- Reasoning: product preference � did not want this specific visual
  signal to appear. Chosen to resolve the resulting inconsistency (URL
  detection flagged, extraction detection not) by removing the feature
  rather than extending it. The underlying `aiSuggestedFields` state
  tracking for `'source'` was kept regardless, since it's still needed
  internally to distinguish "unconfirmed auto-guess" from "user
  confirmed" for the paste-overwrite-protection logic.

## [2026-09-15/16] Source URL Auto-Detect: Separate Matching Function
- Context: `lib/constants.ts` already had `matchSourceOption()` for
  matching AI-extracted natural-language text to a source option, with
  an "Other" + raw-text fallback for anything unmatched.
- Decision: added a new, separate `matchSourceFromUrl()` function
  rather than reusing or extending `matchSourceOption()`.
- Reasoning: `matchSourceOption()`'s fallback behavior (unmatched input
  ? `{option: "Other", freeText: <the whole input>}`) is correct for
  natural-language text but wrong for a URL � applying it directly to a
  pasted job link would dump the raw URL string into the free-text
  "Other" source field. Keeping the functions separate also meant zero
  risk to the already-shipped, tested AI-extraction matching path.

## [2026-09-15] Source URL Auto-Detect Scope: /new Only
- Context: deciding whether pasting a new `job_link` should trigger
  source auto-detection on both the create (`/new`) and edit
  (`/applications/[id]`) pages.
- Decision: scoped to `/new` only.
- Reasoning: on the edit page, `source` has almost always already been
  deliberately set for an existing application (possibly to something
  the URL itself wouldn't correctly guess, e.g. "Referral" for a link a
  friend sent). Re-triggering detection there risked silently
  overriding a considered choice. `/new` is the "quick add while
  creating" moment the feature is actually meant for.

## [2026-09-15] Source URL Auto-Detect: Unmatched URL Fallback
- Context: deciding what should happen when a pasted `job_link` doesn't
  match any known job board (LinkedIn/Indeed/JobStreet/Facebook) � e.g.
  a company's own careers page.
- Decision: default-suggest "Company Website" rather than leaving
  source untouched.
- Reasoning: a job-posting URL that isn't a known job board is usually
  either the company's own site or a branded ATS page (Greenhouse,
  Lever, Workday), making "Company Website" a reasonable default guess.
  Low downside risk since it only ever fires when source was previously
  empty or still just an unconfirmed guess (see the paste-overwrite-
  protection decision below), never overwriting a value the user
  deliberately chose.

## [2026-09-15] Dashboard Job-Link Icon: Persistent vs. Hover-Reveal
- Context: choosing between an always-visible external-link icon next
  to company name (higher visual density, zero interaction cost) versus
  a hover-reveal icon on desktop (quieter table at rest, small "move
  mouse, wait" cost per use).
- Decision: initially shipped always-visible (chosen because the whole
  point of the feature was cutting interaction friction, and a reveal
  delay reintroduces a smaller version of the friction being removed).
  Revised to hover-reveal on desktop only after informal UI review
  flagged visual repetition across rows; kept always-visible on mobile,
  where no hover state exists.
- Reasoning for the revision: once rendered with real (long) company
  names, the row-density cost was more concrete than in the abstract
  design discussion, and the row already had a `group` class available
  from the existing row-hover background, making `group-hover` a small,
  low-risk addition rather than new plumbing.

## [2026-09-15] Dashboard State Persistence: sessionStorage, Not localStorage
- Context: the dashboard's existing `pageSize` preference already
  persists via `localStorage` (permanent, survives browser restarts).
  Sort field/direction and current page needed similar persistence
  across in-app navigation, but explicitly scoped to reset on browser
  close.
- Decision: used `sessionStorage` for sort/page state, deliberately not
  extending the existing `pageSize` `localStorage` pattern to cover it.
- Reasoning: the two have genuinely different lifetime requirements �
  page size is a durable preference, sort/page position is a
  session-scoped convenience. Using the wrong storage mechanism for
  either would violate the explicit requirement (reset-on-close for
  sort/page; permanence for pageSize).

## [2026-09-15] Cron Reminders: Time-Budget-Aware Retry
- Context: the initial transient-error retry fix (2026-09-13) introduced
  a new "Timeout" failure mode on cron-job.org shortly after merging,
  distinct from the "500 Internal Server Error" the fix was meant to
  address. Root cause reasoning (Vercel Hobby log retention made this
  unconfirmable by direct log evidence): the route has no `maxDuration`
  set, so it runs under Vercel Hobby's implicit ~10s execution cap; a
  slow first attempt (previously observed reaching 12-13s) combined
  with a second full retry attempt could exceed that cap, causing
  Vercel to kill the function outright rather than letting the route
  return its own clean JSON 500.
- Decision: made the retry conditional on remaining time budget
  (`RETRY_ELAPSED_BUDGET_MS`, default 5000ms) � skip the retry and fail
  fast with a normal 500 if the first attempt already consumed too much
  of the available time, rather than gambling on a second slow attempt.
  Also added `elapsedMs`/`retriedCount` to every response body.
- Reasoning: turns an opaque platform-level kill back into a
  diagnosable, clean failure in the case where the underlying slowness
  persists across both attempts. The 5000ms budget is an explicit
  heuristic pending real latency data � flagged as an open item, not a
  finalized tuning.
- Note: since Vercel Hobby's log retention is too short to catch
  failures after the fact, the added response-body instrumentation is
  meant to make cron-job.org's own retained execution history the
  durable evidence source for any future tuning of this budget.

## [2026-09-14] Supabase Local-Dev Redirect URL Wildcard
- Context: magic-link auth worked in production but landed on `/` with
  a stray `?code=` param instead of `/auth/callback` when tested on
  localhost � no session was established.
- Decision: added `http://localhost:3000/**` to the Supabase project's
  Redirect URLs allowlist (dashboard config, no code change).
- Reasoning: `emailRedirectTo` is only honored if it exactly matches an
  allowlist entry; without a match, Supabase silently falls back to the
  default Site URL rather than erroring, producing the observed
  symptom. This is the same class of issue as the 2026-08-24 production
  redirect fix (`https://` + `/**` wildcard), which was never extended
  to cover local development at the time.

## [2026-10-04] BYOK Multi-Provider UI (Stage 2)
- Context: Extending the BYOK settings and routing logic to support multiple providers (Google, Groq), superseding the 2026-08-16 "BYOK Gemini-Only Scope" and 2026-08-24 "BYOK Default Provider Fallback" decisions.
- Decision: Saving a key is blocked when the provider is unavailable or the network fails, and the typed key is kept in the input. BYOK users see only models of providers they hold a key for. The UI label is simplified to "Using your API key" (dropping "Unlimited"). Changing the preferred provider/model writes both `preferred_provider` and `preferred_model`. Deleting a key resets the profile provider first, then deletes the key. `validateKey` classifies 401/403 as rejected, 429/5xx/timeout/network as unavailable, and 400/404 as config error. The Google validation check uses the models endpoint with the `x-goog-api-key` header (instead of `models.get` on a hardcoded model). Client files now import only `lib/ai/providers.ts` for AI constants. The `lib/ai/byok.ts` change was strictly limited to using display names.

## [2026-10-04] BYOK UI polish
- Context: BYOK Stage 2 UI required adjustments to presentational elements for clarity and style consistency.
- Decision: The BYOK note shows once at the top of the /new model dropdown (not per row); the Sparkles icon was removed from that dropdown (same product preference as 2026-09-16) and replaced by a Check on the selected row; the two Settings selects reuse the 2026-09-16 arrow pattern (appearance-none, extra right padding, Lucide ChevronDown).

## [2026-10-04] maxDuration fix as its own cycle
- Context: A two-key BYOK chain can make up to 5 sequential calls, risking Vercel function timeout errors.
- Decision: neither /api/extract nor /api/match sets maxDuration; the fix touches protected routes, so it gets its own branch, plan and explicit approval after Stage 2.

## [2026-10-31] Auth + onboarding + migrate redesign decisions

### Backdrop duplication (new component vs importing dashboard/loading.tsx)
- Decision: Create `components/onboarding/OnboardingBackdrop.tsx` rather than importing `app/(protected)/dashboard/loading.tsx`.
- Rationale: Importing `loading.tsx` would add a dependency between onboarding and the dashboard, risk layout shift if loading.tsx structure evolves, and violate the constraint to not touch finished pages as side-effects. The duplication is intentional and documented.

### No `position: fixed` for card or backdrop
- Decision: Use `relative` outer container + `absolute inset-0` backdrop + `items-center justify-center` flex centering. No `position: fixed` on card or backdrop.
- Rationale: `app/(protected)/template.tsx` applies `animate-page-fade-in` which uses `transform: scale(1)` in its keyframe end state. A non-none `transform` creates a CSS containing block, forcing `position: fixed` children to be positioned relative to the wrapper element rather than the viewport. `position: sticky` / `absolute` within a non-fixed ancestor is unaffected by the containing block.

### Fixed height floor: measured min-h, not hard h-[...]
- Decision: `min-h-[380px] md:min-h-[420px]` on the main content column (step body `flex-1`, footer `mt-auto`).
- Rationale: `h-[...]` would clip content on zoom or at large font sizes. `min-h` with `flex-1` body and `mt-auto` footer ensures the action row sits at a consistent vertical position across all three steps while allowing growth if content overflows.

### Red-not-amber for migrate error state
- Decision: Migrate error message uses `text-red-700 dark:text-red-400` plain text. Amber (`bg-amber-50 text-amber-800`) removed.
- Rationale: `docs/design.md §3` — amber is prohibited across authenticated surfaces. Errors are strictly red.

### Eyebrow numbering: no numbers on pre-auth pages
- Decision: login, signup, onboarding, migrate eyebrows read LOG IN, SIGN UP, ONBOARDING, MIGRATE with no numeric prefix.
- Rationale: The numbered eyebrow convention (`01 / DASHBOARD`) denotes position in the authenticated application workflow. Pre-auth pages are outside that workflow and do not have a fixed ordinal position.

### Cross-tab detection icon: Check (not CheckCircle2)
- Decision: Cross-tab success view uses `<Check strokeWidth={1.5}>` inside an ink-outline box, replacing `<CheckCircle2>` inside a green-filled circle.
- Rationale: `CheckCircle2` with green fill violates the "green strictly reserved for Offer chip" rule in `docs/design.md §3`. The ink-outline box is consistent with the ledger identity.

### migrate "Not mine" button ordering on mobile
- Decision: On mobile (flex-col), "Not mine – delete it" renders first (top) followed by "Skip for now" and "Yes, add them". On desktop (sm:flex-row), it is leftmost.
- Rationale: Preserves the original destructive-action button being visually separated from the two safe actions. On mobile, top = first tap; that is the destructive button — acceptable risk since the button label is explicit. The order matches the design preview exactly.

### Auth back control: Icon-only and card-aligned
- Context: Pre-auth back button was previously positioned absolutely in the viewport corner (`absolute top-4 left-4 md:top-6 md:left-6`) with visible text "Back to home".
- Decision: Replace with icon-only `<Link href="/" className="btn-secondary rounded-ledger min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 mb-4" aria-label="Back to home"><ArrowLeft className="w-4 h-4" aria-hidden="true" /></Link>`.
- Rationale: Aligns with the card's left edge within the `w-full max-w-[480px]` container instead of floating in the viewport margin. Icon-only design eliminates text wrapping issues on small viewports while maintaining WCAG 44px touch targets.

### Onboarding card height floor: Measured 29rem / 27.5rem
- Context: Initial guessed values `min-h-[380px] md:min-h-[420px]` did not account for the tallest realistic state of Step 3 (`ResumeUploader` with extractionFailed warning and error status visible, which measures 457px at 390px and 437px at 1280px).
- Decision: Set main column floor to `min-h-[29rem] md:min-h-[27.5rem]` (464px mobile / 440px desktop), measured in rem rounded up to the nearest 0.5rem.
- Rationale: Guarantees that steps 1, 2, 3-bare, and 3-tallest render at an identical card size across 1280px and 390px viewports, eliminating layout jumps during step transitions while allowing natural expansion if content ever exceeds the floor.

### Onboarding backdrop: Ruled-paper grid fallback over live DashboardClient
- Context: Investigated rendering a live `DashboardClient` in genuine empty state under a scrim as the onboarding backdrop vs. falling back to a ruled-paper grid.
- Decision: Ruled-paper grid fallback selected (`absolute inset-0 pointer-events-none select-none overflow-hidden`, faint 32px ruled grid on `--paper` using global `--hairline-subtle`, `aria-hidden="true"`).
- Rationale: The runtime gate and source audit confirmed that live `DashboardClient` is not viable as a backdrop:
  1. D6 structural check: `DashboardClient` contains two `fixed inset-0 z-10` backdrop overlay elements (heatmap and status dropdown) and `LogoutButton` portals to `document.body`, escaping non-transformed container boundaries.
  2. Runtime check 1 & 5: Unauthenticated access to `/onboarding` redirects via middleware, and attempting to mount dashboard components without full user context emits hydration and auth errors.
  3. Bundle weight: Avoids pulling ~17 kB of dashboard client chunk into the onboarding bundle.
  4. The ruled grid matches Uppend's marketing visual language (`landing.module.css` `.ruledGrid`), providing a disciplined, quiet ledger background without overhead or collision risks.

### Correction: Onboarding backdrop requirement dropped (accurate test account)
- Context: The Session 33 redesign plan proposed rendering `DashboardClient` in genuine empty state under a scrim as the onboarding backdrop, subject to a Phase 2 runtime gate with a signed-in synthetic user on the real `/onboarding` route.
- Decision: The requirement for a "real dashboard behind onboarding" was DROPPED, not met; the final implementation uses a faint 32px ruled-paper grid on `--paper` using global `--hairline-subtle` (`aria-hidden="true"`, zero state, no focusable children, no data fetching, no scrim).
- Test Account & Rationale: The Phase 2 runtime gate (signed-in synthetic user on the live route with full browser session) was not run as specified. Instead, the fallback decision was reached through:
  1. Source audit of `DashboardClient`: identified two `fixed inset-0 z-10` overlay backdrops (activity heatmap and status filter dropdown at lines 314 and 392) and `LogoutButton` portal to `document.body` that escape non-transformed container bounds.
  2. Isolated mount test: attempting to mount dashboard components in isolation without active user session context errored out.
  Rather than attempting deeper mock harnesses or risking live portal/overlay leakage during onboarding, the ruled-paper grid was adopted as the clean, disciplined fallback matching the marketing visual language.

### Onboarding size floor: All-steps-equal trade-off (Option a)
- Context: Equal-size requirement across onboarding steps 1, 2, and 3. The card height floor must accommodate the tallest realistic state of Step 3 (`ResumeUploader` with extractionFailed warning and error status visible).
- Decision: Option (a) selected — floor set to the measured tallest state in rem: `min-h-[29rem] md:min-h-[27.5rem]` (464px mobile / 440px desktop).
- Trade-off & Measured Values:
  - Measured tallest state (Step 3 with extractionFailed warning + error visible): 437px at 1280px viewport, 457px at 390px viewport.
  - Measured bare states: Steps 1, 2, and 3-bare measured ~420px at 1280px and 380px–385px at 390px.
  - Spare space cost: Setting the floor to Option (a) leaves ~20px of spare vertical space on desktop and ~80px on mobile on Steps 1, 2, and 3-bare before user interaction. This spare space is absorbed by `flex-1` body and `mt-auto` footer, keeping the action buttons pinned consistently at the bottom of the card across all steps.


## [2026-10-31] Terms + privacy redesign (Session 34) - Document layout, legal shell and footer
- Context: Redesigning app/(legal) (layout, terms, privacy) with the per-page loop (Step 0 and 0b inventories, two Design previews A and B, owner picked A).
- Decision: Direction A (single editorial column, about 67 characters per line, hairline between sections). A minimal static legal footer (Terms of Service, Privacy Policy, Home) was added in the layout instead of the full SiteFooter, because Terms section 3 refers to the Privacy Policy but neither page linked to the other, and the full SiteFooter carries creator and feedback content that is noise on a document page. The footer holds the 96px cookie-banner clearance. Back destination stays "/" with a plain Link (a history-aware back would be a logic exception and history.length can leave the site). ThemeToggle was added to the legal header so a visitor can switch theme on these pages.
- Schema change: none. Protected routes untouched.

## [2026-10-31] Terms + privacy redesign (Session 34) - header correction
- Context: The first shell commit (d036c70) put the back button left and the brand right, used a uppercase tracking-widest wordmark and a full-width container. That layout was invented by the planning chat from a one-line grep without reading LandingHeader.tsx or dashboard/page.tsx, and no gate checks visual consistency.
- Decision: Follow-up commit ea096e3 copies the landing/dashboard header pattern (brand left, max-w-7xl container, text-lg font-semibold tracking-tight font-label wordmark, ThemeToggle right) and moves the icon-only back control into its own row above the content column. The earlier commit was not amended (no history rewrites).
- Cost: First Load JS for /terms and /privacy went from 128 kB (Group 2) to 129 kB (Group 2b), which coincided with adding the ThemeToggle client component.

## [2026-10-31] Terms + privacy redesign (Session 34) - Terms "Last Updated" hard-coded (owner-approved logic exception)
- Context: terms/page.tsx rendered {new Date().toLocaleDateString()} on a statically prerendered page, so the displayed date was the build date and changed on every deploy without any change to the terms. Privacy already used a hard-coded date.
- Decision: Replaced with the literal "September 10, 2026" in its own commit (ccada39). Basis: git log for the file shows ce9b8c8 (rebrand, 2026-09-10) changed body text, and the diff ce9b8c8 to 88be739 (theme, 2026-10-22) changed only the h1 className. Dates change only when legal text changes.

## [2026-10-31] Terms + privacy redesign (Session 34) - copy-parity gate and content order
- Decision: Legal copy must not change. Gate = text extraction of the prerendered <main> from .next/server/app/{terms,privacy}.html (strip comments and tags, HtmlDecode, collapse whitespace): tail hash from the first <section> must equal the pre-change baseline (terms 1A9DB50D...B4BF, privacy 750DFA1F...768E); head literals compared as strings; ordered tag sequence compared (terms 23 to 24 tags, privacy 39 to 40, the only addition being the LEGAL eyebrow). The draft notice moved from before the h1 to after the Last Updated line (text unchanged), and a LEGAL eyebrow was added as the only new text node; a DRAFT tag shown in the Design preview was dropped because it would add text.
- Note: the planning chat typed an ASCII hyphen where the source has an em-dash in the notice; the console renders it as "-". Gates build the dash as [char]0x2014 and never type it.
- Known copy issues left unchanged (need owner or legal approval, not this branch): privacy section 1 renders backticks around raw_jd literally; privacy section 5 says to contact us but gives no contact method.

## [2026-12-01] Modals and states (Session 35) - Dialog primitive and portal requirement
- Context: `UnsavedChangesModal`, `ResumePreviewModal`, and confirmation flows needed a shared modal shell matching the paper/ink ledger visual language without duplicating overlay/card markup.
- Decision: Added `components/ui/Dialog.tsx` (`size: 'sm' | 'lg'`, `z-[100]` `bg-scrim` overlay, `role="dialog"`, `aria-modal`, `aria-labelledby`, eyebrow header, body, footer). Callers must wrap `Dialog` in `createPortal(..., document.body)` because `app/(protected)/template.tsx` applies a CSS `transform` (`animate-page-fade-in`) that creates a new containing block and breaks `position: fixed`.
- Deferred follow-ups: Delete and logout modals still hand-roll their overlays (GitHub issue `#50`), and `Dialog` has no focus trap or focus restore (GitHub issue `#51`).

## [2026-12-01] Modals and states (Session 35) - ConfirmDialog and replacement of 9 native calls (owner-approved logic exceptions)
- Context: Step 0 found 8 native `window.confirm` / `alert` calls in Settings (`SettingsClient.tsx` 5, `ClearLocalDataButton.tsx` 3), and a repo-wide grep found a 9th (`DashboardClient.tsx:109`).
- Decision: Added `components/ui/ConfirmDialog.tsx` (portal with `mounted` guard, Esc and backdrop cancel, autofocused secondary `Cancel` button, `whitespace-pre-line` message, destructive red-700/dark red-800 or primary confirm) and replaced all 9 native calls across three per-file logic-exception commits (`c023177`, `becb827`, `70f14d7`). Zero `confirm(` or `alert(` calls remain in `app/` or `components/`.
- Details:
  - `ClearLocalDataButton` dropped the post-clear success `alert` because `window.location.reload()` runs on the next line.
  - Dashboard status-update failure (`DashboardClient.tsx`) and Settings resume/export errors (`SettingsClient.tsx`, `ClearLocalDataButton.tsx`) render inline `role="status"` lines in `text-red-700 dark:text-red-400`.
  - `SettingsClient.tsx` model block (`isBlocked` through `isCurrentlyActiveFallback`, 32 lines) stayed byte-identical to `main` (`E8A6779E3CC2452051DB576A895F373DAD81E5245E745F10F19B1E24B25946BD`). The prelude changed by design (`B033094DB83BDE62F1364D3792A600B05399E333BFF2683859C99542CA5A6CCB` main lines 28–514 to `EBD2066C705782E77741CEE0AF6DF18568BE839F2EA2E1CC7E84B985B67A1EE5` branch lines 29–530; first-`return` slice `0DCE2C7B...` lines 28–162 to `38FA2DFC...` lines 29–173).
- Testing trade-off: Vitest runs in `node` environment with no DOM test setup, so no unit tests were added for dialog flows, and authenticated Settings/Dashboard failure paths were not runtime-tested. Covered instead via `tsc`, `eslint`, `dead-class-scan`, `contrast.mjs`, and the pending owner device checklist.

## [2026-12-01] Modals and states (Session 35) - UnsavedChangesModal exceptions landed in restyle commit
- Context: `UnsavedChangesModal` (`218e5a9`) included owner-approved behavior exceptions (Esc cancel, backdrop click cancel, autofocus on `"Stay on page"`).
- Decision / Deviation: Those exceptions landed directly in the restyle commit `218e5a9` without unit tests rather than in a separate logic commit. Kept as-is per the no-history-rewrite rule; `fa9023c` added `px-4 rounded-ledger` to `"Stay on page"` (`Button` primitive has no default padding or radius).

## [2026-12-01] Modals and states (Session 35) - Cookie banner, bottom-right placement, and legal footer clearance
- Decision: Restyled `CookieConsentBanner` (`fc8c748`) and placed it bottom-right on `sm:` (`z-40`, `sm:bottom-4 sm:right-4 sm:max-w-[560px]`, `8288538`). Raised `app/(legal)/layout.tsx` footer bottom padding from `pb-24` to `pb-40 sm:pb-44` (`5d51b0c`) after Playwright measured the 96px clearance overlapping the last footer link on mobile.
- Measured result & accepted trade-off: On `/terms` and `/privacy`, signed gap (`banner top - last footer link bottom`) is `+22.4px` at 390px and `+21.2px` at 768px/1280px, and `aside.right = viewport.width - 16` at `sm` and up. Accepted: after dismissing the banner, the legal footer retains the extra bottom blank space.

## [2026-12-01] Modals and states (Session 35) - Root not-found, error boundary, and Settings skeleton
- Decision: Added `app/not-found.tsx` (`7118cc5`) and client `app/error.tsx` (`133fcc3`). `error.tsx` logs via `console.error`, renders optional `error.digest` as `"Reference: ..."`, and never renders `error.message` or data-safety claims. `app/global-error.tsx` is deferred.
- Note: `middleware.ts` redirects unauthenticated unknown URLs to `/login`, so the 404 card is only seen when signed in or on a public route.
- Settings skeleton (`app/(protected)/settings/loading.tsx`): updated from 4 to 6 panels (`efd79a9`) to match the 6 sections in `SettingsClient.tsx`, followed by `4ce52c1` to restore LF line endings.

## [2026-12-02] Session 35 close: SettingsClient prelude hash method
- Method: `BlockHash` from the line matching `^export default function SettingsClient` through the first line matching `^  return \(` inclusive.
- Measured values: pre-Session 35 `main` (`4995bc7`, lines 28–514) = `B033094DB83BDE62F1364D3792A600B05399E333BFF2683859C99542CA5A6CCB`; `redesign/modals-states` (`70f14d7` / merged `d66716f`, lines 29–530) = `EBD2066C705782E77741CEE0AF6DF18568BE839F2EA2E1CC7E84B985B67A1EE5`.
- Non-comparability note: This span includes the `return (` line itself and is not comparable by line count to the Session 32 baseline (`486` lines, SHA-256 `be599c916defe9472b4d069a44939c806c737ed754bc9dc3c52a40c482f38c29`), which stopped before `return (`. Future gates compare `main` against the branch using the same patterns.

## [2026-12-02] handle_new_user search_path pin and trigger recorded (issue #3)
- Context: `public.handle_new_user()` and its trigger `on_auth_user_created` on `auth.users` existed only in the live Supabase database, were missing from `supabase/migrations/`, and had an unpinned `search_path` flagged by the Supabase advisor.
- Decision:
  - Added single migration `supabase/migrations/20261202000000_pin_handle_new_user_search_path.sql` using `CREATE OR REPLACE FUNCTION public.handle_new_user()` with `SET search_path = ''`, leaving the function body (`INSERT INTO public.users (id, email) VALUES (new.id, new.email); RETURN new;`), owner, and ACL unchanged.
  - Recorded the trigger via a guarded `DO $do$` block checking `pg_trigger` (`tgname = 'on_auth_user_created'`, `tgrelid = 'auth.users'::regclass`, `NOT tgisinternal`) before running `CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user()`.
  - Accepted trade-off: ACL still grants `EXECUTE` to `PUBLIC`, `anon`, and `authenticated`; revoking `EXECUTE` is deferred to its own decision after issue #2 and must be verified against `supabase_auth_admin` firing.
- Reasoning: Using `CREATE OR REPLACE` avoids dropping a live trigger dependency, and the guarded `DO` block is a safe no-op on the live database (where the trigger already exists) while ensuring a fresh database gets the trigger.
- Verification (owner applied manually in Supabase SQL editor): live `proconfig = search_path=""`, ACL identical (`PUBLIC`, `anon`, `authenticated`, `service_role`, `postgres`), trigger enabled, and synthetic insert into `auth.users` produced `rows=1` in `public.users`, rolled back with `leftover 0`.

## [2026-12-02] search_path pinned on remaining 7 public functions (issue #2)
- Context: 7 public functions with unpinned `search_path` (`block_model`, `increment_model_usage`, `decrement_free_ai_uses`, `record_exhaustion_event`, `set_updated_at`, `protect_free_ai_uses`, `redeem_reengagement_token`) were flagged by the Supabase advisor; live check showed `proconfig` `null` for all 7, and `pg_cron` is not installed.
- Decision:
  - Single migration `supabase/migrations/20261202000001_pin_search_path_remaining_functions.sql` setting `search_path = ''` (matching issue #3, rather than `public` or `pg_catalog, public`).
  - Five functions that reference tables (`block_model`, `increment_model_usage`, `decrement_free_ai_uses`, `record_exhaustion_event`, `redeem_reengagement_token`) were redefined with `CREATE OR REPLACE FUNCTION` and schema-qualified `public.*` table names, with bodies otherwise unchanged.
  - `set_updated_at` and `protect_free_ai_uses` (bodies use only `NEW`, `OLD`, `NOW()`, and `current_setting`) were pinned with `ALTER FUNCTION ... SET search_path = ''`.
  - Owners and ACLs were left unchanged. In `increment_model_usage`, the `ON CONFLICT (model_name, date) DO UPDATE SET request_count = ai_model_usage.request_count + 1` reference remains valid because the `INSERT INTO public.ai_model_usage` target keeps its table name as the reference name.
- Accepted trade-offs: ACLs remain untouched (`PUBLIC`/`anon`/`authenticated` can still execute `handle_new_user`, `set_updated_at`, `protect_free_ai_uses`, and `redeem_reengagement_token`); revokes and the issue #4 validation review of `redeem_reengagement_token` are separate decisions.
- Verification (owner applied manually in Supabase SQL editor): live `proconfig = search_path=""` for all 7 functions, `prosecdef` and ACLs identical to before; synthetic rollback test output: `block1=true block2=false inc=2 exh_noerror=false protect_reverted=5 decrement=4 redeem1=success redeem2=already_used status=snoozed updated_at_set=true`, leftover `users_left=0 usage_left=0`.

## [2026-12-02] EXECUTE revoked on trigger functions
- Context: Three trigger functions (`handle_new_user`, `set_updated_at`, `protect_free_ai_uses`) were executable by `PUBLIC`, `anon`, and `authenticated`.
- Decision: Revoke `EXECUTE` on `handle_new_user()`, `set_updated_at()`, and `protect_free_ai_uses()` from `PUBLIC`, `anon`, and `authenticated`, and explicitly grant `EXECUTE` on `handle_new_user()` to `supabase_auth_admin` (`supabase/migrations/20261202000002_revoke_execute_trigger_functions.sql`).
- Verification: Owner applied manually in the Supabase SQL editor. A dry-run in a rolled-back transaction proved authenticated updates on `applications` and `profiles` still fire `set_updated_at` and the `protect_free_ai_uses` revert after the revokes (`app_update_rows=1 updated_at_set=true profile_update_rows=1 free_uses=5`). Signup via `supabase_auth_admin` could not be tested in the SQL editor (`permission denied to set role`); owner verified a real production signup with a throwaway email afterwards (result as stated by owner: PASS).
- Accepted trade-off: Default privileges remain unchanged (issue #15 open). A 2-statement draft (leaving `handle_new_user` untouched) was prepared first, but the live ACL showed the 4-statement version was what ran, so the repo file was reconciled to the live state before commit.

## [2026-12-04] redeem_reengagement_token review (issue #4, Session 37) - findings and plan
- Context: read-only Step 0 of /api/reengagement, redeem_reengagement_token and action_tokens. Live function body equals migration 20261202000001 (owner SQL Q1). Owner live curl returned 401 JSON for /api/reengagement.
- Findings: F1 /api/reengagement is not in middleware isPublicRoute, so logged-out clicks get 401 (live curl); 15 tokens exist and none was ever consumed (Q9), consistent with unusable links but also with unclicked. F2 GET changes state, so mail scanners or prefetch could consume tokens. F3 anon/authenticated hold all table privileges on action_tokens (Q8) and TRUNCATE on all 10 public tables (Q13, TRUNCATE only); RLS with no policy blocks API reads and writes and PostgREST exposes no truncate, so low severity. F4 no UUID or action validation in the route (the non-UUID-to-500 behavior is UNVERIFIED). F5 an unknown action_type would be marked consumed before the ELSE branch; unreachable because the only insert site writes three fixed types.
- Checked and fine: redemption is atomic (SELECT ... FOR UPDATE inside the function transaction); user_id comes only from the token row; 7-day expiry is checked inside the RPC; links are built from env, no redirects; token PK is gen_random_uuid().
- Decision (owner approved defaults): M1 migration REVOKE ALL on action_tokens from PUBLIC, anon, authenticated (owner applied manually on 2026-12-04; verified); R1 add /api/reengagement to isPublicRoute; R2/R3 validate token as UUID and action against an allowlist, GET renders a confirm page and never calls the RPC, POST redeems. R1 and R3 ship together. RPC body unchanged; RPC EXECUTE grant to PUBLIC/anon/authenticated stays by design.
- Accepted/out of scope: no rate limiting (122-bit tokens, 7-day expiry; Vercel WAF settings not visible in the repo); no token cleanup (15 rows, cascade on user delete; backlog); other tables' grants go to #15 and #23.
- Schema change: privilege change only on action_tokens, applied manually by owner.

## [2026-12-04] Re-engagement link flow implementation (issue #4, Session 37)
- Context: Implementation of the Session 37 plan on branch `fix/reengagement-link-flow` (`63343c8`, `e2a631c`, `27bd3ca`, `1536671`).
- Decision:
  - `GET /api/reengagement` is read-only (renders a confirm form) and `POST /api/reengagement` redeems the token, because mail scanners and link prefetch can fetch `GET` links.
  - Params are validated before the RPC (`token` as UUID, `action` against `'found_job' | 'still_looking' | 'snooze'`), with `token` lowercased; invalid params return 400 with the existing `"Expired"` / `"This link has expired or is invalid."` copy (no distinction between bad UUID and unknown token).
  - Security headers (`Content-Type: text/html; charset=utf-8`, `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, `X-Robots-Tag: noindex`, `Content-Security-Policy: frame-ancestors 'none'`) are set on every response.
  - `middleware.ts` adds `/api/reengagement` to `isPublicRoute` as an exact match (no `startsWith`), so `/api/reengagementx` and `/api/reengagement/x` stay 401.
  - Email links in `app/api/cron/reminders/route.ts` and the `redeem_reengagement_token` RPC body are unchanged; the RPC `EXECUTE` grant to `PUBLIC`/`anon`/`authenticated` stays by design.
  - Client-role table privileges on `public.action_tokens` are revoked (`service_role` and `postgres` keep all; redemption runs as `SECURITY DEFINER`).
- Accepted trade-offs: No rate limiting, no token cleanup, no CSRF token on the `POST` (the confirm click requires possession of the token, and the action is low impact); other tables' grants remain under `#15` and `#23`.
- Rollback: Revert the merge and re-grant on `action_tokens` using the commented rollback line in `supabase/migrations/20261204000000_revoke_action_tokens_client_privileges.sql`.

## [2026-12-05] Client table grants and default privileges (issues #15, #23)
- Context: `anon` and `authenticated` held `ALL` table privileges on 9 public tables (`applications`, `profiles`, `resumes`, `user_api_keys`, `ai_model_usage`, `interview_stages`, `users`, `system_events`, `system_alerts_state`), and `postgres` default privileges in `public` granted `ALL` on new tables/sequences and `EXECUTE` on new functions to `anon`/`authenticated`. Meanwhile, `docs/schema.md` and `docs/architecture.md` described `system_events`, `system_alerts_state`, and `action_tokens` as having "deny-all policies" when they actually have RLS enabled with no policies.
- Decision:
  - **M1 (`supabase/migrations/20261205000000_revoke_client_table_grants.sql`)**: `REVOKE ALL` on the 9 public tables from `anon, authenticated`, then `GRANT SELECT, INSERT, UPDATE, DELETE` on `applications`, `resumes`, `user_api_keys` to `authenticated`; `GRANT SELECT, INSERT, UPDATE` on `profiles` to `authenticated`; `GRANT SELECT` on `ai_model_usage`, `interview_stages` to `authenticated`; nothing to `anon` or on `users`, `system_events`, `system_alerts_state`.
  - **M2 (`supabase/migrations/20261205000001_revoke_default_privileges_postgres.sql`)**: `ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES | SEQUENCES | FUNCTIONS FROM anon, authenticated`.
  - **M3 (Option B — docs fix instead of policies)**: Updated `docs/schema.md` and `docs/architecture.md` to accurately document RLS-enabled-with-no-policy (rather than adding redundant deny-all policies) and added the `Grants on New Objects` standing rule to `AGENTS.md`.
- Accepted trade-offs:
  - `supabase_admin` default ACLs in `public` still grant `ALL` on tables/sequences and `EXECUTE` on functions to `anon`/`authenticated`; `ALTER DEFAULT PRIVILEGES` returned `42501 permission denied` from the SQL editor and is accepted (only Supabase-internal tooling creates objects as `supabase_admin`).
  - `authenticated` `SELECT` on `ai_model_usage` is unused by the app (Session 38 read-only call inventory confirmed `ai_model_usage` is read by service-role code only) and is kept to match the existing policy.
  - No deny-all policies added on `users`, `interview_stages`, `system_events`, `system_alerts_state`, `action_tokens` (RLS on with no policy + revoked grants already blocks client access).
  - `{public}`-role RLS policies remain inert where underlying table grants are revoked.
  - Dropping dormant `interview_stages` (`0 rows`, owner query 2026-12-05) is deferred to `#13`.
- Verification:
  - Owner-run live queries (2026-12-05): verified `anon` has no privileges on any public table/view; `authenticated` matches the matrix above; `service_role` unchanged; RLS enabled (not forced) on all 10 public tables; policies only on `ai_model_usage`, `applications`, `profiles`, `resumes`, `user_api_keys`; no column ACLs or public sequences; `interview_stages` has 0 rows; `postgres` default ACLs in `public` no longer grant to `anon`/`authenticated`.
  - Session 38 read-only call inventory: confirmed no browser or `anon` table call touches `ai_model_usage` or `interview_stages`, and `lib/ai/byok.ts` uses the cookie client (`app/api/extract/route.ts:62,91`; `app/api/match/route.ts:68` UNVERIFIED in that step's blocks, only `supabase` binding is `:28`).
  - M1 was applied before the migration file was saved and without a rolled-back test; the file was reconciled afterwards against live-state queries (owner-reported SQL identical).
  - Smoke test: local build on `localhost:3000` against the live database with a throwaway user, owner-reported pass, itemised checklist not recorded (UNVERIFIED); production deployment not exercised (app code unchanged).
- Rollback: `GRANT ALL` on the 9 tables to `anon, authenticated`; matching `ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES | SEQUENCES | FUNCTIONS TO anon, authenticated`.

## [2026-12-06] interview_stages dropped (issue #13)
- Context: `public.interview_stages` has 0 rows (owner query); RLS is enabled with no policy, so the settings export embed returned empty; no app writer exists, and there is no incoming FK, view, function, or trigger referencing it (owner query 2026-12-06).
- Decision: Option A — remove the `interview_stages(*)` embed in `app/(protected)/settings/page.tsx` and the `all_interview_stages` flattening in `app/(protected)/settings/SettingsClient.tsx` `handleExportData` (commit `d720543`), then drop the table via `supabase/migrations/20261206000000_drop_interview_stages.sql` (non-empty guard, no `CASCADE`; migration pending apply).
- Consequence: The `all_interview_stages` export column is removed from CSV/JSON/XLSX; it was always empty. This amends the `2026-08-19` Data Export Formatting entry, which is not edited.
- Grant state after (once applied; migration pending apply): relation gone, no ACL, nothing for `anon` or `authenticated`; no new object, no new grants; the remaining 9 public tables' ACLs unchanged.
- Ordering: Code deploys before the SQL runs.
- Accepted/out of scope: `README.md` row and `docs/schema.md` / `docs/architecture.md` counts updated in a follow-up after apply; a future multi-round interview feature needs a new table under the `Grants on New Objects` rule.
- Rollback: Recreate the table per `supabase/migrations/0001_init.sql` lines 52–58 with RLS enabled, `REVOKE ALL` from `anon, authenticated`, `GRANT SELECT` to `authenticated`, then revert the merge.

## [2026-12-06] interview_stages drop applied (issue #13)
- Apply: `supabase/migrations/20261206000000_drop_interview_stages.sql` applied by owner via the Supabase SQL editor on 2026-12-06 after merge `2aec675` and deploy.
- Verification (owner-run live queries, 2026-12-06): before apply `rows_now=0`, relation present, 10 base tables in `public`; after apply `to_regclass` `null`, 9 base tables; privilege matrix for the remaining 9 tables identical to the 2026-12-05 matrix (`anon` none; `authenticated` CRUD on `applications`, `resumes`, `user_api_keys`; `SELECT`/`INSERT`/`UPDATE` on `profiles`; `SELECT` on `ai_model_usage`; none on `users`, `system_events`, `system_alerts_state`, `action_tokens`; `v_reengagement_candidates` was not part of the matrix query). Production export check on a synthetic throwaway user after deploy: CSV, JSON, and XLSX downloaded with no `all_interview_stages` column (owner-reported with pasted exports).

## [2026-12-06] Auth config review (issue #5)
- Context: Review of Supabase Auth configuration and leaked password protection / password signups for issue #5 (Session 39, 2026-12-06).
- Findings:
  - Repo inventory (HEAD `2c5e627`): app uses only `supabase.auth.signInWithOtp` (`login` `shouldCreateUser: false`, `signup` `shouldCreateUser: true`), `exchangeCodeForSession` in `app/auth/callback/route.ts`, `getUser` in `middleware.ts`, and `auth.admin.deleteUser` in `app/api/account/delete/route.ts`. No `signInWithPassword`, `signUp(`, `signInWithOAuth`, `signInAnonymously`, `resetPasswordForEmail`, `updateUser`, or `verifyOtp` anywhere.
  - `supabase/config.toml` is the local CLI config only and does not describe hosted Auth (local: `enable_confirmations = false`, `email_sent = 2`, `minimum_password_length = 6`).
  - Hosted dashboard (owner-reported): Email provider only; sign-ups allowed; Confirm email on; magic links and email OTP enabled (dashboard note: passwords not affected); anonymous sign-ins off; CAPTCHA off; custom SMTP `uppend.noreply@gmail.com`; plan Free; Site URL `https://mkro-uppend.vercel.app`; Redirect URLs only `http://localhost:3000/**`; OTP expiry 3600; email rate limit 30/hour; per-user email interval 60 s; no other providers.
  - Conclusion: "magic-link only" is a UI fact, not a server restriction; the password signup endpoint is open to the anon key but yields an unconfirmed user with no session.
  - Leaked password protection (owner-reported): enabling returned `"Failed to update auth configuration: Configuring leaked password protection via HaveIBeenPwned.org is available on Pro Plans and up."` Remains disabled; Security Advisor warning `auth_leaked_password_protection` remains (observed 2026-12-06T13:24:38Z). Resolves the 2026-10-09 UNVERIFIED about plan availability.
  - Follow-up candidates (not part of #5, no issue numbers): `/auth/callback` builds its redirect from an unvalidated `next` and an unencoded `intent`; `/login` shows "No account found" (account enumeration); Redirect URLs list has only `http://localhost:3000/**` (production relies on Site URL).
- Decision: Dashboard hardening only (owner-made, owner-reported, persisted after reload): minimum password length `6` → `12`, and password requirements blank → lower, upper, letters, digits, and symbols. No `before-user-created` hook, no CAPTCHA, and no code change.
- Rejected/deferred: `before-user-created` hook and CAPTCHA deferred/not implemented.
- Accepted trade-offs:
  - Leaked password protection remains disabled and Security Advisor warning `auth_leaked_password_protection` accepted while on the Free plan.
  - Residual: spam unconfirmed signups can consume the shared 30/hour email limit and the Gmail ~500/day cap (already documented).
  - Security Advisor (owner-pasted): 0 errors, 3 warnings (`redeem_reengagement_token` executable by `anon` and `authenticated`, intentional per 2026-12-04; leaked password protection), 4 INFO `rls_enabled_no_policy` (`action_tokens`, `system_alerts_state`, `system_events`, `users`; documented, accepted); `interview_stages` no longer listed.
- Verification:
  - Repo-verified (agent Step 0, HEAD `2c5e627`): code and `supabase/config.toml` auth usage inventory above.
  - Owner-reported: hosted dashboard settings, hardening persistence after reload, HaveIBeenPwned plan error, Security Advisor output, and production synthetic test (throwaway addresses, users deleted by owner): `POST /auth/v1/signup` with email+password and the public anon key returned 200, created an unconfirmed user, no session, empty `email_confirmed_at` (19-char password with symbols accepted); after confirming the same address through the app magic link, `POST /auth/v1/token?grant_type=password` with the signup password returned 400 `invalid_credentials` (all variables verified set; one valid run; reason not verified; order magic-link-first-then-password-signup not tested; two earlier runs invalid and not evidence: 400 with no body captured, and STATUS 0 with empty variables).
- Rollback: Set minimum password length back to `6` and clear password requirements in the Supabase dashboard.

## [2026-12-07] Gemini chain refresh (issue #6)
- Context: Google deprecations page (owner-pasted 2026-12-07) lists gemini-3.5-flash as no longer selectable in AI Studio with API requests auto-routed to gemini-3.6-flash (shutdown N/A); gemini-3-flash-preview deprecated, no shutdown date, replacement gemini-3.6-flash; gemini-3.1-flash-lite-preview under Deprecated models with shutdown May 25, 2026 (replacement gemini-3.1-flash-lite); gemini-3.1-flash-lite shutdown May 7, 2027 (replacement gemini-3.5-flash-lite).
- Evidence (owner-run, non-production key, synthetic prompts, 2026-12-07): models list includes all chain IDs, gemini-3.1-flash-lite, gemini-3.5-flash-lite and gemini-4-hydrogen. Plain generateContent: gemini-3.5-flash 503 (empty body), gemini-3-flash-preview 200, gemini-3.1-flash-lite-preview 200, gemini-3.1-flash-lite 200, gemini-4-hydrogen 503 (empty body). Structured-output probe with an approximation schema (not the real JobExtractionSchema): gemini-3.1-flash-lite, gemini-3.5-flash-lite and gemini-3-flash-preview returned 200 with parsed JSON and all six keys; gemini-3.5-flash returned 503 again. Owner-run read-only SQL: no ai_model_usage row with a future blocked_until and no 30-day block; profiles.preferred_model counts: gemini-3.5-flash 1, gemini-3-flash-preview 1, null 1 (none on the replaced ID); only 3 operator exhaustion emails (2026-09-29/30) and no deprecation alert. AI Studio showed no usage or limit data.
- Decision: replace chain position 3 gemini-3.1-flash-lite-preview with GA gemini-3.1-flash-lite in lib/ai/models.ts (config only). dailyLimit values unchanged and UNVERIFIED. /api/extract, /api/match, provider code and parseProviderError untouched. Schema change: none.
- Accepted/out of scope: gemini-3.5-flash 503 observed on 2 probes, cause not established (TEMPORARY_PROVIDER, the chain falls through); pinning gemini-3.6-flash as primary; adding gemini-4-hydrogen (needs its own structured-output, thinking-level and timeout test); verifying dailyLimit against Google limits; scratch/run-tests.ts still lists the old ID (not run, not part of the app); gemini-3.1-flash-lite shuts down 2027-05-07 and needs another swap before then.
- Rollback: revert the merge. No DB or migration change.

## [2026-12-07] Gemini chain refresh (issue #6) - merge and probe record
- Merge & gate (owner-reported): Merge `a0e0e0c` (parents `6b5c0c4` and `76fae89`) of branch `chore/gemini-chain-refresh-6` (commits `e926f16` and `76fae89`) pushed `6b5c0c4..a0e0e0c` to `origin/main`; issue `#6` closed by owner with the merge hash in the comment and project Status set to Done (`gh issue view` output pasted by owner). Owner-terminal gate on branch tip `76fae89` and post-merge gate on `main` `a0e0e0c` before push: `git diff --check` clean, `tsc` exit 0, 13 test files / 152 tests passed, build exit 0, EOL `i/lf w/lf` on all 8 files, no changes under `app/`, `lib/ai/provider.ts`, `lib/ai/providers.ts`, `supabase/`, `package.json`, `package-lock.json`, `scratch/`; after push `main = origin/main = a0e0e0ca25bdc56db3dd0baa330fc310df2c3e80`.
- Real-schema probe (owner-run 2026-12-07, non-production key, synthetic posting, real `geminiSchema` from `app/api/extract/route.ts` lines 13-41 plus the real `systemInstruction1` base text, WITHOUT `isolationDirective` and `oneShotExample`, posting wrapped in `<job_data>`): `gemini-3.1-flash-lite`, `gemini-3-flash-preview`, and `gemini-3.5-flash` each returned 200, `finishReason` STOP, parsed JSON with all 12 keys, `salary_min` 45000 and `salary_max` 60000 as numbers, `tech_stack` 7 items with `C#`, `C`, and `C++` split, `currency` `PHP`, confidence high/high. Exact-production-request probe not run.
- `gemini-3.5-flash` 503-then-200 observation: `gemini-3.5-flash` had returned 503 (empty body) on two earlier owner probes (plain and approximation schema) and 200 on this third; cause of the 503s not established (intermittent).
- Correction: the earlier 2026-12-07 entry says the real-schema probe was not run and that `gemini-3.5-flash` returned 503 on 2 probes; the probe was later run and the outcome is above. The earlier "no deprecation of `gemini-3.5-flash` found" reading from an older Google snapshot was superseded by the owner-pasted current page (deprecated, auto-routed to `gemini-3.6-flash`, no shutdown; `gemini-4-hydrogen` released 2026-11-12, no shutdown announced).
- Accepted/out of scope: pinning `gemini-3.6-flash` as primary; adding `gemini-4-hydrogen` (needs its own structured-output, thinking-level, and timeout test); verifying `dailyLimit` values (unchanged and UNVERIFIED; AI Studio showed no usage or limit data); swapping `gemini-3.1-flash-lite` before its 2027-05-07 shutdown (replacement `gemini-3.5-flash-lite`); `scratch/run-tests.ts` (tracked, lines 103 and 152, still lists `gemini-3.1-flash-lite-preview`, not run, not part of the app); `salary_range` docs drift (`docs/prompts.md:27`, `docs/prompts.md:43`, `docs/schema.md:41`).
- Rollback: revert merge `a0e0e0c`. No DB change.
- Correction (same day): the `salary_range` docs drift is `docs/prompts.md:27` and `docs/prompts.md:43` only; `docs/schema.md:41` is the `applications.salary_range` DB column (schema.md lists no `salary_min` or `salary_max` columns), and the earlier mention of `docs/schema.md:41` and of `README.md` as drift was wrong (planning-chat error; the Step 0 grep found no literal `salary_range` in README or project_overview).

## [2026-12-07] prompts.md extraction section is a verbatim snapshot of the route
- Context: `docs/prompts.md` still showed a single `salary_range`, no isolation directive, no `<job_data>` tags in the example, and no `extraction_confidence`; the planning chat had first described the drift as `salary_range` only.
- Decision: Section 1 of `docs/prompts.md` now holds the exact text of the route constants `isolationDirective`, `oneShotExample`, `systemInstruction1`, and `systemInstruction2`, plus the `wrappedJobDescription` shape from `app/api/extract/route.ts`. Section 2 (match) is untouched and unverified.
- Verification method: PowerShell containment check of each route string in `docs/prompts.md` and a mojibake character count; results recorded after the owner-terminal run.
- Accepted/out of scope: Section 2 match prompts; a CI check that keeps the snapshot in sync is not built.
- Rollback: Revert the merge; docs only. Schema change: none.

## [2026-12-07] prompts.md matching section synced; extraction sync merge record
- Context: section 2 of `docs/prompts.md` lacked the isolation directive and showed the payload as `--- JOB DESCRIPTION ---` / `--- CANDIDATE RESUME ---` while `app/api/match/route.ts` sends `<job_data>` and `<resume_data>` tags; its system instruction body already matched.
- Decision: section 2 now holds the isolation directive and the real payload shape; the system instruction block was left unchanged; section 1 and the header untouched; schema fields of `geminiMatchSchema` are not documented in `prompts.md`, same as for extraction.
- Verification method: PowerShell containment check of each route string in `docs/prompts.md` and a mojibake count; results recorded after the owner-terminal run.
- Record of the previous sync (owner-reported): merge `0ffd809d86a8d6a99b22d72c8428ab31f58945ad`, parents `1937a85` and `e60cc57`, pushed `1937a85..0ffd809` to `origin/main`; post-merge checks on `main`: `ancestor_exit=0`, `check_exit=0`, five docs files `i/lf w/lf`, containment `found=True,True,True,True` and `contains=True,True,True,True`, `mojibake_a_circumflex=0`, `salary_range_present=False`, no change under `app/`, `lib/`, `tests/`, `supabase/`, `package.json`, `package-lock.json`, `scratch/`, `README.md`, `AGENTS.md`; after push `main = origin/main = 0ffd809d86a8d6a99b22d72c8428ab31f58945ad`.
- Accepted/out of scope: schema-field documentation, a CI snapshot check.
- Rollback: revert the merge; docs only. Schema change: none.

## [2026-12-07] Auth follow-ups filed (#52, #53, #54); matching-prompt merge record
- Issues: `#52` "Auth: /auth/callback builds its redirect from an unvalidated next and an unencoded intent", `#53` "Auth: /login shows No account found (account enumeration)", `#54` "Auth: Supabase Redirect URLs list has only http://localhost:3000/** (production relies on Site URL)" — all three owner-created (origin: closed review `#5`), source: owner-pasted `gh issue list` (updated "about 6 hours ago"; labels column empty; milestone and project not shown by that command, UNVERIFIED).
- Record of the matching-prompt sync merge (owner-reported): merge `23b6f11fcbf024c09afbcffc78037e0a0ef80805` of branch `docs/fix-prompts-match`, parents `0ffd809` and `ac7e877` (commits `21d9a58` and `ac7e877`), pushed `0ffd809..23b6f11` to `origin/main`; post-merge checks on `main`: `ancestor_exit=0`, `check_exit=0`, branch-to-main diff empty, five docs files `i/lf w/lf`, containment `found=True,True,True,True,True,True,True` and `contains=True,True,True,True,True,True,True` (extraction directive, example, instruction1, instruction2; match directive, instruction, prompt), `mojibake_a_circumflex=0`, `salary_range_present=False`, `old_payload_present=False`, no change under `app/`, `lib/`, `tests/`, `supabase/`, `package.json`, `package-lock.json`, `scratch/`, `README.md`, `AGENTS.md`, clean tree; after push `main = origin/main = 23b6f11fcbf024c09afbcffc78037e0a0ef80805`.
- Accepted/out of scope: no code or dashboard change here; the issues need their own plans; labels, milestone, project UNVERIFIED.
- Rollback: docs only, revert the merge. Schema change: none.

## [2026-12-07] /auth/callback redirect hardening (issue #52)
- Context: Step 0 inventory (read-only, owner-pasted, HEAD `3c22238`): `app/auth/callback/route.ts` built the redirect as `${origin}${next}` from an unvalidated `next` query parameter (default `/migrate`) and an unencoded `intent` (`/migrate?intent=${intent}`); the app never sends `next` (only `intent` via `emailRedirectTo` in login and signup pages); `/migrate` only checks `intent === 'signup'`; the redirect base is `new URL(request.url).origin` with no forwarded-host use; there was no test for the callback; hosted Supabase Site URL `https://mkro-uppend.vercel.app` and Redirect URLs `http://localhost:3000/**` (owner-reported, unchanged, issue `#54`). Exploit forms (`@evil.com`, `.evil.com` host takeover via the origin prefix) are inferred from URL parsing rules and were not tested (UNVERIFIED); whether PKCE makes a stolen link unusable in a victim's browser is UNVERIFIED and is not relied on.
- Decision: `next` is ignored entirely; `intent` is allowlisted to `login` and `signup` via `lib/utils/auth-redirect.ts`; the target is one of `/migrate`, `/migrate?intent=login`, `/migrate?intent=signup`; the dead `isLocalEnv` branch is collapsed; error redirects unchanged.
- Behavior change: `?next=/dashboard` is no longer honored; the app never sent it; magic links already sent carry only `intent` and keep working.
- Rejected alternatives: validating `next` as a same-origin path: rejected because a parser can be wrong and nothing uses `next`; also a fixed env-based site URL: rejected as extra configuration for no demonstrated gap.
- Accepted/out of scope: the `/login?message=` content-spoofing candidate is not part of `#52` and needs a read-only check of how `login/page.tsx` renders it; middleware `startsWith('/auth/callback')` matches `/auth/callbackxyz` (404 only); redirect base trusts the request origin (Vercel host handling UNVERIFIED); `#54` Redirect URLs dashboard change is separate and owner-made; no production check recorded yet.
- Verification method: helper table tests, route tests with a mocked Supabase client, `tsc`, full suite, scoped ESLint against `main`, build; owner production check after deploy: one real login link, one real signup link, and `/auth/callback?code=invalid&next=@evil.com` must land on this host's `/login` with a message; results recorded after the owner-terminal run.
- Rollback: revert the merge; no DB or dashboard change. Schema change: none.

## [2026-12-08] /auth/callback #52 production verification
- Merge & deployment: merge `92dd8403dc0ee5ad49b7b88255c57b1c48b6757e` (parents `3c22238`, `6d31cda`), pushed to `origin/main` (owner terminal shows `main`, `origin/main`, `origin/HEAD` at `92dd840` with no ahead/behind; push command output itself UNVERIFIED); Vercel deployment commit hash `92dd8403dc0ee5ad49b7b88255c57b1c48b6757e` (owner-reported from Vercel dashboard).
- Verified: owner-run `curl` on 2026-12-08 ~01:52 UTC against `https://mkro-uppend.vercel.app/auth/callback` for (a) `?code=invalid&next=@evil.com` and (b) `?code=invalid&next=//evil.com&intent=login%26x%3D1` each returned `307` with `Location: https://mkro-uppend.vercel.app/login?message=<raw Supabase PKCE error text>` and `X-Matched-Path: /auth/callback` (`next` ignored on error path). Owner-captured HAR (2026-12-07 ~21:07-21:12 UTC, Edge on Android, throwaway account) showed `signInWithOtp` POSTs carrying `redirect_to=https://mkro-uppend.vercel.app/auth/callback?intent=signup` (`create_user` true) and `?intent=login` (`create_user` false), both HTTP 200 (first signup attempt failed `ERR_NAME_NOT_RESOLVED`, network), and `POST /api/account/delete` (200) followed by client `signOut` returning 403 `user_not_found` (expected after deletion).
- Not verified (UNVERIFIED): the `/auth/callback` response `Location` headers for the success path were not captured in the HAR, so success redirects `/migrate?intent=signup` and `/migrate?intent=login` remain UNVERIFIED in production (covered by `tests/auth-callback-route.test.ts`, 13 cases); that the HAR session ran against `92dd840` is UNVERIFIED; the push command output itself was not pasted (UNVERIFIED).
- Follow-up candidates (not part of `#52`, unfiled): (a) `/login` renders any `?message=` text as-is and `/auth/callback` passes Supabase's raw `error.message` into it (content-spoofing candidate, raw provider text shown to users; React renders it as text, no XSS observed); proposed fix is a fixed allowlist of keys with user-facing copy defined in `/login`; (b) client `signOut` after a successful `POST /api/account/delete` returns 403 `user_not_found` (cosmetic, console only).
- Rollback: revert merge `92dd840`; no DB or dashboard change. Schema change: none.

## [2026-12-08] Vercel function region (issue #56)
- Context: Functions default to `iad1` (owner-reported dashboard value), Supabase is hosted in `ap-northeast-1` (owner-reported), and the user is in the Philippines. Per Vercel docs, the Hobby plan allows a single function region, configurable in the dashboard or via `vercel.json` `regions`, applied on the next deploy.
- Decision: Set `"regions": ["hnd1"]` in `vercel.json`, tracked in git.
- Baseline (owner-reported, DevTools, cache disabled, 2026-12-08):
  - `/settings` document TTFB: `914.62 ms`, `461.42 ms`, `693.75 ms`
  - `/api/models` wait: `3.29 s`, `2.82 s`, `2.22 s`
  - `/dashboard` document TTFB: `621.49 ms`, `881.66 ms`, `735.39 ms`
- After: PENDING (until the owner verifies the deployment).
- Note on `/api/models`: The cause of the `/api/models` wait is not established (cold start vs network hops, UNVERIFIED); the owner will capture Vercel log durations.
- Accepted/out of scope: AI provider calls now originate from `hnd1` (latency effect UNVERIFIED); if the deployment summary still shows `iad1`, the owner will toggle the dashboard setting and record before/after.
- Sensitive-file approval: Owner approved touching `middleware.ts`, auth call sites, `/api/models`, and `/api/applications` for the perf series (`#56`–`#61`), NOT `/api/extract` or `/api/match`.
- Rollback: Revert the merge and redeploy. Schema change: none.

## [2026-12-08] Vercel function region - correction (issue #56)
- Facts (owner-reported): Merge `7be6dd2` was pushed and deployed with `vercel.json` `regions: ["hnd1"]`; the deployed function region did not change (stayed `iad1`). The owner then set the region to `hnd1` in the Vercel dashboard (Project Settings > Functions, `hnd1` toggled on) and redeployed commit `7be6dd2`; owner reports the function region is now `hnd1`. Why `vercel.json` alone did not take effect: UNVERIFIED.
- Decision: The Vercel dashboard setting is the effective source of the region; `vercel.json` is retained and matches it.
- Baseline note: Both owner measurement tables were taken while functions ran in `iad1`, so the variation is run-to-run within one region:
  - `/settings` document TTFB: `914.62 ms`, `461.42 ms`, `693.75 ms` and `851.48 ms`, `489.98 ms`, `485.45 ms`
  - `/api/models` wait: `3.29 s`, `2.82 s`, `2.22 s` and `1.62 s`, `1.16 s`, `1.11 s`
  - `/dashboard` document TTFB: `621.49 ms`, `881.66 ms`, `735.39 ms` and `1.55 s`, `539.75 ms`, `1.07 s`
- Vercel log durations for `/api/models` before the change: none exist.
- After-values: PENDING owner measurement.
- Rollback: Toggle `iad1` back in the Vercel dashboard and redeploy; revert `vercel.json` only if desired.

## [2026-12-08] /new immediate redirect (issue #61)
- Context: `app/(protected)/new/page.tsx` `handleSave` waited 1.5 s via `setTimeout(() => router.push('/dashboard'), 1500)` after `createApplication` resolved, adding artificial latency after every save.
- Decision: Replace the `setTimeout` with an immediate `router.push('/dashboard')`. Keep `setIsDirty(false)`, the success `setToast`, `isSavingRef`/`isSaving` locked on success (preventing double submits until unmount), and the `catch` error branch unchanged.
- Accepted: No unit test for this change (owner-approved exception: single imperative line in a React handler; `vitest` runs in `environment: 'node'` with no pure helper to extract). The success toast may flash briefly and unmount before the user can read it.
- Unverified runtime items: `useUnsavedChangesWarning` guard interplay during immediate navigation (stale `isDirty` closure before unmount if the user taps a link or swipes Back), and new-row visibility when dashboard `sessionStorage` page/sort state is restored.
- Rollback: Revert the merge; no DB change. Schema change: none.

## [2026-12-09] #56 and #61 results
- Context: Follow-up record after merges `7be6dd2` / `f4e83a1` (`#56`, Vercel function region `hnd1` via dashboard + `vercel.json`) and `25d7080` (`#61`, `perf/new-save-redirect-61` commits `1196117`, `cec646d`, `0b0e5b9`, removing 1.5 s redirect delay on `/new`). `origin/main = main = 25d7080845c7efa6e43809f4145cc7bb72cea791` (owner terminal).
- Measurements (`#56`, owner-reported, cache disabled, 6 samples before in `iad1` vs 3 samples after in `hnd1`):

| Metric | Before (`iad1`, 6 samples) | After (`hnd1`, 3 samples) | Interpretation |
| :--- | :--- | :--- | :--- |
| `/api/models` wait | `3.29 s`, `2.82 s`, `2.22 s`, `1.62 s`, `1.16 s`, `1.11 s` | `1.04 s`, `806.89 ms`, `577.29 ms` | Improved |
| `/settings` document TTFB | `914.62`, `461.42`, `693.75`, `851.48`, `489.98`, `485.45 ms` | `735.07`, `724.45`, `501.92 ms` | Within run-to-run noise |
| `/dashboard` document TTFB | `621.49`, `881.66`, `735.39 ms`, `1.55 s`, `539.75 ms`, `1.07 s` | `710.66`, `491.97`, `705.19 ms` | Within run-to-run noise |

- `#61` production checks: Owner reports passed and felt faster; itemised checklist not recorded (`UNVERIFIED`).
- Unverified (`UNVERIFIED`): Cold start attribution, Vercel log durations, AI call latency, `#61` itemised runtime checklist, and `sessionStorage` page/sort restore behavior on `/dashboard` after save (unfiled candidate).
- Rollback: `#56`: toggle `iad1` back in the Vercel dashboard and redeploy (revert `vercel.json` only if desired). `#61`: revert merge `25d7080`. Schema change: none.

## [2026-12-09] Settings first paint (#57)
- Context: `app/(protected)/settings/page.tsx` ran four sequential awaits (`profiles`, `applications`, `resumes`, `user_api_keys`) after `getUser()`, and eagerly fetched `applications` `select('*')` on every `/settings` load solely for client-side export.
- Decision:
  - Parallelize `profiles`, `resumes`, and `user_api_keys` in one `Promise.all` after `getUser()` (`ff8af2d`).
  - Remove `applications` from the server page payload and fetch export rows lazily on click in `SettingsClient` via the browser RLS client (`select(EXPORT_FIELDS, plus raw_jd for json).eq('user_id', initialProfile.id)`), guarded by `isExporting` disabling all three export buttons (`f3c2734`).
  - Extract export row shaping into `lib/utils/export-rows.ts` (`EXPORT_FIELDS`, `buildExportRows`) with 5 unit tests in `tests/export-rows.test.ts` (`553b3ec`).
  - Owner-approved logic exceptions: the async export handler and `buildExportRows` helper with tests; Session 32 `SettingsClient` prelude hash gate (`sha256` `be599c91...`) no longer applies because the export handler moved.
  - Drop commit 4 (tri-state `hasLocalData`): `#danger` was never a shift source and no CLS was observed (`0, 0, 0`).
- Measurements (owner-reported, Vercel `4d36c23` in `hnd1`, cache disabled):

| Metric | Before (`hnd1`) | After (`hnd1`) | Interpretation |
| :--- | :--- | :--- | :--- |
| `/settings` document TTFB | `735.07`, `724.45`, `501.92 ms` (3 samples) | `766.59`, `737.64`, `694.68`, `687.51`, `489.55 ms` (5 samples) | Within run-to-run noise |
| `/settings` document transfer size | Not captured (`UNVERIFIED`) | `14.7`, `14.6`, `14.6`, `14.6`, `14.6 kB` (5 samples) | Baseline not captured |
| `/settings` CLS (layout shift observer) | Handoff `0.28` (code reading, not instrumented) | `0`, `0`, `0` (3 hard reloads, no shift sources) | Handoff `0.28` not reproduced |

- Accepted trade-offs:
  - A profile-less user still triggers two extra queries (`resumes`, `user_api_keys`) before the `!profile` redirect to `/onboarding`.
  - PostgREST's default 1000-row cap applies to the lazy export fetch, same as the old server fetch.
  - Export now requires a network round trip on click, so `"No applications to export."` appears after a fetch rather than immediately.
  - Deferred: static top-level `xlsx` import (`SettingsClient.tsx` line 10, candidate separate issue); `resumes` `select('*')` kept (owner account has 0 resumes, narrowing `extracted_text` needs a view/RPC).
- Unverified (`UNVERIFIED`): `/settings` document transfer size before `#57`; handoff CLS `0.28` cause and attribution; dynamic `xlsx` import effect on the 108 kB `/settings` route; `xlsx@0.18.5` advisory status; itemised local runtime checklist beyond exports.
- Rollback: Revert merge `4d36c23`; no DB change. Schema change: none.

## [2026-12-09] /api/models parallel queries (#58)
- Context: `app/api/models/route.ts` ran three sequential `await`s after `getUser()` (`profiles`, `ai_model_usage`, `user_api_keys`), all independent.
- Decision: Run all three queries in one `Promise.all` (`ab27525`), keeping the same clients (`serviceSupabase` for `profiles` and `ai_model_usage`, cookie `supabase` for `user_api_keys`), selects, `.eq` scoping, response shape, and status codes; add 3 tests in `tests/models-route.test.ts` (`e493229`, `51e9446`).
- Accepted:
  - `ai_model_usage` `select('*')` and service-role reads of `profiles`/`ai_model_usage` unchanged and out of scope.
  - With two rejections, only the first is logged, returning the same `500` `{ error: 'Failed to fetch models status.' }`.
  - The parallelism test uses `setTimeout(0)` to flush microtasks before resolving deferred promises.
- Measurements (owner-reported, Vercel commit `a591439` equals merge hash, `hnd1`):

| Metric | Before (`hnd1`, 3 samples) | After (`hnd1`, 5 samples) | Interpretation |
| :--- | :--- | :--- | :--- |
| `/api/models` TTFB | `1.04 s`, `806.89 ms`, `577.29 ms` (median ~`807 ms`) | `609.42`, `639.85`, `466.27`, `602.62`, `389.26 ms` (median ~`603 ms`) | Improved |

- Unverified (`UNVERIFIED`): wait-vs-TTFB column equivalence (owner labelled the new values TTFB; same DevTools column assumed, not explicitly confirmed), cold/warm split, Vercel function log durations (no runtime logs for `/api/models` yet, so no before or after log baseline).
- Rollback: Revert `a591439`; no DB change. Schema change: none.

## [2026-12-10] Dynamic xlsx import (#65)
- Context: `app/(protected)/settings/SettingsClient.tsx` had a static top-level `import * as xlsx from 'xlsx';` (line 10), bundling `xlsx` into `/settings` (`108 kB` route / `297 kB` First Load) even though it is only used when clicking Download XLSX. Deferred from `#57`.
- Decision: Remove `import * as xlsx from 'xlsx';` (`SettingsClient.tsx` line 10) and add `const xlsx = await import('xlsx');` as the first statement in the `format === 'xlsx'` branch of `handleExportData`, after the Supabase fetch and empty check (`36bb394`, merged as `4fd7931a6c002d02ddf21168729846532d982b53`, parents `99463e3` and `36bb394`, pushed `99463e3..4fd7931`, `origin/main = main = 4fd7931`, owner terminal). 1 insertion, 1 deletion; `package.json`, `export-rows.ts`, routes, schema, and `middleware.ts` untouched.
- Accepted:
  - Approved no-unit-test exception: `vitest` runs in `environment: 'node'`; `handleExportData` is not extractable without a logic change; `buildExportRows` is already covered.
  - A failed chunk load shows the existing `"Error: <message>"` inline red line; the browser's chunk-load error text may be unhelpful; no custom copy.
- Measurements (same-session builds, owner PowerShell, Turbopack):

| Route / Bundle | Before (`main`) | After (`perf/dynamic-xlsx-65`) | Delta / Notes |
| :--- | :--- | :--- | :--- |
| `/settings` (route / First Load) | `108 kB` / `297 kB` | `21.4 kB` / `203 kB` | `-94 kB` First Load |
| `/dashboard` (route / First Load) | `16.9 kB` / `206 kB` | `24.5 kB` / `207 kB` | `+1 kB` First Load (`~7 kB` route) |
| `/new` (route / First Load) | `13.1 kB` / `202 kB` | `20.9 kB` / `203 kB` | `+1 kB` First Load (`~7 kB` route) |
| `/applications/[id]` (route / First Load) | `11.6 kB` / `200 kB` | `19.2 kB` / `201 kB` | `+1 kB` First Load (`~7 kB` route) |
| `/onboarding` (route / First Load) | `5.78 kB` / `195 kB` | `13.5 kB` / `196 kB` | `+1 kB` First Load (`~7 kB` route) |
| `/login` (route / First Load) | `1.95 kB` / `192 kB` | `8.96 kB` / `192 kB` | `0 kB` First Load (`~7 kB` route) |
| `/signup` First Load | `192 kB` | `192 kB` | `0 kB` First Load |
| Shared chunks | `135 kB` (`17.2`, `10.9`, `59.2`, `14.4 kB` JS; `11.7 kB` CSS; `21.7 kB` other) | `135 kB` (identical) | Identical |
| Middleware | `94.2 kB` | `94.2 kB` | Identical |

- Unverified (`UNVERIFIED`): Cause of the `+1 kB` First Load and `~7 kB` route-size growth on other routes (possible Turbopack chunk redistribution, not proven); itemised local runtime checklist (owner reports passed: XLSX download, CSV/JSON, offline XLSX click error line with buttons re-enabled, `xlsx` chunk not requested until click); production check after deploy: owner-reported passed, itemised results not recorded (UNVERIFIED); `xlsx@0.18.5` advisory status (still unchecked, no issue filed); cold-vs-warm first-click chunk-fetch latency.
- Rollback: Revert merge `4fd7931`; no DB change. Schema change: none.

## [2026-12-13] Dashboard column projection (#59)
- Context: `lib/cache/applications.ts` (`getCachedApplications`) ran `select('*')` on `applications`, while the dashboard client only reads 10 columns. On the owner's 217-row dataset, `/dashboard` shipped unused columns (such as `notes`, `interview_notes`, `tech_stack`, `extraction_confidence`, `user_id`, `raw_jd`) in the RSC flight payload.
- Decision:
  - Defined `DASHBOARD_COLUMNS` (`as const satisfies readonly (keyof Application)[]`: `id`, `company_name`, `role`, `status`, `date_applied`, `role_fit`, `culture_fit`, `priority`, `job_link`, `created_at`) and `DashboardApplication = Pick<Application, typeof DASHBOARD_COLUMNS[number]>` in `lib/types.ts` as the single source of truth.
  - Updated `getCachedApplications` (`lib/cache/applications.ts`) to `.select(DASHBOARD_COLUMNS.join(','))` and return `Promise<DashboardApplication[]>`, and narrowed `app/(protected)/dashboard/page.tsx`, `DashboardClient.tsx`, `streaks.ts` (three exports), `heatmap.ts` (`generateMonthGrid`), and `ActivityHeatmapDropdown.tsx` (`Props`) so `tsc` enforces the projection at compile time.
  - Renamed `unstable_cache` `keyParts` from ``[`applications-${userId}`]`` to ``[`applications-dashboard-${userId}`]`` so old full-row cache entries are not read, while keeping `tags: [`applications-${userId}`]`, `revalidate: 60`, `.eq('user_id', userId)`, `.order('created_at', { ascending: false })`, and the service client unchanged so `revalidateTag` in the three mutation routes still matches.
  - Left the cron route (already casts partial rows `as Application`) and local mode (IndexedDB, `lib/data-source.ts`, `lib/local`) untouched.
- Accepted:
  - `data as unknown as DashboardApplication[]` cast in `lib/cache/applications.ts` (untyped Supabase client returns `GenericStringError[]` for a runtime `select` string, `TS2352`; accepted trade-off since the column string and `DashboardApplication` type derive from one `const` and the string is pinned by `tests/dashboard-columns.test.ts`).
  - The 25% resource-size reduction threshold set in planning was a planning heuristic chosen before the fixed part of the page was known; it was narrowly missed at 23.4% and was not relaxed after the fact (the issue's own "Done when" criterion of recording before/after payload sizes is met, and all 10 projected columns are read so projection alone cannot go further).
  - All rows are still shipped to the client for search, sort, streak, goal, and heatmap; a smaller payload requires server-side paging or a separate stats payload (feature-sized, unfiled).
- Measurements (owner-reported, production, 217 rows, cache disabled):
  | Metric | Before | After | Delta |
  | :--- | :--- | :--- | :--- |
  | `/dashboard` document resource size | `244 kB` (x3), `243 kB` (x2) | `187 kB` (x5) | `-57 kB` (~`-23.4%`) |
  | `/dashboard` transferred size | `52.6 kB` (`52.1` once) | `34.1 kB` (`33.9` once) | ~`-35%` |
  | `/dashboard` TTFB median (5 samples) | ~`516 ms` (`516.03`, `557.04`, `563.12`, `380.64`, `343.98`) | ~`537 ms` (`775.68`, `729.70`, `537.02`, `521.30`, `419.60`) | Within noise |
  | Settings -> Dashboard `_rsc` size (3 samples) | `37.7 kB` (x3) | `25.1`, `25.3 kB` (first `2.1 kB`, cause `UNVERIFIED`) | — |
  | Settings -> Dashboard `_rsc` TTFB median (3 samples, not gated) | ~`335 ms` (`451.21`, `263.36`, `335.01`) | ~`504 ms` (`516.42`, `320.53`, `503.90`) | — |
  - DevTools console diagnostic on deployed page: total `187,359` chars, scripts `122,488`, flight (RSC) `120,417`, `nonScript` `64,871`, `company_name` occurrences `217` (rows serialized once; about `555` chars per row at most for the flight payload).
- Unverified: Vercel deployment commit hash equals `9577ef2` (owner reported deployments cleared, hash not pasted); itemised results of the 10-item functional checklist (owner reports all pass, stats match on two accounts, before-values observed not pasted); cold-start timing after the cache-key change; cause of the `2.1 kB` `_rsc` sample; composition of the `65 kB` server-rendered HTML; post-merge `npm run build` (post-merge gate was `tsc` + tests, merged tree equals built branch tip).
- Rollback: revert merge `9577ef2`.
- Schema change: none.

## [2026-12-14] Security assessment (#66) & Next.js / dependency patch (#67)
- Context: Issue `#66` conducted a read-only security inventory on `ac39f23` covering cookie defaults, security headers, API/auth routes, cron/env/quota/size limits, XSS/email/export sinks, migrations/RLS/grants, and `npm audit`. Issue `#67` patched `next` and `eslint-config-next` from `15.5.20` to `15.5.29` and applied non-breaking dependency security fixes without `--force` or `--legacy-peer-deps`.
- Decision:
  - Cookie decision (`#66`): Accepted with no change. `@supabase/ssr` `0.12.3` defaults are `httpOnly: false` and `sameSite: "lax"`. The browser Supabase client needs to read the session, so `HttpOnly` is not enabled. `Secure` flag was not added; HSTS with preload was observed on production.
  - Follow-ups filed from `#66`: `#67` (Next.js and non-breaking dependency patch), `#68` (quota hardening), `#69` (storage hardening), `#70` (nodemailer), `#71` (cron, email, and export hardening), `#72` (security headers).
  - `#67` upgrade: Updated `next` and `eslint-config-next` from `15.5.20` to `15.5.29` (`--save-exact`) and ran `npm audit fix` without `--force`, modifying only `package.json` and `package-lock.json` (commits `c28f58b` and `eaffd66` for LF restore after `c28f58b` stored CRLF; merged as `a622acb1784f1c46ee58743230bb1c1b36b31914`, parents `ac39f23` and `eaffd66`, pushed `ac39f23..a622acb`).
  - Gates (owner terminal on merged `main`): `npm ci` exit 0, `tsc` exit 0, `npm test` 17 files / 192 tests passed, `git diff --check` exit 0, both files `i/lf`. Branch build exit 0 at `c28f58b`: `/settings` First Load `203` to `204 kB`, `/dashboard` route `24.5` to `24.6 kB` and First Load `207 kB`, shared `135 kB`, Middleware `94.2 kB`.
  - Production `npm audit --omit=dev`: reduced from `11` to `4` vulnerabilities.
- Accepted trade-offs:
  - `@supabase/ssr` cookie defaults (`httpOnly: false`, `sameSite: "lax"`) accepted as required by browser client session access.
  - Remaining production audit findings: `nodemailer` (tracked in `#70`; no major upgrade in `#67`), `xlsx` (accepted, write-only), and `postcss` bundled in `next`.
  - `579` lines in `package-lock.json` still reference `registry.npmmirror.com`.
- Unverified (`UNVERIFIED`): Deployment commit hash, itemised smoke test (owner reports production works), and production dashboard after-measurement.
- Rollback: `git revert -m 1 a622acb`.
- Schema change: none.

## [2026-12-20] Application archiving and snapshotting (#43, Merge A)
- **Copy vs remove (atomic remove with API default `false`, UI default `true`)**:
  - Context: Users need to clear past applications from the active dashboard (which drives streak, daily goal, weekly count, and heatmap) without losing history, while keeping the API safe by default.
  - Decision: `create_application_archive(p_name, p_ids, p_remove)` defaults `p_remove` to `false` in SQL and `/api/archives` `POST`, while `ArchiveDialog` defaults the `"Remove from dashboard after archiving"` checkbox to `true` (with helper text explaining dashboard-only metrics and restore). Removal uses an atomic `WITH d AS (DELETE ... RETURNING *)` CTE inside the RPC transaction so any limit/validation error rolls back the delete.
  - Reasoning: Prevents accidental data loss from direct API calls while making the common dashboard-cleanup workflow one click in the UI and guaranteeing no partial delete on failure.
  - Accepted trade-offs: Removing applications recalculates streak/goal/heatmap until restored; `ArchiveDialog` always sends explicit `ids` (never `null`) so stale client lists cannot delete newly added server rows.
  - Rollback: Revert merge `99cd4aa` and run the migration rollback block.
  - Schema change: Yes (`20261220000000_application_archives.sql` and `20261220000100_archive_lossless_restore.sql`, owner-applied).
- **Lossless JSON snapshots and limits (50 archives, 8 MB/archive, 25 MB total, 1000 items)**:
  - Context: Initial migration (`20261220000000`) excluded `raw_jd` and set 20 archives / 2 MB per archive. Lossless restore requires preserving `raw_jd` and accommodating up to 1000 full-text job descriptions.
  - Decision: Store each archive as a single `application_archives` row with `items JSONB` and `size_bytes INTEGER`, using an explicit `ARCHIVE_FIELDS` allowlist (including `raw_jd`; excluding `user_id`, `extraction_confidence`, `reminder_enabled`, `next_action_reminder_sent`). Limits raised to `50` archives, `1000` items per archive, `8,388,608` bytes (8 MB) per archive, and `26,214,400` bytes (25 MB) total per user, enforced under a per-user `pg_advisory_xact_lock`.
  - Reasoning: Single-row `JSONB` avoids the 1000-row PostgREST cap and keeps archives atomic; `size_bytes` makes total-storage accounting O(50) without scanning `JSONB` text on every check; advisory locks prevent concurrent race conditions on counts and total bytes.
  - Accepted trade-offs: `extraction_confidence` is not preserved across archive/restore; `25 MB` total is per-user in Postgres without cross-user global quotas.
  - Rollback: Restore `20261220000000` limits/functions via the `20261220000100` rollback block.
  - Schema change: Yes (`size_bytes` column and `application_archives_size_check` in `20261220000100`).
- **Restore rules (`restore_application_archive`)**:
  - Context: Users need to bring archived applications back to the dashboard without duplicating existing rows or re-triggering stale email reminders.
  - Decision: `restore_application_archive(p_id)` appends items as new `applications` rows (fresh `gen_random_uuid()`, `user_id = auth.uid()`), skips duplicates row-by-row matching `lower(company_name)`, `lower(role)`, and `date_applied IS NOT DISTINCT FROM`, preserves `created_at` (clamped to `now()`), sets `reminder_enabled = false` and `next_action_reminder_sent = false`, keeps the archive intact, and defensively coerces/guards every field (`date`, `timestamptz`, `numeric`, enum values) so malformed items increment `skipped` instead of aborting the batch.
  - Reasoning: Appending new rows preserves existing dashboard edits; row-by-row duplicate checks catch duplicates both against the table and within the same archive; forcing reminders off prevents unexpected emails for old dates.
  - Accepted trade-offs: Repeated restores of the same archive skip already-present rows; items with invalid `company_name` or `role` are silently skipped and counted in `skipped`.
  - Rollback: `DROP FUNCTION public.restore_application_archive(uuid)`.
  - Schema change: Yes (`restore_application_archive` in `20261220000100`).
- **RPC-only creation and table privilege posture**:
  - Context: Per `AGENTS.md` and `20261205000000`, client roles must hold only the minimum required table grants and limits must not be bypassable via direct PostgREST inserts.
  - Decision: Grant `SELECT` and `DELETE` only on `public.application_archives` to `authenticated` (with RLS `user_id = (select auth.uid())`), and grant `EXECUTE` on `create_application_archive`, `import_application_archive`, and `restore_application_archive` to `authenticated` only (revoked from `PUBLIC` and `anon`).
  - Reasoning: Forces all archive writes, name normalization, field allowlisting, and quota/storage checks through `SECURITY DEFINER` (`search_path = ''`) RPCs using the standard cookie client (no `service_role`).
  - Accepted trade-offs: Key lists are duplicated in `lib/types.ts` and the two SQL RPCs, mitigated by `tests/archive-migration-keys.test.ts`.
  - Rollback: Drop functions and table via migration rollback comments.
  - Schema change: Yes (`20261220000000` and `20261220000100`).
- **Zod split into `lib/utils/archive-schemas.ts` (bundle finding)**:
  - Context: Placing `archiveCreateSchema` and `archiveImportSchema` in `lib/utils/archive.ts` caused client components importing `ARCHIVE_LIMITS` or `normalizeArchiveName` to bundle `zod`, inflating `/dashboard` First Load JS from `207 kB` to `307 kB` (`+100 kB`).
  - Decision: Move all Zod schemas and `mapArchiveRpcError` into server-only `lib/utils/archive-schemas.ts`, keeping `lib/utils/archive.ts` Zod-free (guarded by a test in `tests/archive-utils.test.ts`).
  - Reasoning: Restored `/dashboard` First Load JS to `211 kB` while keeping strict server-side Zod validation on API routes.
  - Accepted trade-offs: Client validation in `ArchiveDialog` uses pure TS helpers (`archiveSelectionState`, `normalizeArchiveName`) rather than sharing the Zod schema object directly.
  - Rollback: Revert commit `c72fd4d`.
  - Schema change: None.
- **4 MB raw-body cap on `/api/archives/import`**:
  - Context: Vercel serverless functions enforce a 4.5 MB request body limit, and `archiveImportSchema` validates up to 1000 items.
  - Decision: Read `await req.text()` and reject payloads over `4 * 1024 * 1024` bytes (4 MB) with `413` before calling `JSON.parse` or Zod.
  - Reasoning: Fails fast on oversized requests without allocating large parsed ASTs or hitting platform 413s unpredictably.
  - Accepted trade-offs: Archives near the 8 MB Postgres limit must be imported within the 4 MB HTTP request cap when coming from Local Mode.
  - Rollback: Revert commit `7e4e630`.
  - Schema change: None.
- **ArchiveDialog status-chip quick-select model**:
  - Context: Selecting subsets of applications by status in a modal needed fewer clicks than a dropdown + "select visible" toggle, and needed to stay stable if `apps` props re-rendered while open.
  - Decision: Render `"All (N)"`, `"None"`, and per-status `"{Status} ({count})"` chips (`aria-pressed`). Clicking a status when all apps are selected narrows to only that status; subsequent clicks toggle statuses on/off; all apps remain visible in the checkbox list; open state initializes only on `false -> true` transitions via a ref.
  - Reasoning: Matches common filter/multi-select mental models and keeps the `"{n} of {total} selected"` footer always exact.
  - Accepted trade-offs: None.
  - Rollback: Revert commits `88e8478` and `600f2af`.
  - Schema change: None.
- **Archives page title, eyebrow, skeleton, and server-fetched list**:
  - Context: Users navigate to `/archives` from the dashboard nav and drill into `/archives/[id]`. Client-only fetching on `/archives` caused a flash of `"Loading archives..."`, and detail loading showed bare text.
  - Decision: `/archives` uses eyebrow `05 / ARCHIVES` with title `"Past applications"` and fetches metadata (`id`, `name`, `item_count`, `size_bytes`, `created_at`) on the server via the cookie client (`app/(protected)/archives/page.tsx`), passing `initialArchives` to `ArchivesClient`. `/archives/[id]` keeps client fetching via `fetchArchiveById` and shares `ArchiveDetailSkeleton.tsx` between `loading.tsx` and `ArchiveDetailClient` (`isLoading`), with `table-fixed` column widths, hover/expanded chevron toggle, and `safeExternalUrl` for all job links.
  - Reasoning: Eliminates the `/archives` list loading flash while keeping the large `items` JSONB payload off the initial `/archives` RSC payload and reusing one skeleton for detail loading.
  - Accepted trade-offs: `/archives/[id]` still performs a client fetch after route mount; Local Mode (`!user`) initially showed a `"not available yet"` notice in Merge A (superseded in Merge B `2ed07c9`).
  - Rollback: Revert commit `7fcc725`.
  - Schema change: None.

## [2026-12-21] — Archive Detail Insights & Filtering (`#73`)
- **Tabs over stacked layout (`Applications` / `Insights`)**:
  - Context: Adding search, sorting, summary, and insights charts above a long archive table risked pushing the application ledger far down the page, especially on mobile.
  - Decision: Render `ArchiveSummary` (one-sentence summary, status strip, milestones) above a `role="tablist"` switching between `Applications` (default) and `Insights` (`ArchiveInsights`), keeping only the active panel mounted. Clicking a status strip cell selects that status, switches to `Applications`, and scrolls the toolbar into view.
  - Reasoning: Keeps the ledger immediately accessible while giving insights a clean, dedicated surface.
  - Accepted trade-offs: Insights are hidden behind one tab click on load; local UI state is not persisted in the URL.
  - Rollback: `git revert -m 1 d83b6c8`.
  - Schema change: None.
- **`"Moved forward"` outcome label & current-status reply counting**:
  - Context: Archive snapshots store only each application's final/current `status` without stage-history timestamps.
  - Decision: Group `screening`, `interview`, and `offer` under `"Moved forward"` in `outcomesSplit` (with `noReply + rejected + movedForward === submitted`), count replies (`rejected + movedForward`) strictly from each item's current status, and keep the caveat `"Based on each application's current status; earlier stages are not recorded."` visible under the Outcomes section.
  - Reasoning: Avoids overclaiming stage transitions that were never recorded in the snapshot.
  - Accepted trade-offs: Applications that received a reply before being marked `withdrawn` or `ghosted` are not counted as replies.
  - Rollback: `git revert -m 1 d83b6c8`.
  - Schema change: None.
- **One-line Application details (`fit` and `cover letter`)**:
  - Context: Separate small stat tiles for average fit and cover letter split added visual clutter in the insights grid.
  - Decision: Combine `averageFitSummary` (`Role x.x / Culture x.x (out of 5)`, `"n/a"` when missing) and `coverLetterSplit` (`Sent: n (r replies, p%); not sent: n (r replies, p%)`) into one full-width `"Application details"` section at the bottom of `ArchiveInsights`.
  - Reasoning: Preserves all numeric metrics while keeping the two-column grid focused on Outcomes, Sources, Activity, and Tech stack.
  - Accepted trade-offs: Less visual prominence for fit and cover-letter comparisons.
  - Rollback: `git revert -m 1 d83b6c8`.
  - Schema change: None.
- **`"Other sources"` bucket label**:
  - Context: `sourceBreakdown` merges sources ranked after the top 6 into an aggregate row, which previously collided with a real user source named `"Other"`.
  - Decision: Label the post-top-6 merged bucket `"Other sources"` so a real `"Other"` source keeps its own row.
  - Reasoning: Prevents silent row merging and ambiguous labels in the Sources table.
  - Accepted trade-offs: None.
  - Rollback: `git revert -m 1 d83b6c8`.
  - Schema change: None.
- **Zero-filled monthly series capped at 60 months**:
  - Context: Sparse archive dates left gaps invisible in `monthlyActivity`, while unbounded date spans (e.g. malformed or old dates) could generate hundreds of columns.
  - Decision: Add `monthlySeries` returning zero-filled `YYYY-MM` buckets between earliest and latest valid date (`date_applied` else `created_at`), capped to the latest 60 months (`truncated: true` when exceeded), while keeping `monthlyActivity` unchanged.
  - Reasoning: Makes inactive months visible as 1px baseline stubs in the column chart without risking unbounded DOM growth.
  - Accepted trade-offs: Archives spanning more than 5 years show only the latest 60 months in the chart.
  - Rollback: `git revert -m 1 d83b6c8`.
  - Schema change: None.

## [2026-12-22] — Local Mode archives & migrate-on-signup (`#43`, Merge B)
- **IndexedDB v3, shared `createStores`, and 5s blocked timeouts**:
  - Context: Local Mode needed an `archives` object store without duplicating schema-creation logic across `getDb` and `migrateLegacyDb`, and needed to avoid hanging indefinitely when another tab holds an open v2 connection.
  - Decision: Bump `DB_VERSION` to `3`, export `STORE_ARCHIVES = 'archives'` and `createStores(db)` (used in both `onupgradeneeded` handlers), attach `db.onversionchange = () => db.close()` in `getDb`, and reject after a 5000 ms `onblocked` timer in `getDb` and `clearDb` (`clearDb` now resolves only on `onsuccess`).
  - Reasoning: Prevents silent partial upgrades and surfaces an actionable `"Close other Uppend tabs and reload."` message instead of hanging or falsely reporting success.
  - Accepted trade-offs: Blocked deletion may still complete in the browser after the 5-second timeout rejects; the legacy `applyflow_local` migration open has no blocked timeout.
  - Rollback: `git revert -m 1 2ed07c9`.
  - Schema change: None (Supabase untouched; client-side IndexedDB only).
- **Local archive limits and compact JSON vs server JSONB sizing**:
  - Context: Local archives must import cleanly into `/api/archives/import` (which enforces a 4 MB raw-body cap to stay under Vercel's 4.5 MB limit) while matching Postgres limits (`50` archives, `1000` items, `26,214,400` bytes total).
  - Decision: Enforce `LOCAL_ARCHIVE_LIMITS` (`MAX_ARCHIVES: 50`, `MAX_ITEMS: 1000`, `MAX_BODY_BYTES: 3670016` / 3.5 MiB for `{ name, created_at, items }`, `MAX_TOTAL_BYTES: 26214400` / 25 MiB) in pure `lib/utils/local-archive.ts`, using `utf8ByteLength(JSON.stringify(items))` for `size_bytes`.
  - Reasoning: Keeping `importBodyBytes` <= 3.5 MiB guarantees headroom under `/api/archives/import`'s 4 MB cap when migrating to the cloud.
  - Accepted trade-offs: Local compact JSON `size_bytes` and server `JSONB` `octet_length(items::text)` storage sizes differ slightly; invalid or oversized local archives are skipped during migration and remain local.
  - Rollback: `git revert -m 1 2ed07c9`.
  - Schema change: None.
- **Dynamic import of `lib/local/archives.ts` in `lib/data-source.ts`**:
  - Context: Static top-level imports of `lib/local/archives.ts` in `lib/data-source.ts` pulled IndexedDB archive helpers into signed-in route bundles (`/dashboard`, `/new`, `/applications/[id]`).
  - Decision: Use dynamic `await import('./local/archives')` inside each `!signedIn` branch of `lib/data-source.ts`.
  - Reasoning: Keeps signed-in First Load JS unchanged (`211 kB` `/dashboard`, `202 kB` `/applications/[id]`, `204 kB` `/new`) while transparently routing Local Mode calls to IndexedDB.
  - Accepted trade-offs: First Local Mode archive action incurs a small dynamic chunk load.
  - Rollback: `git revert -m 1 2ed07c9`.
  - Schema change: None.
- **Applications-first signup migration & selective cleanup**:
  - Context: Migrating both local applications and local archives on `/migrate` can partially succeed (e.g., per-row application update errors or hitting the 50-archive / 25 MB server limit).
  - Decision: Add `failed_updates` to `POST /api/applications/migrate`, migrate applications first (`appsOk` requires `res.ok && failed_updates === 0`), then import archives one at a time oldest-first via `/api/archives/import` (deleting each local archive immediately on `201`), classifying each response via `classifyImportResponse` (`201`: `imported`; `400`: `skip`; `413`: `stop` if message indicates storage limit, otherwise `skip`; all other statuses and network failures: `stop`), and using `planMigrationCleanup` to clear only what succeeded.
  - Reasoning: Prevents wiping unmigrated local data on partial failure while avoiding re-importing already-succeeded archives on retry.
  - Accepted trade-offs: If a `201` import response is lost in transit, retrying migration can create a duplicate server archive (`import_application_archive` has no idempotency key); local restore trims `company_name` and `role` (SQL `restore_application_archive` trim parity is `UNVERIFIED`).
  - Rollback: `git revert -m 1 2ed07c9`.
  - Schema change: None.

## [2026-12-23] Free AI quota admission (`#68`)

- **Decision.** Keep five lifetime free credits. A shared extraction run uses one credit for extraction and optional resume matching. The combined route starts the two operations in parallel after the admission RPC records the request ID and debit in one transaction. BYOK remains isolated from shared admission and telemetry. The standalone matching route is retired.
- **Reasoning.** Server-side orchestration preserves one-credit billing for a paired run and makes its admission independent of browser scheduling. The per-user admission record makes last-credit races and same-ID retries deterministic. The profile column grants protect initial credits while allowing onboarding and ordinary Settings edits.
- **Accepted trade-offs.** The credit is spent at admission even when execution or delivery fails. No automatic refunds or result cache. A retry of an admitted ID avoids another debit or provider call but cannot recover the result. Uncertain retry state lives in the open page. Shared model counters measure validated results and remain advisory. The 255-second application budget can end a fallback chain before all models run.
- **Verification.** Implementation `552abaf` was merged and pushed as `46e2bbd14ad6791522897307cf1e355566fb211d`. The post-merge suite passed 28 files and 359 tests. The owner confirmed the hosted migration, privilege checks, and local and production smoke tests. GitHub independently linked the successful deployment to the merge, and the owner-supplied Vercel inspection confirmed the hosted timeout of 300 seconds. Full legacy deployment protection remains **UNVERIFIED**.
- **Rollback.** Pause both AI POSTs and use a hardened build with `UPPEND_AI_RUNS_PAUSED=1`. Keep the migration, balances and admission records. Restore a pre-cutover build only with both AI paths blocked across all reachable URLs. See the [AI run deployment and rollback procedure](architecture.md#ai-run-deployment-and-rollback).

## [2026-12-23] Confirmed Settings model autosave (`#7`)

- **Decision.** Keep autosave and the browser Supabase update scoped to the authenticated profile ID. The write sets `preferred_model` and `preferred_provider` together. Keep the prior selection until the update returns exactly one row, then synchronize the selected model, its mirrored `is_preferred` flag, and the Active provider selector using the existing held-key preference resolution. A returned error, exception, or unexpected row count shows that the save could not be confirmed.
- **Mutation coordination.** A synchronous ref and rendered pending state guard AI Settings during initial model loading and across a model save, provider change, key save, or confirmed key deletion. The deletion handler checks the guard again after confirmation. Associated model-list reads finish before the guard releases in `finally`. Unrelated Settings controls remain available.
- **Refresh failure.** A failed initial model-list fetch or refresh clears the displayed model and its available choices, announces an inline error, and releases the guard. A later successful fetch restores current choices and clears the error. A model-list failure after a successful provider or key mutation leaves that mutation in effect. This covers deleting the last key when a stale list could otherwise offer models for the deleted provider.
- **Accepted limitations.** The guard applies to one mounted Settings page. Other tabs and `/new` can still write the same preferences. An absent write response can leave persistence uncertain even after the guard releases. The UI keeps the previous selection in that case and the user can reload to reconcile. Model-list failures can also recover on reload or a subsequent successful model-list fetch. There are no automatic retries or cross-tab ordering guarantees.
- **Verification.** The synthetic loopback browser fixture reproduced the stale write and verified the refresh fix along with confirmation, returned errors, zero or multiple rows, thrown errors, a lost response, and overlapping Settings interactions. The fixture stayed outside the repository. The merged tree matched the reviewed code and passed the standard terminal gates. GitHub linked Vercel's successful deployment to `9e45eb36a8c3fd5591dd13238590315053f003fe`. The owner confirmed production smoke passed. Itemized smoke results, production-alias mapping, live key validation in the browser regression, and cross-tab behavior remain **UNVERIFIED**.
- **Rollback.** Use a normal merge revert, `git revert -m 1 9e45eb36a8c3fd5591dd13238590315053f003fe`, and redeploy through the release workflow. The revert restores the earlier client behavior. No schema, data, or key rollback is required.
- **Follow-up candidates.** Review the separate `/new` model handler and promote the temporary synthetic Playwright checks into permanent browser regression coverage.

## [2026-12-23] Dedicated support and privacy mailbox (`#8`)

- **Decision.** Use `uppend.support@gmail.com` for customer support, feedback, and privacy inquiries. This supersedes the `support@uppend.com` address recorded in the [October feedback decision](#2026-10-22-feedback-channels-and-donation-deferral). GitHub Issues remains a feedback and bug-reporting channel. `uppend.noreply@gmail.com` is reserved for automated system emails. SMTP and Supabase configuration stayed as configured.
- **Public contact.** Privacy section 5 shows the copyable address as a native email link. The landing footer uses the same mailbox for contact and feedback. The owner approved the section 5 wording and date. The Privacy Policy retains its draft legal notice.
- **Evidence.** The owner confirmed that the mailbox sent and received email and that production smoke testing passed. Ongoing monitoring procedures remain **UNVERIFIED**.

## [2026-12-23] Public metadata and technical SEO (`#10`)

- **Production origin and page scope.** Use the existing Vercel production hostname as the stable canonical origin. Keep the share card and product metadata on the homepage. This gives the public landing page a consistent identity while preventing workspace, auth, and legal pages from inheriting a homepage canonical, social card, or creator graph.
- **Crawler access and indexing.** Give `robots.txt` and `sitemap.xml` narrow read-only middleware exceptions. Use a fixed homepage-only sitemap and allow crawlers to fetch publicly reachable utility pages so they can read their `noindex` directives. Keep draft legal pages accessible while their indexing policy awaits `#9`. Authorization still comes from application and deployment access controls.
- **Card and screenshot handling.** Use the owner-approved Concept A static card for Open Graph and X. The centered composition survives a square crop and uses the current ledger visual language. Remove both copies of the old dashboard screenshot and its README thumbnail. The old image's provenance is **UNVERIFIED**. Keep those copies retired through any rollback and use synthetic replacement imagery under `#12`.
- **Creator and Search Console.** Use a minimal static `WebSite` and `Person` relationship based on the visible Marcus Oliver credit and verified public profile links. Make the Google verification tag optional and Production-only, with the value provided through Vercel configuration. The owner controls Search Console ownership and submissions. Google indexing, search placement, and platform-specific rendering need separate observations.
- **Rollback decision.** Prefer a scoped forward correction that retains the approved PNG or removes the affected homepage social metadata. If crawler routing is at fault, roll back the crawler route and its exact middleware exception together. Follow the [verification and rollback procedure](architecture.md#public-metadata-and-crawler-endpoints). An unqualified revert or deployment rollback could restore the retired public screenshot.
