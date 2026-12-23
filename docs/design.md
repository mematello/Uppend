# Uppend — Design Language & Visual System

*Single source of truth for Uppend's visual language established in Session 28, extended in Session 29, updated in Session 32 (Settings redesign), and extended in Session 33 (auth/onboarding/migrate), Session 34 (terms/privacy), and Session 35 (modals, cookie banner, and state boundaries). Future UI development—including the full redesign of application pages—must follow these tokens, components, and rules.*

---

## Public social card

The homepage uses a static 1200 × 630 PNG at `public/images/uppend-social-v1.png`. The card combines the current U mark, Fraunces wordmark, and Geist descriptor on warm paper with a faint ruled grid. Chartreuse sits behind dark ink on the AI-powered label.

Keep the mark, wordmark, and descriptor inside the centered 630 × 630 crop. Check both the wide and square versions at 160 pixels wide before approval. Keep contact details, application data, record IDs, and real screenshots out of the artwork. When the artwork changes, version the filename and update the homepage image metadata and alt text together.

---

## 1. Identity (IMPLEMENTED)

- **Concept**: *"Ledger meets terminal"* — a spreadsheet that grew a brain. Tactile, disciplined, utilitarian, calm.
- **Pillars**:
  - **Paper & Ink**: Warm tactile surfaces (`--paper`) paired with crisp, high-contrast foreground ink (`--ink`).
  - **Hairline Rules**: 1px structural dividers (`--hairline`) replacing heavy cards and drop shadows.
  - **Ruled Grid**: Faint 32px by 32px background grid on marketing surfaces (`.ruledGrid` in `landing.module.css`).
  - **Numbered Eyebrows**: Uppercase monospace markers (`01 / WORKFLOW`, `02 / PRIVACY`) preceding section headlines.
  - **Editorial Headlines**: Dignified, high-contrast serif headlines in Fraunces (`.font-display` / `.serifHeadline`).
  - **Voice**: Sentence-case, benefit-led, candid, engineering-driven. No inflated AI hype.

---

## 2. Tokens (IMPLEMENTED)

Values extracted from `app/globals.css:6-33` and `components/landing/landing.module.css:6-26`:

| Token | Light Value | Dark Value | Role | Tailwind Alias |
| :--- | :--- | :--- | :--- | :--- |
| `--paper` / `--landing-paper` | `#F6F3EC` | `#0E0E0C` | Page background | `bg-paper` |
| `--ink` / `--landing-ink` | `#121212` | `#EDEAE2` | Primary text, borders | `text-ink` |
| `--accent` / `--landing-accent` | `#D4F03C` | `#D4F03C` | Chartreuse highlight/fill | `bg-accent` |
| `--on-accent` | `#121212` | `#121212` | Text fill on top of accent | `text-on-accent` (`--color-on-accent`) |
| `--hairline` / `--landing-hairline` | `#E5E0D4` | `#23221E` | 1px border dividers | `border-hairline` |
| `--hairline-subtle` / `--landing-hairline-subtle` | `#ECE8DE` | `#191815` | Faint 32px grid lines | (CSS variable) |
| `--field-border` | `#8E887E` | `#6E685D` | Form input & select borders (3:1 contrast) | `border-field-border` (`--color-field-border`) |
| `--muted` / `--landing-muted` | `#525252` | `#A3A3A3` | Secondary text, captions | `text-muted-ink` |
| `--card` / `--landing-card` | `#FAF8F3` | `#141311` | Container surfaces | `bg-card` |
| `--row-hover` / `--landing-row-hover` | `#F0EDE4` | `#1A1916` | Interactive hover | `bg-row-hover` |
| `--scrim` | `rgba(18, 18, 18, 0.6)` | `rgba(18, 18, 18, 0.6)` | Modal backdrop overlay | `bg-scrim` (`--color-scrim`) |
| `--radius-ledger` | `0.125rem` (2px) | `0.125rem` (2px) | Standard ledger corner radius | `rounded-ledger` |

### Tailwind `@theme inline` Aliases (`app/globals.css:218-261`)

- Classes: `bg-paper`, `text-ink`, `bg-accent`, `text-on-accent`, `bg-card`, `border-hairline`, `border-field-border`, `bg-row-hover`, `text-muted-ink`, `bg-scrim`, `rounded-ledger`.
- Base border reset: `@layer base { *, ::before, ::after { border-color: var(--hairline); } }`
- `--color-white`: aliased to `#FAF8F3`.
- `--color-on-accent`: bound to `var(--on-accent)`.
- `--color-scrim`: bound to `var(--scrim)`.
- `--color-field-border`: bound to `var(--field-border)` (guaranteeing >= 3.0:1 contrast for form inputs).
- `rounded-ledger`: bound to `--radius-ledger: 0.125rem` (2px, used for ledger rows, popovers, and modal cards).
- **Stone Ramp Remap (Contrast Tuned)**:
  - `gray-*` (light mode) and `zinc-*` (dark mode) alias to Tailwind v4 stone scales.
  - Tuned stops for >= 4.5:1 contrast: `gray-400` $\rightarrow$ `stone-500` (line 233), `gray-500` $\rightarrow$ `stone-600` (line 234), `zinc-400` $\rightarrow$ `stone-400` (line 252), `zinc-500` $\rightarrow$ `stone-400` (line 253).

---

## 3. Color Rules (IMPLEMENTED)

- **Accent Discipline**: `--accent` (`#D4F03C`) is strictly a **fill behind dark text (`--on-accent: #121212`)** or an active focus outline.
  - **NEVER** use `--accent` as text on light backgrounds (contrast on `#F6F3EC` is **1.16:1**, failing WCAG AA).
- **Contrast Ratios (WCAG AA)**: Normal text >= 4.5:1; borders/large text >= 3:1.
  - `ink` on `paper`: **16.90:1** (light) / **16.07:1** (dark)
  - `ink` on `card`: **17.65:1** (light) / **15.45:1** (dark)
  - `muted` on `paper`: **7.05:1** (light) / **7.66:1** (dark)
  - `muted` on `card`: **7.36:1** (light) / **7.36:1** (dark)
  - `on-accent` on `accent`: **14.57:1**
- **Buttons**: Ink-filled (`bg-[var(--ink)] text-[var(--paper)]`) with chartreuse hover (`hover:bg-[var(--accent)] hover:text-[#121212]`).
- **Functional Colors**: Red is strictly reserved for errors, validation, destructive actions, Rejected chip (`.chip-rejected`), error alerts, and error toasts (`text-red-700 dark:text-red-400`); green is strictly reserved for the positive Offer chip (`.chip-offer`) and nowhere else in the application; chartreuse accent (`#D4F03C`) is reserved for primary interactive hover/focus, active Applied status (`.chip-applied`), and AI suggestions (`.ai-suggested`); amber and yellow are prohibited on authenticated and legal surfaces.
- **Success Notifications**: Success alerts use a neutral ink tint (`border-ink` with `bg-[color-mix(in_srgb,var(--ink)_10%,transparent)]` and `text-ink`) or plain ink text rather than green, aligning positive confirmation with the editorial ledger identity.
- **Partial Fills Behind Text**: Use an ink tint (`color-mix(in srgb, var(--ink) 10%, transparent)`), never chartreuse, except `.ai-suggested` (~25% accent tint with dark ink border and text).

---

## 4. Typography (IMPLEMENTED)

Fonts defined in `lib/fonts.ts` and loaded globally in `app/layout.tsx:33`.

| Font | Weights | CSS Variable | Utility | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Fraunces** | 400, 600 | `--font-landing-fraunces` | `.font-display` / `.serifHeadline` | Titles, section headers |
| **JetBrains Mono** | 400, 500 | `--font-landing-mono` | `.font-label` / `.monoLabel` | Eyebrows, chips, tables, code |
| **Geist Sans** | Variable | `--font-geist-sans` | `font-sans` | Body text, form fields, UI copy |
| **Geist Mono** | Variable | `--font-geist-mono` | `font-mono` | Technical data, raw telemetry |

### Heading & Eyebrow Sizing in `components/landing` (from grep)

- Hero Title: `text-4xl sm:text-5xl lg:text-[3.5rem] tracking-tight leading-[1.08] font-normal` (`LandingHero.tsx:22`)
- Section Title: `text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight` (`PrivacyNotice.tsx:16`, `OriginStory.tsx:17`, `SiteFooter.tsx:13`)
- Step Title: `text-2xl sm:text-3xl font-normal mb-3` (`HowItWorks.tsx:38,67,91`)
- Eyebrows: `text-xs uppercase tracking-widest font-medium` (`LandingHero.tsx:14`, `PrivacyNotice.tsx:11`)
- Step Counter: `text-2xl sm:text-3xl font-bold opacity-30` (`HowItWorks.tsx:28,57,86`)
- Nav/Links: `text-xs tracking-wider uppercase` (`LandingHeader.tsx:37`, `PrivacyNotice.tsx:69`)

---

## 5. Components (IMPLEMENTED)

| Component | Class Name | Defined In | Used In | Visual Behavior |
| :--- | :--- | :--- | :--- | :--- |
| **Primary Button** | `.btn-primary` | `globals.css:44` | Settings, Onboarding, Modals, Uploader | Ink fill, paper text. Hover/focus shifts to chartreuse with dark text. |
| **Secondary Button** | `.btn-secondary` | `globals.css:64` | Settings, Modals, Dashboard, Detail | Card fill, hairline border, ink text. Hover shifts to row-hover. |
| **Text Link** | `.link-ink` | `globals.css:82` | Settings, Cookie Banner, Legal | Underlined ink text, transitions to muted on hover. |
| **Focus Ring** | `.focus-ink` | `globals.css:92` | Inputs, Textareas, Selects | Focus outline with `box-shadow: 0 0 0 2px var(--ink)`. |
| **Display Font** | `.font-display` | `globals.css:104` | Page and section titles | Fraunces serif typeface. |
| **Label Font** | `.font-label` | `globals.css:108` | Status chips, headers, metadata | JetBrains Mono monospace typeface. |
| **AI Suggested** | `.ai-suggested` | `globals.css:205` | Form inputs in `new/page.tsx:781,797,804,859` | 25% accent tint fill with dark ink border and text. |
| **Ledger Card** | `.ledgerCard` | `landing.module.css:48` | `FlowDemo.tsx`, `DemoPanels.tsx` | Background `var(--card)`, border 1px `var(--hairline)`, radius `rounded-sm`. |
| **Outbound Link** | `.group` + `<ArrowUpRight />` | `SiteFooter.tsx` | Footer, external references | Desktop: arrow revealed on hover with subtle offset slide. Mobile: full-width 44px tap area with always-visible arrow. |
| **Heatmap Popover** | `rounded-ledger border-hairline bg-card` | `ActivityHeatmapDropdown.tsx` | Dashboard streak cell | Token-based anchored dropdown panel; tile ramp via `color-mix(in srgb, var(--ink) N%, transparent)` at five opacity levels; nav buttons use `.btn-secondary`; month label in `.font-label`. |
| **Logout Modal** | `bg-scrim` / `rounded-ledger` | `LogoutButton.tsx` | Dashboard nav | Full-screen `bg-scrim` backdrop (portal to `document.body`); inner card `bg-card rounded-ledger border-hairline`; confirm button `.btn-primary`, cancel `.btn-secondary`; 44px min-height touch targets. |
| **Dashboard Loading Skeleton** | `animate-pulse bg-row-hover` | `app/(protected)/dashboard/loading.tsx` | Dashboard page route | Server component; mirrors final layout structure (nav bar, stats grid, toolbar, ledger rows, pagination) with `animate-pulse` placeholder blocks using `bg-row-hover` on `bg-card` cells. |
| **Alert** | `border border-hairline bg-card text-ink` | `components/ui/Alert.tsx` | New Application, Settings | Surface banner primitive (`rounded-ledger p-4 text-sm`). Supports `tone="default"`, `tone="success"` (neutral ink tint `border-ink` + 10% ink mix), and `tone="error"` (red tint). |
| **Back Button** | `.btn-secondary rounded-ledger min-h-[44px] min-w-[44px]` | `app/(protected)/new/page.tsx` | Secondary flows | Touch target navigation button with `ArrowLeft`; uses `resolveBackNavigation` for history-aware back navigation with modified-click bypass. |
| **Dialog** | `bg-card border border-hairline rounded-ledger` | `components/ui/Dialog.tsx` | Modals (`UnsavedChangesModal`, `ResumePreviewModal`, `ConfirmDialog`) | Fixed `z-[100]` `bg-scrim` overlay; `sm` (`max-w-md`) or `lg` (`max-w-4xl h-[85vh]`) card with `role="dialog"`, `aria-modal`, `aria-labelledby`, eyebrow header, body, and footer. Callers portal to `document.body`. |
| **ConfirmDialog** | `Dialog` + `ConfirmDialog` portal | `components/ui/ConfirmDialog.tsx` | Settings (`SettingsClient`, `ClearLocalDataButton`) | Portal confirmation modal with Esc/backdrop cancel, autofocused secondary Cancel button, `whitespace-pre-line` message, and destructive (`bg-red-700 dark:bg-red-800 text-white`) or primary Confirm action. |
| **Cookie Banner** | `bg-card border-hairline sm:rounded-ledger` | `components/CookieConsentBanner.tsx` | Global (`app/layout.tsx`) | Fixed `z-40` bottom bar on mobile, bottom-right card (`sm:bottom-4 sm:right-4 sm:max-w-[560px]`) on desktop; `"Essential Cookies Only"` eyebrow and `.btn-primary` `"Understood"` dismiss button. |
| **Error & Not-Found Pages** | `bg-paper` / `max-w-[480px] bg-card rounded-ledger` | `app/error.tsx`, `app/not-found.tsx` | Root error & 404 boundaries | Centered `min-h-screen` card (`pb-40 sm:pb-44` clearance); `font-label` eyebrow, `font-display text-2xl` heading, `border-t` action footer. `error.tsx` logs error and shows optional `digest` only. |

### Presentational UI Primitives (`components/ui/*`)

Shared presentational building blocks implemented on `redesign/dashboard`:
- **Button** (`components/ui/Button.tsx`): Variants `'primary'` (`.btn-primary`) and `'secondary'` (`.btn-secondary`). Prop `isTouchTarget` (defaults to `true`) enforces `min-h-[44px]`. Forwards `ref`, `className`, and HTML button attributes.
- **Alert** (`components/ui/Alert.tsx`): Surface notification primitive (`rounded-ledger p-4 text-sm`). Props: `tone?: 'default' | 'success' | 'error'`.
  - `tone="default"`: `border border-hairline bg-card text-ink`. Used for Local Mode banner and credit exhaustion notices.
  - `tone="success"`: `border border-ink bg-[color-mix(in_srgb,var(--ink)_10%,transparent)] text-ink`. Neutral ink tint (10% ink mix) rather than green; contrast evaluated in `contrast.mjs` (14.34:1 light / 12.10:1 dark text, 17.65:1 light / 15.45:1 dark decorative border).
  - `tone="error"`: `border border-red-700/40 bg-red-700/10 text-ink dark:border-red-500/40 dark:bg-red-950/20`. Contrast evaluated in `contrast.mjs` (14.65:1 light / 15.29:1 dark text, 6.05:1 light / 4.88:1 dark border).
  Forwards `ref`, `className`, and HTML div attributes.
- **Chip** (`components/ui/Chip.tsx`): Hairline status and metadata tag wrapper (`font-label text-xs uppercase tracking-wider px-2 py-0.5 rounded-ledger inline-flex items-center`). Does not stop propagation; forwards `ref`, `className`, and HTML div attributes.
- **Panel** (`components/ui/Panel.tsx`): Surface container (`bg-card border border-hairline rounded-ledger`). Forwards `ref`, `className`, and HTML div attributes.
- **PageHeader** (`components/ui/PageHeader.tsx`): Standard page title block with mono eyebrow (`font-label text-xs uppercase tracking-widest text-muted-ink`), serif heading (`font-display text-2xl sm:text-3xl font-normal text-ink`), and optional action slot. Prop `hideActionsOnMobile` (`boolean`, default `false`) hides actions below `sm` (`hidden sm:flex`) in favor of mobile quick actions.
- **Field** (`components/ui/Field.tsx`): Four-variant input/select/textarea/toggle wrapper forwarding `ref` and props:
  - `variant="input"`: Text input with optional leading icon slot (`icon?: React.ReactNode`), styled with `pl-9` (or `px-4`), `w-full min-w-0 max-w-full rounded-ledger border border-field-border bg-card text-base sm:text-sm text-ink placeholder:text-muted-ink focus-ink transition-colors`. Supports `aiSuggested?: boolean` (adds `.ai-suggested`).
  - `variant="select"`: Native select with custom chevron indicator (`ChevronDown`). Supports `tone="default"` (`rounded-ledger border border-field-border bg-card pr-8 pl-3 py-2 text-base sm:text-sm text-ink focus-ink`) and `tone="chip"` (`appearance-none border-none pl-2.5 pr-7 py-1 text-inherit font-label uppercase text-base sm:text-xs tracking-wider`), plus optional `wrapperClassName`.
  - `variant="textarea"`: Multi-line text entry with `px-4 py-3 rounded-ledger border border-field-border bg-card text-base sm:text-sm text-ink placeholder:text-muted-ink focus-ink transition-colors`. Supports `aiSuggested?: boolean` (adds `.ai-suggested`).
  - `variant="toggle"`: Labeled 44px bordered cell (`min-h-[44px] rounded-ledger border border-field-border bg-card px-3 flex items-center justify-between`) containing a text label and an accent-ink styled checkbox switch (`w-5 h-5 accent-ink shrink-0`). Supports `label: string`, `checked`, `onChange`, and standard HTML input checkbox attributes.
  Does not provide external label, validation message, or hint props (except `variant="toggle"` which renders its inline label); form controls receive standard HTML attributes and styling directly.
- **Back Button Pattern**: Standalone navigation trigger for secondary flows:
  - Markup: `<Link href="/dashboard" className="btn-secondary rounded-ledger min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 mb-4" aria-label="Back"><ArrowLeft className="w-4 h-4" aria-hidden="true" /></Link>`.
  - Behavior: Intercepted in `onClick` with modified-click bypass (`if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;`). Invokes `resolveBackNavigation(window.history.length, isDirty)`: if clean and `history.length > 1`, calls `e.preventDefault(); router.back();` to return to referrer; if dirty or history is minimal, falls through to standard `/dashboard` link navigation (or unsaved changes guard).
- **ThemeToggle** (`components/ThemeToggle.tsx`): Supports optional `label?: string` prop. When omitted, renders an icon-only theme toggle button without `title` attribute.
- **MobileNavMenu** (`components/MobileNavMenu.tsx`): Mobile disclosure menu panel (`z-30 bg-card border border-hairline rounded-ledger`) providing mobile navigation and quick-action access.
- **LogoutButton** (`components/LogoutButton.tsx`): Supports `menuItem?: boolean` prop. When `true`, renders a full-width menu button for `MobileNavMenu`; when `false`, renders standard icon/text button.

### Settings Layout Primitives (`components/settings/SettingsLayout.tsx`)

Shared presentational layout primitives implemented on `redesign/settings`:
- **SettingsSection**: Panel with `id`, `role="region"`, `aria-labelledby`, `scroll-mt-6 p-5` and a header with `border-b border-hairline` (eyebrow `font-label text-xs uppercase tracking-widest text-muted-ink`; h2 `font-display text-2xl font-normal text-ink mt-0.5`; description `text-sm text-muted-ink mt-0.5`).
- **SettingsGroup**: `mt-5` wrapper with an h3 (`font-label text-xs uppercase tracking-wider text-muted-ink`), no card/border, and child wrapper `mt-2`.
- **SettingsRow**: Ruled grid with `sm:grid-cols-[200px_minmax(0,1fr)]`, `border-t border-hairline first:border-t-0 first:pt-1 py-3.5 sm:gap-x-6 sm:items-start`, label or span (`block font-medium text-ink`), optional hint (`text-sm text-muted-ink mt-0.5`), and child container `min-w-0`.
- **SettingsFooter**: Border-t grid (`mt-1 pt-3.5 border-t border-hairline grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center`) with a `role="status"` line (`text-sm sm:min-h-5 sm:order-1 empty:hidden sm:empty:block`; red on error `text-red-700 dark:text-red-400`, otherwise `text-ink`) and action slot (`sm:order-2`).
- **SettingsSaveButton**: forwardRef wrapper around Button (variant primary) with `w-full sm:w-auto sm:min-w-[176px] px-4 disabled:opacity-40 disabled:cursor-not-allowed`. There is NO spinner.

### Status Chips (`app/globals.css:112-203`, `DashboardClient.tsx:14-21`)

Standardized hairline badge system using `.chip-*` utility naming (not `.status-*`):
- **Draft** (`.chip-draft`): Transparent background, 1px solid `var(--ink)`, ink text.
- **Applied** (`.chip-applied`): Chartreuse background (`var(--accent)`), solid border, `#121212` text.
- **Screening** (`.chip-screening`): 30% chartreuse mix (`color-mix(in srgb, var(--accent) 30%, transparent)`), 1px solid `var(--ink)`, ink text.
- **Interview** (`.chip-interview`): Solid ink background (`var(--ink)`), paper text (`var(--paper)`).
- **Offer** (`.chip-offer`): Green fill (`var(--color-green-700)` light / `var(--color-green-800)` dark), `#ffffff` text.
- **Rejected** (`.chip-rejected`): Red fill (`var(--color-red-700)` light / `var(--color-red-800)` dark), `#ffffff` text.
- **Withdrawn** (`.chip-withdrawn`): Transparent background, 1px dashed `var(--muted)`, muted text.
- **Ghosted** (`.chip-ghosted`): Transparent background, 1px dotted `var(--muted)`, muted text.

---

## 6. Dashboard: Ledger Sheet (IMPLEMENTED on redesign/dashboard)

The authenticated dashboard is redesigned as a clean accounting ledger sheet:

- **App Navigation**:
  - Pinned sticky nav bar on mobile (`sticky top-0 z-30 -mx-4 -mt-4 px-4 pt-4 bg-paper sm:static sm:z-auto sm:mx-0 sm:mt-0 sm:px-0 sm:pt-0 sm:bg-transparent pb-3 mb-6 border-b border-hairline`).
  - Wordmark and primary text links (`Dashboard`, `New Application`, `Settings`) visible on desktop (`sm:flex`).
  - Mobile disclosure menu via `MobileNavMenu` (`z-30 bg-card border-hairline rounded-ledger`) containing navigation links, quick-action trigger, and `LogoutButton menuItem`.
- **Stats Cell Structure & Mobile Compaction**:
  - Four stat cells: Goal, Week, Streak, and Quote in a shared `Panel` (`grid grid-cols-2 lg:flex mb-6`).
  - Standardized three-row vertical structure across desktop (`lg:min-h-[120px] lg:flex-col lg:gap-3`):
    - Row 1: Label (`font-label text-xs uppercase tracking-wider h-4 leading-4 text-muted-ink`).
    - Row 2: Numeral / body (`min-h-[2.5rem] font-display text-3xl leading-none tabular-nums text-ink`).
    - Row 3: Footer (`min-h-[1rem]` progress bar or empty).
  - Mobile layout: 2-column grid (`grid grid-cols-2`) with compact padding (`p-3`) and baseline-aligned single-row items.
- **Streak States & Single-Row Mobile Layout**:
  - `active`: Cell fill `bg-accent text-on-accent`.
  - `at_risk`: Cell fill `bg-card text-ink` with trailing warning text "apply today to keep it!".
  - Layout: Cell 3 button uses `w-full h-full flex flex-row flex-nowrap items-center justify-start gap-x-3 text-left min-h-[44px] lg:flex-col lg:items-start lg:justify-start lg:gap-3`. Label and numeral wrappers use `shrink-0` with `whitespace-nowrap` on count. Tail wrapper is conditional (`min-w-0 flex-1 flex items-center lg:flex-none lg:min-h-[1rem]` when at_risk, `hidden lg:block lg:min-h-[1rem]` otherwise) with `leading-snug` text, ensuring warning copy wraps inside its own box on mobile without displacing label or numeral.
- **Toolbar**:
  - Search input using `Field variant="input"` with leading Search icon.
  - Status filter pills and popover using `Field variant="select"` and custom dropdown.
  - `PageHeader` using `hideActionsOnMobile` to suppress desktop header action on mobile in favor of the mobile quick-action bar.
- **Columns**: Standardized ledger columns: Company, Role, Status, Applied, Fit, and Priority. Next Action Date was removed from the dashboard table only (retained in DB schema and detail page).
- **Formatting Utilities (`lib/utils/ledger-format.ts`)**:
  - `formatMonthDay(dateStr)`: Formats ISO dates into clean "MMM D" strings (e.g. "Oct 23").
  - `averageFit(scores)`: Computes mean AI fit percentage with null-safe handling.
- **Sortable Fit**: Numeric column sorting on Fit score with null values sorted last (`compareNullsLast`), fully covered by unit tests in `tests/ledger-format.test.ts`.
- **Mobile Cards**: Responsive card layout below `md` (`thead hidden md:table-header-group`, `tbody block md:table-row-group`, `tr block md:table-row`), rendering each application as a distinct card with company, role, status chip, applied date, priority, and fit score.
- **Heatmap Ramp**: Anchored popover (`ActivityHeatmapDropdown.tsx`) with 5-level tile opacity ramp using `color-mix(in srgb, var(--ink) N%, transparent)` at 8%, 25%, 45%, 70%, and 100% ink, evaluated against `--card`. Month navigation buttons remain visible when disabled but faded (`disabled:opacity-40 disabled:cursor-not-allowed`).
- **Logout Modal**: Full-screen modal portal (`z-[100]`) with `bg-scrim` backdrop, centered card (`bg-card border-hairline rounded-ledger`), `.btn-primary` and `.btn-secondary` actions, all with `min-h-[44px]` touch targets.
- **Loading Skeleton**: Plain server component (`app/(protected)/dashboard/loading.tsx`) mirroring navigation, stats grid, toolbar, ledger rows, and pagination with `animate-pulse` placeholder blocks (`bg-[color-mix(in_srgb,var(--ink)_10%,transparent)] rounded-ledger`).

---

---

## 7. New Application Page (/new): Split-Intake Form (IMPLEMENTED on redesign/new)

The `/new` application creation view uses a responsive split-intake layout:

- **Desktop Two-Column Grid**: Viewport at `lg` renders `grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-6 items-start`.
  - Left column (`340px`): Encapsulates job description input (`min-h-[10rem]`), model selection dropdown trigger and anchored popover menu, extraction trigger button, and model fallback badge.
  - Right column (`1fr`): Houses the manual application details form inside a `Panel` (`p-4 sm:p-6 space-y-4`): company, role, location, status select, salary/currency, priority select, fit scores, and notes textarea.
- **Local Mode Compaction**: When unauthenticated (`isLocal`), container width is capped at `max-w-4xl` (`${isLocal ? 'max-w-4xl' : 'max-w-7xl'} mx-auto px-4 sm:px-8 py-8`). The entire left extraction panel is omitted; the page displays a top Local Mode informational banner (`<Alert className="mb-6 flex items-center justify-between gap-4">`) followed by the centered single-column form.
- **Mobile 50/50 Action Row**: Below `lg`, the model selection trigger and extraction action button sit side-by-side in a 2-column grid (`mt-4 grid grid-cols-2 lg:grid-cols-1 gap-3 items-start`).
- **Full-Row Fallback Badge**: When model fallback triggers (`activeModelName && activeModelName !== preferredModel`), renders a full-width `Chip` spanning both mobile columns (`<Chip className="col-span-2 lg:col-span-1 w-full break-words border border-field-border text-ink normal-case tracking-normal">Falling back to {activeModelName}</Chip>`).
- **Reserved Analyzing Status Slot**: An always-rendered `<div className="min-h-5 text-center lg:text-right">` under the Extract button permanently reserves 20px (1.25rem) height. Renders `<span role="status" className="font-label text-xs uppercase tracking-wider text-muted-ink animate-pulse">Analyzing fit...</span>` during `isMatching`, otherwise renders the byte-identical free-uses counter (`{freeUses} of 5 free AI uses remaining`). Because slot height is permanently allocated, the Extract button never moves or shifts when analysis begins or ends on mobile or desktop.

---

## 8. Application Detail (/applications/[id]): Split-Rail Form (IMPLEMENTED on redesign/application-detail)

The `/applications/[id]` detail view implements direction B (split rail):

- **Desktop Split-Rail Layout**: Two-column layout on viewports at `lg` (`max-w-6xl mx-auto px-4 sm:px-8 py-8`, `grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 items-start`).
  - **Sticky Summary Rail (left, 280px)**: Encapsulated in a sticky `Panel` (`lg:sticky lg:top-6 p-5 space-y-4`). Houses a monospace section header (`Summary`), live status chip (`STATUS_CHIP[form.status]`), priority indicator, tabular Fit numerals (`role_fit` and `culture_fit` in `font-display text-2xl tabular-nums`), next action date (`formatMonthDay`), and active resume version.
  - **Three Form Panels (right, 1fr)**: The `<form id="application-detail-form">` groups fields into three `Panel` cards (`p-5` with `grid grid-cols-1 md:grid-cols-2 gap-5`):
    1. *Extracted details*: Company (shortened label), Role, Location, Salary (shortened label).
    2. *Tracking details*: Status select, Priority select, Applied date, Next action date, Follow-up date, and two 44px toggle cells (`Field variant="toggle"`) for Reminder enabled and Cover letter sent.
    3. *Evaluation and interviews*: Role fit, Culture fit, Job description textarea (`min-h-48 resize-y col-span-full md:col-span-2`), and Notes textarea (`min-h-48 resize-y col-span-full md:col-span-2`).
- **Header & Navigation**:
  - `PageHeader` with mono eyebrow `03 / APPLICATION`, serif heading (`form.role_title || 'Untitled application'`), and an action slot containing a `.btn-secondary` Delete button (`min-h-[44px]`).
  - Standalone `Link` back navigation (`<Link href="/dashboard" className="btn-secondary rounded-ledger min-h-[44px] min-w-[44px] ... aria-label="Back"><ArrowLeft ... /></Link>`) without `resolveBackNavigation` or `onClick` intercept, ensuring users deep-linking from reminder emails can always navigate directly to `/dashboard`.
- **Full-Bleed Sticky Save Bar**:
  - Outer container positioned outside `max-w-6xl` as a direct sibling in the page fragment: `sticky bottom-0 z-10 bg-card border-t border-hairline pb-[max(0.75rem,env(safe-area-inset-bottom))]`.
  - Inner container: `max-w-6xl mx-auto px-4 sm:px-8 pt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3`.
  - Form connection via HTML5 attribute: `<button type="submit" form="application-detail-form" ...>Save changes</button>`.
  - Single plain-text toast notification: `<p role="status" className={`text-sm ${toast.type === 'success' ? 'text-ink' : 'text-red-700 dark:text-red-400'}`}>{toast.message}</p>`. Replaces the old duplicate top-of-form banner toasts.
- **Delete Confirmation Modal**:
  - Full-screen `createPortal` modal (`z-[100]`) with `bg-scrim` backdrop, centered card (`bg-card rounded-ledger border-hairline p-6 max-w-md w-full`), and `role="dialog"` accessibility attributes.
  - Retains state machine (closing/closed states), Esc key listener, and `stopPropagation` backdrop click handler.
  - Delete button styled in red-700 light / red-800 dark (`bg-red-700 hover:bg-red-700/90 text-white dark:bg-red-800 dark:hover:bg-red-800/90 min-h-[44px]`), verified against WCAG AA in `contrast.mjs`.
- **Loading Skeleton**:
  - Server component `loading.tsx` mirroring the two-column grid layout, sticky summary rail, and three form panels with `animate-pulse` placeholder cells (`bg-[color-mix(in_srgb,var(--ink)_10%,transparent)] rounded-ledger`).

---

## 9. Layout and Motion (IMPLEMENTED)

- **Max Width**: Standardized `max-w-7xl mx-auto px-4 sm:px-8`.
- **Section Dividers**: Separated by explicit `border-t border-[var(--hairline)]`.
- **Hero**: Asymmetric 2-column layout (headline/CTAs left; interactive `FlowDemo` card right).
- **Mobile Stack**: Stacks into single-column flows on screens `< 1024px` (`lg:grid-cols-12`).
- **Fixed-Height Demo**: `FlowDemo.tsx` maintains rigid height (`h-[480px]` sm / `h-[540px]` lg / `h-[580px]` xl) to prevent layout shifts.
- **Motion Principles**:
  - CSS-first transitions (`0.15s ease`).
  - Animations pause off-screen via `IntersectionObserver` and document `visibilitychange` (`FlowDemo.tsx:112-132`).
  - `prefers-reduced-motion`: Cursors freeze and meter animations show final frame (`landing.module.css:114-123`).
  - Decorative animations use `aria-hidden="true"` with accompanying `.sr-only` descriptions.

---

## 10. Copy and Claims Rules (IMPLEMENTED)

- **Benefit-Led Voice**: Focus on calm execution and organization; avoid inflated AI hype.
- **Strict Verification of Claims**:
  - **Local Mode**: Operates **strictly offline with no AI features** (`new/page.tsx:109-122`, `api/extract/route.ts:50`). Copy must state: "offline tracking only, no account needed."
  - **Account Requirements**: AI extraction, resume matching, and email reminders require an account or BYOK.
  - **Privacy Claims**: Never claim "zero data transmission" (AI routes transmit text to Google or Groq). Never claim user BYOK keys are exempt from provider training without specifying that terms depend on the user's direct agreement with the provider (`docs/decisions.md:14-20`).
  - **License Line**: Footer must state `"MIT licensed"`, never `"All rights reserved"` (`SiteFooter.tsx:126`).
  - **Free AI Runs**: `"5 free AI runs"` claim depends on `profiles.free_ai_uses_remaining` (Default `5` in `docs/schema.md:20`).

---

## 11. Don'ts (IMPLEMENTED)

1. **NO Purple/Blue Gradients or Neon Glows**: Surfaces stay rooted in paper and ink.
2. **NO Glassmorphism**: Avoid `backdrop-blur` layers, translucent glass, or diffuse shadows.
3. **NO Stock Grids with Numbered Circles**: Use mono eyebrows (`01 /`) rather than floating circles.
4. **NO Emoji or Stock Icon Rows**: Use crisp Lucide SVG icons (`strokeWidth={1.5}` or `1.75`).
5. **NO Default Blue Buttons (`bg-blue-600`)**: Always use `.btn-primary` or `.btn-secondary`.
6. **NO Centered-Everything Layouts**: Preserve left-aligned editorial hierarchy.
7. **NO Accent as Text Color**: Never apply `text-[var(--accent)]` on light surfaces.
8. **NO Raw Hex Literals in Markup**: Reference `--paper`, `--ink`, `--card`, `--hairline` via tokens or utilities.
9. **NO Undefined Theme Utilities**: Never introduce classes like `bg-card` without verifying `--color-card` exists under `@theme` (Session 28 `bg-card` bug).
10. **NO Dead Plugin Classes**: Do not use `animate-in`, `fade-in`, `zoom-in`, or `prose-invert` unless `tailwindcss-animate` or `@tailwindcss/typography` are in `package.json`.

---

## 12. Guardrails for UI Work (IMPLEMENTED)

1. **iOS Zoom Guard**: Inputs and textareas must NOT have `text-xs` or `text-sm` on mobile (`new/page.tsx:657`, `ApplicationDetailClient.tsx:357`).
2. **Select + ChevronDown Pattern**: 8 native `<select>` elements use `appearance-none` + right padding + positioned `ChevronDown` (`new/page.tsx:669,707,756,781`, `ApplicationDetailClient.tsx:343,375,431,441`).
3. **Textarea Geometry**: Notes and descriptions enforce `min-h-48 resize-y` (`new/page.tsx:859`, `ApplicationDetailClient.tsx:489,493`).
4. **Sticky Save Bar Pattern**:
   - Outer container uses `sticky bottom-0 z-10 bg-card border-t border-hairline pb-[max(0.75rem,env(safe-area-inset-bottom))]`. Placed outside the page's width-capped container (`max-w-7xl` or `max-w-4xl`) as a direct child of the page fragment, spanning the full viewport width.
   - Inner flex row uses matching container constraint (`${isLocal ? 'max-w-4xl' : 'max-w-7xl'} mx-auto px-4 sm:px-8 pt-3 flex flex-col sm:flex-row sm:items-center gap-3`). Save button connects to the form via HTML5 `form="new-application-form"` attribute.
   - **Why sticky and not fixed**: `app/globals.css:45` `.animate-page-fade-in` (mounted on `app/(protected)/template.tsx`) defines `animation: pageFadeIn 0.25s ease-out forwards;` ending on `to { opacity: 1; transform: scale(1); }` (`app/globals.css:218`). The non-none `transform` property creates a new CSS containing block for all `position: fixed` descendants per the CSS spec, forcing a fixed save bar to be positioned relative to the page wrapper rather than the viewport. `position: sticky` anchors to the document scrolling context without being broken by the transform containing block.
   - **Plain-Text Toasts**: Save bar toast notifications render as unadorned paragraph elements `<p role="status" className={`text-sm ${toast.type === 'success' ? 'text-ink' : 'text-red-700 dark:text-red-400'}`}>{toast.message}</p>` inside a scrollable container (`flex-1 min-w-0 max-h-16 overflow-y-auto`). No alert boxes, borders, backgrounds, or decorative icons. On `/new`, the save success toast shows only until navigation completes because the page redirects immediately to `/dashboard` (`#61`).
   - **Status Typography**: Status and metadata indicators strictly use `.font-label` (`JetBrains Mono text-xs uppercase tracking-wider`).
5. **Status Badges**: Must be `inline-flex` without `w-full` (`DashboardClient.tsx:440`).
6. **Stacked Mobile Dashboard**: Tables transition to stacked cards on mobile (`thead hidden md:table-header-group`, `tbody block md:table-row-group`, `tr block md:table-row` in `DashboardClient.tsx:379,409,490`).
7. **Portal Modals**: Modals mount to `document.body` via `createPortal` with fixed positioning (`ApplicationDetailClient.tsx:520`, `ResumePreviewModal.tsx`, `UnsavedChangesModal.tsx`, `ConfirmDialog.tsx`, `LogoutButton.tsx`).
8. **Touch Targets**: Minimum 44px tap targets (`min-h-[44px]` in `LandingHeader.tsx:31`, `ThemeToggle.tsx:37`, `DashboardClient.tsx:247`, logout modal action buttons).
9. **Presentational Scope**: UI tasks must never touch data fetching, API routes, or RLS (`AGENTS.md:13`).
10. **Z-Index Stack**: Cookie banner (`z-40`), sticky nav (`z-30`), popovers / anchored dropdowns (`z-20`), overlay backdrops (`z-10`), modal portals (`z-[100]`). Never assign an ad-hoc z-value outside this ladder.
11. **Form Input & Grid Cell Contraction Guard**:
   - Form inputs (`variant="input"` in `Field.tsx`) must declare `w-full min-w-0 max-w-full`. Native date pickers (`<input type="date">`) enforce rigid intrinsic minimum content widths in WebKit/iOS Safari; `min-w-0 max-w-full` enables the input to shrink fluidly and strictly adhere to container bounds without overflowing.
   - Grid cell wrappers containing form controls inside CSS Grid containers must declare `min-w-0` to override the CSS Grid default `min-width: auto`, preventing intrinsic-size track blowout and cross-column overlaps on narrow viewports (`ApplicationDetailClient.tsx:625,646,663,676,689,702,715,731`).
12. **No Opacity on Text-Bearing Cards**: Never apply container opacity utilities (`opacity-50`, `opacity-60`) to cards, panels, or rows containing text (such as unavailable model cards or disabled options). Reducing container opacity degrades WCAG AA text contrast below acceptable thresholds. Instead, communicate unavailable or disabled states using dashed borders (`border-dashed border-hairline`), subdued status chips, or explicit status labels while maintaining full text opacity.
13. **Per-Panel Save Footer Pattern (Settings)**: Settings uses per-panel save footers (`SettingsFooter` + `SettingsSaveButton` with `w-full sm:w-auto sm:min-w-[176px] px-4 disabled:opacity-40 disabled:cursor-not-allowed`; there is NO spinner) rather than a viewport-docked sticky save bar. Global save bars are ill-suited to settings because saves are heterogeneous: profile, reminders, Daily goal, and preferred-model changes write to independent columns on `profiles` via direct client-side supabase updates in `SettingsClient.tsx`; BYOK keys and preferred provider use server actions in `actions.ts`; provider selection, preferred model, and theme write immediately on action/change via autosave; resume upload and deletion are discrete mutations; account deletion is an irreversible 3-step sequence. A single global save button would create ambiguous dirty state across unrelated concerns.

---

## 13. Verification Checklist for UI Work (IMPLEMENTED)

Every UI task must execute and report the following verification gates:
1. **WCAG AA Contrast**: Run relative luminance script on modified tokens/colors; text >= 4.5:1, borders >= 3.0:1.
2. **Dead-Class Scan**: Check all modified class strings against compiled `.next/static/chunks/*.css` and `.next/static/css/*.css`.
3. **Class-Only Proof (for retheming)**:
   - Report lines added that do not contain `"class"`.
   - Report dynamic className lines containing `${`, `?`, or `&&`.
   - Confirm zero changes to props, handlers, layout structure, or component logic.
4. **TypeScript & Linter**: `npx tsc --noEmit` exit 0; scoped ESLint on modified files passes.
5. **Production Build**: `npm run build` succeeds without CSS errors.
6. **Unit Tests**: `npm test` (all tests pass).
7. **Owner Terminal Merge Gate**: Merges and remote pushes occur strictly via owner terminal.
8. **Real-Device Pass**: Test on iOS Safari for tap targets, bottom clearance, and input zoom.

---

## 14. Direction for Full App Redesign (DIRECTION)

*Directional proposals pending owner review and approval per page:*
- **Page Headers**: Numbered mono eyebrow (`01 / DASHBOARD`, `02 / NEW`) and Fraunces serif heading (`.font-display`).
- **Ledger Tables**: Dashboard table becomes a true ledger sheet:
  - JetBrains Mono headers (`.font-label text-xs uppercase tracking-wider`).
  - Subtle hairline grid rules (`border-b border-hairline`).
  - Tabular numerals (`font-mono`) for dates, salaries, fit scores.
  - Compact row padding with hairline row-hover highlights (`bg-row-hover`).
- **Ruled Forms**: Form views styled as ruled accounting sheets with mono field indicators above hairline inputs.
- **Radii Unification**: Replace legacy rounded-xl/2xl panels with disciplined `rounded-sm` or `rounded-md`.
- **Empty & Loading States**: Clean terminal ledger skeletons with calm, conversational empty copy.
- **Signature Moments**: Re-use `DemoPanels` cards for match breakdowns and milestone celebrations.
- **Process Per Page**: 2 design directions as static previews $\rightarrow$ Owner picks $\rightarrow$ File-level plan $\rightarrow$ Implement $\rightarrow$ Verify $\rightarrow$ Owner merge.

---

## 15. Auth / Onboarding / Migrate Pages (IMPLEMENTED on redesign/auth-onboarding-migrate)

### Auth Layout (`app/(auth)/layout.tsx`)

- **Shell**: `flex min-h-screen flex-col items-center justify-center p-6 md:p-16 bg-paper`. No legacy `bg-gray-50 dark:bg-zinc-950`.
- **Back control**: Icon-only `<Link href="/" className="btn-secondary rounded-ledger min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 mb-4" aria-label="Back to home"><ArrowLeft className="w-4 h-4" aria-hidden="true" /></Link>`. No visible text, no title attribute. Left-aligned with the card edge inside the `max-w-[480px]` container.
- **Card**: `max-w-[480px] w-full bg-card border border-hairline rounded-ledger p-6`. No `rounded-xl shadow-md bg-white`.
- **Migrate card**: `max-w-[600px]` (wider to accommodate three action buttons).

### Login / Signup Pages

- **Eyebrow**: `font-label text-xs uppercase tracking-widest text-muted-ink` — reads "LOG IN" / "SIGN UP".
- **h1**: `font-display text-2xl font-normal text-ink`. No `font-bold text-gray-900`.
- **Subtitle**: `text-sm text-muted-ink` below h1.
- **Email input**: `<label htmlFor>` + `<input>` with `w-full min-w-0 max-w-full rounded-ledger border border-field-border bg-card text-base text-ink placeholder:text-muted-ink focus-ink px-3 py-2`.
- **Status slot**: `<p role="status" className="text-sm min-h-5">` — `text-red-700 dark:text-red-400` for errors, `text-ink` for success, always rendered to prevent layout shift.
- **Footer**: `border-t border-hairline pt-3.5`, button right-aligned `sm:min-w-[176px]`, `flex-col-reverse` below sm.
- **Submit button**: `btn-primary rounded-ledger min-h-[44px] sm:min-w-[176px] px-4`.
- **Cross-tab view**: Ink-outline box `w-12 h-12 border border-ink rounded-ledger` + `<Check strokeWidth={1.5}>`. No green circle, no `animate-in fade-in zoom-in`. CTA `btn-primary rounded-ledger min-h-[44px]`. `href="/migrate?intent=login"` and `href="/migrate?intent=signup"` preserved exactly.
- **Signup T&C**: verbatim copy preserved.

### Migrate Page (`app/(protected)/migrate/page.tsx`)

- **Card**: `max-w-[600px] w-full bg-card border border-hairline rounded-ledger p-6`, centered in `min-h-screen bg-paper`.
- **Eyebrow**: "MIGRATE" in `font-label`.
- **h1**: "Setting up your account" in `font-display text-2xl font-normal`.
- **Sparkles/animate-pulse icon**: removed.
- **Prompt div**: `animate-in fade-in zoom-in duration-300` removed; no replacement animation.
- **Action buttons**: All `rounded-ledger min-h-[44px] px-4`.
  - "Not mine – delete it": `btn-secondary border-red-700 dark:border-red-500 text-red-700 dark:text-red-400`. Red-outline, not amber.
  - "Skip for now": `btn-secondary`.
  - "Yes, add them": `btn-primary` when `intent === 'signup'`; `btn-secondary` when `intent === 'login'` or null. **Logic preserved exactly.**
- **Error box**: plain `<p role="status" className="text-sm text-red-700 dark:text-red-400">`. No amber background, no amber border.

### Onboarding Page (`app/(protected)/onboarding/page.tsx`)

- **Outer**: `relative min-h-dvh flex items-center justify-center p-4 sm:p-6 bg-paper`.
- **Backdrop**: `<OnboardingBackdrop />` — `absolute inset-0`, `aria-hidden="true"`, decorative faint 32px ruled grid on `--paper` using global `--hairline-subtle`. No DashboardClient, no scrim.
- **Card**: `relative z-10 w-full max-w-[760px] bg-card border border-hairline rounded-ledger overflow-hidden`.
- **Grid**: `md:grid-cols-[220px_1fr]`.
- **Rail (desktop ≥md)**: Numbered list of steps. Active step: `bg-[color-mix(in_srgb,var(--ink)_10%,transparent)] border-ink text-ink`. Inactive: `border-transparent text-muted-ink`.
- **Mobile**: `font-label` "Step N of 3" + 3 progress bars (`bg-ink` for done/active, `bg-hairline` for future). `aria-hidden` on bars.
- **Eyebrow**: "ONBOARDING" `font-label text-xs uppercase tracking-widest text-muted-ink` inside rail.
- **Main column**: `flex flex-col min-h-[29rem] md:min-h-[27.5rem] p-5` (measured equal-size floor matching Step 3 tallest state: 464px mobile / 440px desktop). Step body `flex-1`, footer `mt-auto`, guaranteeing steps 1, 2, and 3 render at an identical card size without height jumping.
- **h1**: `font-display text-2xl font-normal text-ink`, `aria-labelledby="onboarding-heading"` on `<main>`.
- **Subtitle**: step-conditional `text-sm text-muted-ink`.
- **Inputs**: `<label htmlFor>` + `w-full min-w-0 max-w-full rounded-ledger border border-field-border bg-card text-base focus-ink`.
- **Status slots**: `<p role="status" className="text-sm min-h-5 mb-2">` — `text-red-700 dark:text-red-400` on error, empty otherwise.
- **Footer**: `border-t border-hairline pt-3.5 mt-auto`, buttons `rounded-ledger min-h-[44px] px-4`.
- **Skip buttons**: `btn-secondary` (not raw gray text links). Equal width with primary at `sm:min-w-[176px]`.
- **Step 3**: `<ResumeUploader forceIsCurrent={true} onSuccess={() => router.push('/dashboard')} />` — unchanged props, no layout prop.
- **Logic preserved**: all handlers (`handleNameSubmit`, `handleTimeSubmit`), `isSavingRef`, `step` state, `detectedTz` effect, `router.push` targets — zero changes.

### OnboardingBackdrop (`components/onboarding/OnboardingBackdrop.tsx`)

Purely decorative ruled-paper backdrop. `aria-hidden="true"`, `absolute inset-0 overflow-hidden pointer-events-none select-none`. Renders:
- Background image: 32px × 32px ruled grid using `linear-gradient` with global `var(--hairline-subtle)`.
- No `DashboardClient`, no state, no data fetching, no focusable children, no scrim overlay. Fallback chosen after runtime gate and source audit found live DashboardClient carried fixed-position overlay backdrops and portal leak risks.

### Eyebrow Numbering Rule

- **Pre-auth pages** (login, signup, onboarding, migrate): eyebrows read LOG IN, SIGN UP, ONBOARDING, MIGRATE — **no numbers**.
- **Authenticated app pages**: `01 / DASHBOARD`, `02 / NEW`, `03 / APPLICATION`, `04 / SETTINGS` — numbers stay.

---

## 16. Known Gaps (IMPLEMENTED list)

- **Token Duplication**: Color tokens are declared in both `components/landing/landing.module.css` (`--landing-*`) and `app/globals.css` (`--*`). Unify into `globals.css` as single source.
- **Landing Hardcoded Literals**: In `components/landing/DemoPanels.tsx` and `landing.module.css`, `#121212` is hardcoded for text on `--landing-accent` buttons instead of referencing `var(--on-accent)`.
- **App Radii Inconsistency**: Legacy `rounded-lg`, `rounded-xl`, `rounded-2xl` have been migrated to `rounded-ledger` / `rounded-sm` across dashboard, application detail, Settings, auth/onboarding/migrate, terms/privacy, and modals/cookie banner; check remaining unvisited surfaces during future work.
- **Dead Plugin Classes**: References to `animate-in`, `fade-in`, `zoom-in`, `prose`, and `prose-invert` have been removed from auth, migrate, onboarding, legal pages, `UnsavedChangesModal`, and `ResumePreviewModal`.
- **Unused Hero Video Asset**: `public/videos/uppend-vid-demo.mp4` (~4.65 MB) remains in the repository after landing redesign.
- **Missing `metadataBase` & OG Image**: Next.js logs build warnings regarding unconfigured `metadataBase`, and OG images are pending creation.
- **Heatmap tile contrast (Group D)**: `scripts/ui-checks/contrast.mjs` evaluates all five tile levels (0–4) and the today-ring against `--card`; results are informational — no failing pair found at the chosen opacity ladder, but values should be re-verified if the tile ramp changes.
- **Button Primitive Has No Default Padding or Radius**: `components/ui/Button.tsx` does not bake in horizontal padding or border radius; callers must pass `px-4 rounded-ledger` explicitly (multi-line callers remain unaudited).
- **Delete and Logout Modals Hand-Roll Overlay**: `ApplicationDetailClient.tsx` delete modal and `LogoutButton.tsx` hand-roll their scrim/card markup instead of using `Dialog` (tracked in GitHub issue `#50`).
- **No `Dialog` Focus Trap or Focus Restore**: `Dialog` / `ConfirmDialog` / `UnsavedChangesModal` do not trap Tab focus or restore focus to the triggering element on close (tracked in GitHub issue `#51`).
- **Dismissed-Banner Blank Space on Legal Footer**: `app/(legal)/layout.tsx` uses `pb-40 sm:pb-44` to clear the fixed `CookieConsentBanner`; after dismissal, the footer retains the extra bottom blank space (accepted trade-off).
- **No `global-error.tsx`**: Root `app/error.tsx` handles route-level errors; `app/global-error.tsx` is intentionally deferred.
- **Empty States Not Revisited**: Existing empty states (such as `DashboardClient.tsx`) were not redesigned on `redesign/modals-states`.
- **Alert Success Tone Usage**: The `Alert` component's `success` tone (`border-ink bg-[color-mix(in_srgb,var(--ink)_10%,transparent)]`) is compiled and contrast-verified but currently unused across `/new` and `/applications/[id]` (save bar toasts on both pages are plain text; local mode and exhaustion banners use `default`).
- **Dead-Class Scanner Object-Literal Limitations**: `scripts/ui-checks/dead-class-scan.mjs` parses uppercase-named const declarations (`const [A-Z0-9_]+ = { ... }`) as class dictionary tables, causing any uppercase display-string maps (such as the former `STATUS_LABEL`) to produce false-positive dead-class errors. Conversely, object maps with lowercase or camelCase names (such as `toneStyles` in `Alert.tsx`) are ignored entirely by the scanner and require manual verification and compile proof via grep.
- **Form handleBlur isDirty Marking**: In `ApplicationDetailClient.tsx`, numeric score field blur handlers (`handleBlur`) unconditionally call `setIsDirty(true)` on every blur event regardless of whether the field value was modified (pre-existing behavior).
- **Unbroken Page Titles in PageHeader**: `PageHeader.tsx` heading does not include `break-words`. Extremely long unbroken application titles (e.g. URLs or single long strings) are untested for horizontal overflow.
- **STATUS_CHIP Token Map Duplication**: The `STATUS_CHIP` class dictionary is duplicated locally between `DashboardClient.tsx` and `ApplicationDetailClient.tsx` rather than shared from a single utility module.
- **Chip and Red-Outline Button Class Duplication**: Status chip class strings and red-outline button classes are duplicated locally inside `SettingsClient.tsx` rather than shared as extracted component primitives.
- **Daily Goal Snap-to-1**: In `SettingsClient.tsx`, the daily goal `onChange` handler uses `parseInt(...) || 1`, so clearing the field snaps the value back to 1 (pre-existing).

---

## 17. File Map (IMPLEMENTED)

All paths verified via `git ls-files`:

- **Tokens & CSS**:
  - `app/globals.css` (global tokens, `@theme inline`, `@layer utilities`, base hairline border reset)
  - `components/landing/landing.module.css` (landing tokens, ruled grid, ledger card, demo animations)
- **Typography**:
  - `lib/fonts.ts` (Fraunces and JetBrains Mono Google Fonts configuration)
  - `app/layout.tsx` (global font variable mounting on `<body>`)
- **Landing Components**:
  - `components/landing/LandingHeader.tsx`
  - `components/landing/LandingHero.tsx`
  - `components/landing/FlowDemo.tsx`
  - `components/landing/DemoPanels.tsx`
  - `components/landing/HowItWorks.tsx`
  - `components/landing/PrivacyNotice.tsx`
  - `components/landing/OriginStory.tsx`
  - `components/landing/SiteFooter.tsx`
- **Dashboard (redesign/dashboard branch)**:
  - `app/(protected)/dashboard/DashboardClient.tsx` (stats strip, ledger table, mobile card layout, toolbar, pagination)
  - `app/(protected)/dashboard/ActivityHeatmapDropdown.tsx` (token-based heatmap popover with 5-level tile ramp)
  - `app/(protected)/dashboard/loading.tsx` (static token-based loading skeleton server component)
  - `app/(protected)/dashboard/page.tsx` (server component; auth, data fetch, layout shell)
  - `components/LogoutButton.tsx` (logout trigger + scrim modal portal)
  - `components/ThemeToggle.tsx` (icon-only theme toggle, no title attribute)
  - `components/ui/Button.tsx`, `components/ui/Chip.tsx`, `components/ui/Panel.tsx`, `components/ui/PageHeader.tsx`, `components/ui/Field.tsx`, `components/ui/Alert.tsx`, `components/ui/Dialog.tsx`, `components/ui/ConfirmDialog.tsx` (shared UI primitives)
- **Modals, Cookie Banner & Root State Boundaries (`redesign/modals-states`)**:
  - `components/UnsavedChangesModal.tsx` (navigation guard modal on `Dialog`)
  - `components/ResumePreviewModal.tsx` (resume preview modal on `Dialog` `size="lg"`)
  - `components/CookieConsentBanner.tsx` (fixed `z-40` consent card)
  - `app/not-found.tsx` (root 404 page)
  - `app/error.tsx` (root client error boundary)
- **New Application (/new)**:
  - `app/(protected)/new/page.tsx` (split-intake form, model fallback badge, reserved analyzing slot, full-bleed save bar)
  - `lib/utils/navigation.ts` (`resolveBackNavigation` helper for history-aware back navigation)
- **Application Detail (/applications/[id])**:
  - `app/(protected)/applications/[id]/page.tsx` (server component; auth, data fetch, layout shell)
  - `app/(protected)/applications/[id]/ApplicationDetailClient.tsx` (split-rail layout, sticky summary rail, three form panels, toggle cells, full-bleed save bar, restyled delete modal)
  - `app/(protected)/applications/[id]/loading.tsx` (static token-based loading skeleton server component)
- **Settings (/settings)**:
  - `app/(protected)/settings/page.tsx` (server component shell; auth/profile fetch, sticky anchor rail `#account` through `#danger`, PageHeader `04 / SETTINGS`, back button)
  - `app/(protected)/settings/SettingsClient.tsx` (client component; six panels: account, reminders/goals, ai/keys, resumes, data export, danger zone; inline 3-step account deletion; bfcache guard)
  - `app/(protected)/settings/actions.ts` (server actions: saveApiKey, deleteApiKey, updatePreferredProvider; profile, reminders, daily goal, and preferred model use direct client-side supabase updates in SettingsClient.tsx)
  - `app/(protected)/settings/loading.tsx` (static token-based loading skeleton server component)
  - `components/settings/SettingsLayout.tsx` (`SettingsSection`, `SettingsGroup`, `SettingsRow`, `SettingsFooter`, `SettingsSaveButton`)
  - `components/ResumeUploader.tsx` (shared resume uploader supporting `'stacked'` and `'rows'` layouts)
  - `components/ClearLocalDataButton.tsx` (IndexedDB local wipe trigger)
  - `lib/utils/message-tone.ts` (`messageTone` helper for toast tone resolution)
  - `lib/utils/dropzone-state.ts` (`getDropzoneState` helper for resume uploader dropzone styling)
- **Legal (/terms, /privacy)**:
  - `app/(legal)/layout.tsx`
  - `app/(legal)/terms/page.tsx`
  - `app/(legal)/privacy/page.tsx`
  - `components/ThemeToggle.tsx` (used by the legal header)
- **Tooling**:
  - `scripts/ui-checks/contrast.mjs` (WCAG contrast checker for all token pairs including heatmap tile ramp Groups A–D)
  - `scripts/ui-checks/dead-class-scan.mjs` (scans TSX class strings against compiled CSS chunks)
  - `scripts/ui-checks/token-delta.mjs` (diffs token usage across a commit range)
- **Documentation**:
  - `docs/design.md` (this file; single source of truth for visual language)
  - `docs/architecture.md` (system architecture and conventions)
  - `docs/manifest.md` (documentation file index and token budgets)
  - `AGENTS.md` (operating constraints and design guidelines for AI agents)

---

## 18. Settings (/settings): Split-Rail Panels (IMPLEMENTED on redesign/settings)

The `/settings` view implements a split-rail panel layout:

- **Desktop Split-Rail Layout**: Two-column layout on viewports at `lg` (`max-w-6xl mx-auto px-4 sm:px-8 py-8`, `grid grid-cols-1 lg:grid-cols-[200px_1fr] gap-6 items-start`).
  - **Sticky Anchor Rail (left, 200px)**: The rail is `<nav aria-label="Settings sections" className="hidden lg:block lg:sticky lg:top-6">` containing six `<a>` links (`className="font-label text-xs uppercase tracking-wider flex items-center min-h-[40px] px-3 border-l-2 border-hairline text-ink hover:bg-row-hover hover:border-ink focus-ink"`) linking to six panel sections (`#account`, `#reminders`, `#ai`, `#resumes`, `#data`, `#danger`). It is NOT a Panel and has no `space-y-1`; navigation uses standard in-page fragment links without scroll tracking.
  - **Six Content Panels (right, 1fr)**: The right column renders the six `<SettingsSection>` articles with IDs matching the rail anchors:
    1. *Account (`#account`)*: Profile settings (name input, email display) and theme selector segmented control in order `Light`, `Dark`, `System`.
    2. *Reminders and goals (`#reminders`)*: Timezone (+Auto-detect), Send time, Applications per day, and Daily summary toggle; there is NO "reminder enabled toggle" in Settings.
    3. *AI and keys (`#ai`)*: Read-only free uses text (`"{n} of 5 remaining"`), active provider selector, encrypted BYOK key management (Google, Groq), and preferred model picker with model cards and chip family.
    4. *Resumes (`#resumes`)*: Resume management with `ResumeUploader` in `'rows'` layout and saved resume list with preview, default toggle, and delete actions.
    5. *Data export (`#data`)*: Three export cards for downloading user data in CSV, JSON, and XLSX formats.
    6. *Danger zone (`#danger`)*: Account deletion with inline 3-step progressive disclosure confirming by typing the account email (NO password step) and optional "Clear Local Data" trigger when IndexedDB data is present.
- **Header & Navigation**:
  - `PageHeader` with mono eyebrow `04 / SETTINGS`, serif heading `Settings`, and standalone `<Link href="/dashboard" className="btn-secondary rounded-ledger min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 mb-4" aria-label="Back"><ArrowLeft className="w-4 h-4" aria-hidden="true" /></Link>` back button.
- **SettingsLayout Primitives**: Standardized presentational building blocks (`SettingsSection`, `SettingsGroup`, `SettingsRow`, `SettingsFooter`, `SettingsSaveButton` with `w-full sm:w-auto sm:min-w-[176px] px-4 disabled:opacity-40 disabled:cursor-not-allowed`; NO spinner) ensuring consistent spacing, typography, and borders across all panels.
- **Per-Panel Save Model**: Profile, Reminders, Daily goal and preferred-model changes use direct client-side supabase `profiles` updates in `SettingsClient.tsx`; API keys and preferred provider use server actions in `actions.ts`. Each form is equipped with a right-aligned save button (`SettingsSaveButton`) and `role="status"` line. Autosave applies to provider selection, preferred model, and theme. Mutations for keys, resumes, and export execute immediately. No global save bar.
- **ResumeUploader Layout Prop & Dropzone**:
  - `layout?: 'stacked' | 'rows'` prop (`'stacked'` default for onboarding, `'rows'` for Settings).
  - Dropzone states: `idle` (`border-dashed border-field-border bg-card`), `selected` (`border-ink bg-[color-mix(in_srgb,var(--ink)_10%,transparent)]`), and `drag` (`border-ink bg-accent text-on-accent`).
  - Underlying file input has `absolute inset-0 h-full w-full cursor-pointer opacity-0` covering the dropzone, enabling native browser drop handling without `e.preventDefault()`.
- **Palette and Model Cards**:
  - Selected model card and selected dropzone use a 10% ink tint fill (`bg-[color-mix(in_srgb,var(--ink)_10%,transparent)] border-ink`).
  - Unavailable models use a dashed border (`border-dashed border-hairline`) without opacity to preserve WCAG AA text contrast.
  - Chip family: Preferred = solid ink chip (`bg-[var(--ink)] text-[var(--paper)]`), Unavailable = red-outline chip (`border border-red-700 dark:border-red-500 text-red-700 dark:text-red-400`), Current (on RESUMES, not "fallback") = ink-outline chip (`border border-ink text-ink`), all as inline classes in `SettingsClient.tsx` — NOT `.chip-interview`/`.chip-draft`.
  - Destructive actions: Red text (`text-red-700 dark:text-red-400`), red outlines (`border-red-700 dark:border-red-500`), confirm buttons (`bg-red-700 dark:bg-red-800 text-white`).
- **Danger Zone Inline Flow & Width Caps**:
  - Account deletion is handled entirely inline within the danger panel (no portal modal).
  - The initial delete card and both confirmation step blocks (`deleteStep === 1` and `deleteStep === 2`) are capped at `max-w-[480px]`.
  - Native `window.confirm` and `alert()` dialogs in `SettingsClient.tsx` and `ClearLocalDataButton.tsx` have been replaced on `redesign/modals-states` by `ConfirmDialog` and inline `role="status"` messages (`text-red-700 dark:text-red-400`). (See `docs/decisions.md` for historical context.)
- **Theme Segmented Control**:
  - Three-option segmented control in order `Light`, `Dark`, `System` styled with `rounded-ledger border border-field-border bg-card` with active segment highlighted via `bg-ink text-paper`.
- **Loading Skeleton**:
  - Server component `app/(protected)/settings/loading.tsx` providing token-based placeholder blocks (`animate-pulse bg-[color-mix(in_srgb,var(--ink)_10%,transparent)] rounded-ledger`).

---

## 19. Legal Pages (/terms, /privacy) (IMPLEMENTED on redesign/terms-privacy)

- **Direction A (Document)**: Single editorial column; eyebrow LEGAL has no number (pre-auth/legal rule).
- **Shell (`app/(legal)/layout.tsx`)**: Root `"min-h-screen flex flex-col bg-paper text-ink font-sans"`.
- **Header = landing/dashboard pattern**: `"w-full border-b border-hairline px-4 sm:px-8 py-3.5"` > `"max-w-7xl mx-auto flex flex-row items-center justify-between gap-2"`; brand on the left (`"flex items-center gap-2.5 min-h-[44px] shrink-0 focus-ink"`, aria-label `"Uppend Home"`, 28px logo `"rounded-sm object-contain"` with priority, wordmark `"text-lg font-semibold tracking-tight text-ink font-label"`); right nav aria-label `"Site"` holds `ThemeToggle` in a 44px wrapper; no Log in / Sign up links.
- **Back control**: Icon-only `btn-secondary` pattern (aria-label `"Back to home"`, href `"/"`, plain `Link`, not history-aware) in a `"w-full max-w-[680px] mx-auto px-5 sm:px-16 pt-6"` row between header and main.
- **Main**: `"flex-1 w-full max-w-[680px] mx-auto px-5 sm:px-16 pt-6 sm:pt-8 pb-12"` (about 67 characters per line at 16px).
- **Footer**: `"border-t border-hairline"` with nav aria-label `"Legal"` (`"max-w-[680px] mx-auto px-5 sm:px-16 pt-4 pb-40 sm:pb-44 flex flex-wrap items-center gap-x-6"`) holding three links (Terms of Service, Privacy Policy, Home) styled `"link-ink font-label text-xs uppercase tracking-wider inline-flex items-center min-h-[44px]"`. Static links, no current-page marking, no `usePathname`. `pb-40 sm:pb-44` clears the fixed `CookieConsentBanner` (measured height 138px at 390px and 139px at 768px/1280px, leaving `+22.4px` gap at 390px and `+21.2px` at 768px/1280px; after dismissal, the footer retains the extra blank space). The full `SiteFooter` is intentionally NOT used on legal pages.
- **Document elements**: Eyebrow `"font-label text-xs uppercase tracking-widest text-muted-ink"`; h1 `"font-display text-4xl sm:text-5xl font-normal leading-[1.1] mt-2 mb-3"`; last-updated `"font-label text-xs tracking-wider text-muted-ink mb-6"`; draft notice wrapper `"border border-field-border bg-card rounded-ledger p-4 mb-6"` with inner p `"text-sm leading-normal text-ink"` (hairline card, NOT yellow); section `"border-t border-hairline py-7"`; h2 `"font-display text-xl sm:text-2xl font-normal mb-2.5"`; body p `"text-base leading-relaxed"`; ul `"list-disc pl-5 space-y-2 marker:text-muted-ink text-base leading-relaxed"` (the ul that follows an introductory paragraph adds `"mt-3"`); li and strong carry no classes; inline external links keep `"link-ink"`.
- **Order**: Eyebrow, h1, last-updated, notice, sections (the notice moved below the date; its text is unchanged).
- **Dates are hard-coded strings**: Terms `"September 10, 2026"` (basis: commit ce9b8c8, the rebrand that changed the body text; the later theme commit 88be739 was class-only), Privacy `"December 23, 2026"`. Update a date only when the legal text changes.
- **Legal copy is frozen**: Any wording change needs explicit owner approval and a date update. Presentational changes are gated by a text-extraction hash of the prerendered `<main>` (tail hash from the first `<section>`, head literals, tag sequence).
- **Not used on legal pages**: prose, yellow, shadow, gray/zinc utilities, uppercase wordmark.
- **Mobile and dark frames were not previewed in the Design canvas**: Verify both themes in the device pass.

---

## 20. Dialog, ConfirmDialog, Cookie Banner, and State Pages (IMPLEMENTED on redesign/modals-states)

- **`Dialog` Primitive (`components/ui/Dialog.tsx`)**:
  - Props: `labelId`, `eyebrow`, `heading?`, `headerAction?`, `children`, `footer?`, `size?: 'sm' | 'lg'` (`'sm'` = `max-w-md`, `'lg'` = `max-w-4xl h-[85vh]`), `visible` (default `true`), `onBackdropClick?`, `className`.
  - Overlay: `fixed inset-0 z-[100] flex items-center justify-center p-4 bg-scrim transition-opacity duration-200`.
  - Card: `role="dialog"`, `aria-modal="true"`, `aria-labelledby={labelId}`, `bg-card border border-hairline rounded-ledger w-full flex flex-col`.
  - Header: `px-5 py-3.5 border-b border-hairline` with eyebrow (`font-label text-xs uppercase tracking-wider text-muted-ink`) and `headerAction`.
  - Body: `p-5 flex-1 min-h-0` with optional `h3` (`font-display text-xl font-normal text-ink mb-2`).
  - Footer: `px-5 py-3.5 border-t border-hairline flex flex-wrap justify-end gap-3`.
  - Portal requirement: Callers must wrap `Dialog` in `createPortal(..., document.body)` because `app/(protected)/template.tsx` applies a CSS `transform` that breaks `position: fixed`.
- **`ConfirmDialog` (`components/ui/ConfirmDialog.tsx`)**:
  - Props: `open`, `eyebrow`, `message`, `confirmLabel`, `cancelLabel` (default `"Cancel"`), `destructive`, `onConfirm`, `onCancel`.
  - Client component using `mounted` SSR guard and `createPortal(..., document.body)`; Esc and backdrop click cancel; Cancel uses `<Button variant="secondary" type="button" autoFocus className="px-4 rounded-ledger">`; message renders in `<p className="text-sm text-muted-ink whitespace-pre-line">{message}</p>`; destructive confirm uses `min-h-[44px] px-4 rounded-ledger bg-red-700 dark:bg-red-800 text-white font-medium hover:opacity-90 transition-opacity focus-ink` (same classes duplicated in `UnsavedChangesModal` `"Leave page"` and the application delete modal).
- **`UnsavedChangesModal` & `ResumePreviewModal`**:
  - `UnsavedChangesModal`: built on `Dialog`, eyebrow `"Unsaved changes"`, heading `"Leave this page?"`, `"Stay on page"` (`Button variant="secondary" px-4 rounded-ledger`, autofocus, measured 16px horizontal padding and 44px height) and `"Leave page"` (red destructive button); Esc and backdrop click cancel (owner-approved exceptions).
  - `ResumePreviewModal`: built on `Dialog` (`size="lg"`), eyebrow `"Resume preview"`, `X` close button (`aria-label="Close resume preview"`, 44px min touch target).
- **Cookie Consent Banner (`components/CookieConsentBanner.tsx`)**:
  - `<aside aria-label="Cookie consent" className="fixed inset-x-0 bottom-0 z-40 sm:inset-x-auto sm:bottom-4 sm:right-4 sm:max-w-[560px]">`; inner card `bg-card border-t border-hairline sm:border sm:rounded-ledger pb-[env(safe-area-inset-bottom)]`; eyebrow row `"Essential Cookies Only"`; `"Understood"` (`btn-primary`).
  - Measured height: 138px at 390px, 139px at 768px and 1280px; right edge equals `viewport width - 16` at `sm` and up.
- **Root State Boundaries (`app/not-found.tsx`, `app/error.tsx`)**:
  - `min-h-screen flex flex-col items-center justify-center bg-paper text-ink font-sans px-6 pt-6 pb-40 sm:pb-44` centered `<main>` with `max-w-[480px] bg-card border border-hairline rounded-ledger p-6` card, eyebrow `"Not found"` / `"Error"`, `h1` (`font-display text-2xl font-normal text-ink mt-2`), and `border-t border-hairline` action footer (`min-h-[44px] sm:min-w-[176px]`).
  - `app/error.tsx` is a `'use client'` boundary that logs `error` via `useEffect`, renders optional `error.digest` as `"Reference: {error.digest}"`, and never renders `error.message`. `app/global-error.tsx` is intentionally not created.
  - Note: `middleware.ts` redirects unauthenticated unknown URLs to `/login`, so the 404 card is only seen when signed in or on a public route.
- **Inline Status Errors (Replaced Native `confirm`/`alert`)**:
  - Replaced all 9 native `confirm(`/`alert(` calls across `DashboardClient.tsx` (1), `SettingsClient.tsx` (5), and `ClearLocalDataButton.tsx` (3); zero `confirm(`/`alert(` calls remain in `app/` or `components/`. Dashboard status-update failure and Settings resume/export errors render inline `<p role="status" className="text-sm text-red-700 dark:text-red-400">`.

---

## 21. Application Archives (`/archives`, `/archives/[id]`, and `ArchiveDialog`) (IMPLEMENTED in `#43`)

- **`ArchiveDialog` (`components/ArchiveDialog.tsx`)**:
  - Portal-based `Dialog` (`createPortal(..., document.body)`, `mounted` SSR guard) with eyebrow `"Archive applications"`.
  - Name `Field` (`variant="input"`, `maxLength={60}`, `text-base`), defaulting to `defaultArchiveName(new Date())` on open (`false -> true`).
  - Quick-select chips (`flex-wrap gap-2`, `min-h-[44px]`): `"All (N)"`, `"None"`, and per-status `"{Status} ({count})"` chips (`aria-pressed`, active `btn-primary` / inactive `btn-secondary`) with helper text `"Tap a status to archive only those applications. Tap more statuses to add them."`.
  - Scrollable `max-h-64` checkbox list showing all applications and footer `"{n} of {total} selected"`.
  - Default-checked `"Remove from dashboard after archiving"` checkbox with helper text `"Your streak, weekly count, goal and heatmap only count applications on your dashboard. Restoring an archive brings them back."`; when `!signedIn`, adds `"Local archives are stored in this browser only. Create an account to keep them across devices."`; submit button reads `"Archive and remove"` when checked and `"Create archive"` when unchecked.
- **`/archives` List (`app/(protected)/archives/page.tsx`, `ArchivesClient.tsx`)**:
  - Back `<Link href="/dashboard">` (`btn-secondary rounded-ledger min-h-[44px] min-w-[44px]`), `PageHeader` with eyebrow `"05 / ARCHIVES"` and title `"Past applications"`.
  - Local Mode (`!user`): loads via `fetchArchives(false)` in `useEffect` (`isLoading` starts `true`, showing `"Loading archives..."` and hiding the quota line until loaded) and renders a default-tone `Alert` (`"Local archives are stored in this browser only."` with `/signup` and `/login` links) above the list.
  - Both modes: quota summary `"{n} of 50 archives, {used} MB of 25 MB used"`, `Panel` list with archive name, `"{item_count} applications · {date}"`, `"Restore"` (`btn-secondary`) and `"Delete"` (red-outline) buttons opening `ConfirmDialog`.
- **`/archives/[id]` Detail (`app/(protected)/archives/[id]/page.tsx`, `ArchiveDetailClient.tsx`, `ArchiveDetailSkeleton.tsx`, `components/ArchiveSummary.tsx`, `components/ArchiveInsights.tsx`)**:
  - Shared `ArchiveDetailSkeleton.tsx` used by both `loading.tsx` and `ArchiveDetailClient` (`isLoading` starts `true` in both signed-in and Local Mode, fetching via `fetchArchiveById(!isLocal, archiveId)` and showing `"Archive not found"` when missing).
  - `PageHeader` with eyebrow `"05 / ARCHIVES"`, archive name as title, subtitle `"{n} applications archived on {date}"`, and `"Restore"` / `"Delete"` actions.
  - **`ArchiveSummary` (`components/ArchiveSummary.tsx`)**: Single `Panel` (`p-5`) with a one-sentence Fraunces summary (`"{total} applications between {from} and {to}. {replied} replied, {movedForward} moved forward, {offers} offer(s)."`), an equal-cell status strip (`grid-cols-3 sm:grid-cols-5 lg:grid-cols-9`, `Total` plus non-zero statuses, serif count over mono label, `min-h-[44px]`, active `bg-ink text-paper`, `aria-pressed`), and a hairline-separated `Milestones` block (Offers with `font-display text-xl` company and `chip-offer`, then compact Interviews and Screenings rows with `STATUS_CHIP`, or `"No offers or interviews in this archive."`).
  - **Tabs (`ArchiveDetailClient.tsx`)**: `role="tablist"` under `ArchiveSummary` switching between `Applications` (default) and `Insights` with `aria-selected`, `aria-controls`, roving `tabIndex`, `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard support, `min-h-[44px]`, and active `border-b-2 border-ink` underline. Clicking a status cell sets `statusFilter`, switches to `Applications`, and scrolls the toolbar into view (respecting `prefers-reduced-motion`).
  - **Applications Tab Toolbar & Table (`ArchiveDetailClient.tsx`)**: `Panel` toolbar with search `Field` (`variant="input"`, leading `Search` icon), status `Field` (`variant="select"`, `All` + 8 statuses), `"Showing X of N"`, active `"Status: {Status} x"` clear chip (`aria-label="Clear status filter"`), `"Clear filters"` button, and mobile `Sort by` select + direction toggle (`min-h-[44px]`). Desktop `<th>` headers (`Company`, `Role`, `Status`, `Applied`, `Fit`, `Priority`) are sortable buttons with `aria-sort` and reserved-width `ChevronUp`/`ChevronDown`; `w-14` chevron column stays non-sortable. Read-only `md:table-fixed` ledger, mobile cards below `md` (`min-w-0 break-words`), stable pre-sort/filter `__rowKey` expansion, expanded `<dl>` (`min-w-0 break-words [overflow-wrap:anywhere]`, notes `whitespace-pre-wrap`), `safeExternalUrl` for all job links, and empty-filter `Panel` (`"No applications match your filters."`).
  - **`ArchiveInsights` (`components/ArchiveInsights.tsx`)**: Single `Panel` (`p-5`), two-column `lg:grid-cols-2` (`items-start`) with hairline section dividers (`border-t border-hairline`) and no nested bordered cards:
    - `Outcomes`: 3-segment flex track (`10%` ink no-reply, `70%` ink rejected, solid `bg-ink` moved forward), 3-column serif-count/mono-label legend, rejection share sentence when replies exist, and current-status caveat.
    - `Sources`: Semantic table (`Applied`, `Replies`, `Reply rate`, `Offers`) with thin volume bar under source name and `"small sample"` mono tag when `count < 10`.
    - `Activity`: Zero-filled monthly vertical column chart (`h-32`, 1px `bg-hairline` stub for zero-count months, peak count label, `overflow-x-auto` when >12 months, capped at 60 months) with `"{x.x} applications per week (overall), peak {Mon YYYY} ({n})"` caption.
    - `Tech stack`: Top 8 technologies with thin percentage bar and `"{count} ({percent}%)"`.
    - `Application details`: Full-width bottom section combining `Average fit` (`Role x.x / Culture x.x (out of 5)`) and `Cover letter` (`Sent: n (r replies, p%); not sent: n (r replies, p%)`).
- **Known Gap (Eyebrow & Title Repetition)**:
  - `PageHeader` on `/settings` (`04 / SETTINGS` / `Settings`) and `/dashboard` (`01 / DASHBOARD` / `Welcome, ...`) repeats the section noun in eyebrow and title; `/archives` avoided this by pairing `05 / ARCHIVES` with `"Past applications"`. Harmonizing Settings/Dashboard is a future polish item.
