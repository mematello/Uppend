# Uppend — Architecture

## High-level structure
```text
app/
  page.tsx              → Public homepage, canonical, social metadata, and creator JSON-LD
  robots.ts             → Public crawler rules and sitemap URL
  sitemap.ts            → Homepage-only XML sitemap
  error.tsx             → Root client error boundary (logs error, optional digest, no error.message)
  not-found.tsx         → Root 404 page (middleware redirects unauthenticated unknown URLs to /login)
  (auth)/               → Login, signup, and shared auth layout
  (protected)/          → Workspace routes with authenticated and Local Mode flows as applicable
  (legal)/              → Static legal pages (Terms & Conditions, Privacy Policy) under a shared ledger shell layout (landing-pattern header with ThemeToggle, icon-only back control, minimal legal footer)
  api/
    extract/            → AI job-description extraction endpoint
    match/              → AI resume-fit analysis endpoint (Billing rides on extract)
    models/             → Returns available AI models and user BYOK provider state
    cron/reminders/     → Scheduled follow-up email job (triggered via external cron-job.org)
    account/delete/     → Account deletion and storage cleanup
    applications/migrate/ → Endpoint for migrating local applications to Supabase
    archives/           → Application archive CRUD, import (4 MB cap), and restore endpoints (/api/archives, /api/archives/[id], /api/archives/[id]/restore, /api/archives/import)
    reengagement/       → Unauthenticated no-login action-link redeem route calling redeem_reengagement_token via the standard client
    resumes/            → Resume upload and PDF/DOCX text extraction
components/
  landing/              → Modular marketing landing page sections (LandingHeader, LandingHero, FlowDemo, DemoPanels, HowItWorks, PrivacyNotice, SiteFooter, OriginStory, landing.module.css)
  settings/             → Shared settings layout primitives (SettingsLayout.tsx: SettingsSection, SettingsGroup, SettingsRow, SettingsFooter, SettingsSaveButton)
  onboarding/           → OnboardingBackdrop.tsx (faint 32px ruled grid decorative backdrop on --paper for onboarding flow)
  ui/                     Presentational primitives (Button.tsx, Chip.tsx, Panel.tsx, PageHeader.tsx, Field.tsx [variants: input, select, textarea, toggle], Alert.tsx, Dialog.tsx, ConfirmDialog.tsx)
  MobileNavMenu.tsx       Disclosure navigation menu on mobile screens
  ThemeToggle.tsx       → Dark/light mode toggle
  CookieConsentBanner.tsx → Fixed z-40 consent card (mobile bottom bar, sm: bottom-right card)
  ResumeUploader.tsx    → Shared component for resume uploads with layout prop ('stacked' for Onboarding, 'rows' for Settings) and native dropzone
  ResumePreviewModal.tsx→ Portal-based Dialog (size="lg") modal for previewing uploaded resumes
  UnsavedChangesModal.tsx → Portal-based Dialog guard modal for preventing loss of unsaved form edits (Esc/backdrop cancel, autofocused Stay on page)
  ClearLocalDataButton.tsx → Settings trigger for wiping IndexedDB local storage using ConfirmDialog and inline error status
  ArchiveDialog.tsx     → Portal-based Dialog for naming, selecting (status quick-select chips), and creating/removing application archives
  ArchiveSummary.tsx    → Presentational summary header, equal-cell status strip, and milestones block for /archives/[id]
  ArchiveInsights.tsx   → Presentational single-Panel insights view (outcomes, sources, monthly activity, tech stack, details) for /archives/[id]
lib/
  fonts.ts              → Display (Fraunces) and label (JetBrains Mono) Google Fonts loader with CSS variables
  site-url.ts           → Stable public production origin and homepage URL
  constants.ts          → Application constants and source resolution (resolveExtractedSource)
  utils/
    archive.ts          → Pure client-safe archive limits, name normalization, snapshot builder, selection, and formatting helpers (Zod-free)
    archive-insights.ts → Pure client-safe archive search, sort, breakdown, milestone, and monthly-series helpers (Zod-free, React-free)
    archive-schemas.ts  → Server-only Zod schemas and RPC error mapping for archive API routes
    local-archive.ts    → Pure client-safe local archive limits, sanitization, prepare, restore, import-classification, and migration-cleanup helpers (Zod-free)
    safe-url.ts         → URL allowlist helper (http/https only) for untrusted stored links
    status-chip.ts      → Literal STATUS_CHIP class dictionary and statusLabel helper
    email.ts            → Shared Nodemailer transporter (lazy-verified) for all system emails
    ledger-format.ts      Formatting and sorting utilities (averageFit, formatMonthDay, fitValue, compareNullsLast)
    navigation.ts         Navigation helpers (resolveBackNavigation)
    message-tone.ts     → Message tone helper (messageTone) mapping strings starting with case-sensitive "Error:" to 'error' tone, returning 'success' otherwise
    dropzone-state.ts   → Dropzone state calculation (getDropzoneState: 'idle' | 'selected' | 'drag')
  ai/providers.ts       → Source of truth for AI providers, display names, and client-safe helpers
  ai/models.ts          → Model selection, fallback, and error-parsing logic
  ai/guard.ts           → Pre-filter heuristic scanning for AI prompt injection defense
  ai/alerting.ts        → Operator alerting for AI model exhaustion and deprecation
  cache/                → Server-side unstable_cache wrappers (applications.ts, quotes.ts)
  supabase/             → Browser / server / service-role Supabase clients
  local/                → IndexedDB adapters (`db.ts` v3, `applications.ts`, `archives.ts`) for local-mode
  data-source.ts        → Data abstraction layer routing between Supabase and IndexedDB (dynamic-importing `local/archives.ts` when signed out)
docs/
  schema.md             → Database schema reference
  design.md             → Single source of truth for visual language, design tokens, and UI rules
scripts/
  ui-checks/              Local verification scripts (contrast.mjs, dead-class-scan.mjs, token-delta.mjs)
```

## Data model
- **`users`** & **`profiles`**: Tied to Supabase Auth. Contains `free_ai_uses_remaining` (protected by trigger).
- **`applications`**: Core entity (company, role, status, AI fit scores). Includes `currency`.
- **`resumes`**: References to user's uploaded PDFs in Supabase Storage.
- **`ai_model_usage`**: Internal tracking for Gemini rate limits (shared across concurrent requests).
- **`user_api_keys`**: Encrypted user-provided API keys for BYOK.
- **`system_events` & **`system_alerts_state`**: State tracking for deduplicating operator alerts.
- **`application_archives`**: User-named lossless JSON snapshots (`items` JSONB, `size_bytes`, `item_count`) created and restored via `SECURITY DEFINER` RPCs.

## Key conventions
- **State & Data Access**: Next.js App Router conventions with Server Components where possible.
- **Dashboard cached query projection**: `lib/cache/applications.ts` selects only `DASHBOARD_COLUMNS` (`lib/types.ts`), the cache `keyParts` are `applications-dashboard-` + `userId`, `tags` stay `applications-` + `userId` and are revalidated by the three mutation routes, consumers use `DashboardApplication` or `Pick<Application, 'created_at'>`, and local mode is unaffected.
- **Local-Mode Abstraction**: A unified data-source layer (`lib/data-source.ts`) handles transparent routing to either Supabase or IndexedDB based on authentication state (using dynamic `import('./local/archives')` when `!signedIn` so signed-in bundles stay lean). IndexedDB (`uppend_local`, `DB_VERSION = 3`) stores both `applications` and `archives` via shared `createStores(db)`, with `onversionchange` auto-close and 5000 ms `onblocked` timeout errors.
- **Security & RLS**: All Supabase tables use Row Level Security (RLS) scoping data to `auth.uid()`. `users`, `system_events`, `system_alerts_state`, and `action_tokens` have RLS enabled with no policies (blocking client access without explicit deny-all policies) and no client grants. Client roles (`anon`, `authenticated`) are revoked by default via `20261205000000` / `20261205000001` and granted only the minimum table privileges the app requires; every migration creating objects in `public` must explicitly revoke from `anon, authenticated` and grant only what is needed.
- **Free tier**: Profiles start with five lifetime credits. A single shared AI run consumes one credit at admission and can include extraction and resume matching. Client profile privileges cover editable fields. The balance is debited by the server-only admission RPC.
- **API Defense-in-Depth**: Server-side API routes explicitly re-scope database queries to the authenticated user, acting as a secondary defense layer alongside RLS.
- **PDF Resume Extraction**: Extraction runs directly in-process within `app/api/resumes/route.ts` (bypassing a previous subprocess model that failed Vercel bundling). It utilizes `pdf-parse` (and its underlying `pdfjs-dist` dependency), which requires browser canvas APIs even for text extraction. To support this in Vercel's Node runtime, we inject `@napi-rs/canvas` polyfills (`DOMMatrix`, `ImageData`, `Path2D`) into `globalThis`. Vercel deployment is stabilized via two settings in `next.config.ts`: `serverExternalPackages` (for the native canvas binaries) and `outputFileTracingIncludes` (to force the bundler to trace the dynamic `pdf.worker.mjs` path).
- **AI Prompt Injection Defense**: The combined `/api/extract` route screens job and resume input through `guard.ts` before sending to the model. Inputs are first passed through `normalizeForScan` (which strips zero-width characters and normalizes unicode homoglyphs to defend against bypass attacks) before heuristic scanning. At the prompt level, user inputs are isolated using XML-style delimiters (e.g. `<job_data>` and `<resume_data>`) with explicit system instructions to ignore commands within those blocks.
- **AI Calls & Fallback Classification**: API requests use a multi-model fallback chain (`gemini-3.5-flash` → `gemini-3-flash-preview` → `gemini-3.1-flash-lite` → `groq:openai/gpt-oss-120b` → `groq:openai/gpt-oss-20b`). Provider errors are strictly mapped to a 3-way classification (`errorClass`):
  - `TEMPORARY_PROVIDER`: Quota/demand/network/timeout issues (429/503/timeout). Retries the next model in the chain.
  - `PERMANENT_PROVIDER`: Deprecation or model retirement (404, or 400 with specific keywords). Can advance to the next model. Shared mode blocks the affected bucket for up to 30 days and can alert the operator.
  - `TERMINAL_EXECUTION`: Malformed requests or schema failures. Fails fast immediately without burning downstream model quota.
- **AI run**: `/new` sends one POST to `/api/extract` with a request ID and optional resume text. After shared admission, the server starts extraction and matching in parallel. The response can include successful extraction with a separate matching error. Shared admission records deduplicate repeated IDs without retaining inputs or results. An admitted run keeps its charge when result delivery fails. The page retains an uncertain submission in memory and retries its original inputs and ID, including at a displayed balance of zero. Reloading the page clears that pending state. BYOK resolves once per run and uses only the providers configured by the user. Standalone matching returns HTTP 410.
- **Operator Alerting**: The system actively pages operators via email (using Nodemailer/Gmail SMTP via `lib/utils/email.ts`) on critical AI failures. Alerts are triggered on model deprecation (`PERMANENT_PROVIDER`) and fallback chain exhaustion. Exhaustion alerts are deduplicated via a 1-hour sliding window suppressing duplicates, governed by a `record_exhaustion_event` RPC that locks a state row and trips at a >= 3 event threshold. The SMTP connection is "lazy-verified" (no handshake on import) so importing `alerting.ts` does not initiate a network connection.
- **Settings & BYOK**: The `app/(protected)/settings/` page includes a "Custom API Keys (BYOK)" section supporting multiple providers (e.g., Google, Groq). Users can securely override global limits and only see models for the providers they have keys for, driven by the `/api/models` endpoint.
- **Design System & Semantic Tokens**: A unified warm paper/ink design language spans marketing and application surfaces. Semantic tokens (`--paper`, `--ink`, `--accent`, `--card`, `--hairline`, `--row-hover`, `--muted-ink`, `--on-accent`, `--scrim`, `--field-border`, `--radius-ledger`) are declared in `app/globals.css` and bound to Tailwind v4 via `@theme inline` (`--scrim: rgba(18, 18, 18, 0.6)`, `--field-border: #8E887E` light / `#6E685D` dark, `--on-accent: #121212` both themes, `--radius-ledger: 0.125rem`). Design tokens in `components/landing/landing.module.css` alias these global tokens. Tailwind's neutral gray and zinc utility ramps are mapped directly to a stone palette with calibrated oklch lightness values for guaranteed text contrast (>= 4.5:1). A base border color reset in `@layer base { *, ::before, ::after { border-color: var(--hairline); } }` ensures bare `border` utilities render subtle hairline borders.
- **Global Typography**: Fonts are mounted at the root layout (`app/layout.tsx`): Geist (`--font-geist-sans`) provides the app body font, Fraunces (`--font-landing-fraunces` via `lib/fonts.ts` / `.font-display`) provides editorial display headings, and JetBrains Mono (`--font-landing-mono` via `lib/fonts.ts` / `.font-label`) provides label and monospace typography.
- **Shared Component Classes**: Reusable UI classes in `@layer utilities` in `app/globals.css`:
  - `.btn-primary`: Ink-filled pill/rounded buttons with light text in light mode and dark text in dark mode.
  - `.btn-secondary`: Card-backed neutral buttons with hairline borders and ink text.
  - `.link-ink`: Underlined links with ink text transitioning on hover.
  - `.focus-ink`: Focus rings matching `var(--ink)`.
  - `.ai-suggested`: 25% accent tint background with ink border and text for AI-suggested form values.
  - Status chips (`.chip-draft`, `.chip-applied`, `.chip-screening`, `.chip-interview`, `.chip-offer`, `.chip-rejected`, `.chip-withdrawn`, `.chip-ghosted`): Standardized hairline status badges.
- **Theme**: Dark mode is implemented via `next-themes` (system default + manual toggle in `ThemeToggle.tsx`).
- **Data Export & Privacy Controls**: Settings exposes a CSV/JSON/XLSX export and a 'Clear Local Data' IndexedDB wipe.
- **Auth & System Email Delivery**: Authentication emails, scheduled follow-up reminders (`/api/cron/reminders`), and operator alerts are all delivered via Gmail SMTP (`uppend.noreply@gmail.com`). The `/api/cron/reminders` endpoint is triggered every minute by an external scheduler (cron-job.org) using a Bearer token with `CRON_SECRET`.
- **Hosted Supabase Auth Configuration**: `supabase/config.toml` is local CLI config only and does not describe hosted Auth. Hosted dashboard (owner-reported): Free plan, Email provider only (no other providers), sign-ups allowed, Confirm email on, magic links and email OTP enabled (passwords not affected), anonymous sign-ins off, CAPTCHA off, custom SMTP (`uppend.noreply@gmail.com`), Site URL `https://mkro-uppend.vercel.app`, Redirect URLs `http://localhost:3000/**` only, OTP expiry 3600, email rate limit 30/hour, per-user email interval 60 s; hardened to minimum password length 12 with lower, upper, letters, digits, and symbols; leaked password protection (HaveIBeenPwned) requires Pro Plans and up and remains disabled/accepted while on Free (`auth_leaked_password_protection` warning).
- **Application Detail Architecture (`/applications/[id]`)**: Follows a two-column split-rail layout (`lg:grid-cols-[280px_1fr]`): a sticky summary rail (`Panel`) with live status chip, priority, tabular fit numerals (`font-display text-2xl tabular-nums`), next action date, and resume version; three form panels for extracted details, tracking details, and evaluation/interviews; and an external full-bleed sticky save bar (`sticky bottom-0 z-10 bg-card border-t border-hairline`) linked to the form via HTML5 `form="application-detail-form"`.
- **Settings Architecture (`/settings`)**: Follows a two-column split-rail layout (`lg:grid-cols-[200px_1fr]`): a sticky anchor rail (`page.tsx`) linking to six panel sections (`#account`, `#reminders`, `#ai`, `#resumes`, `#data`, `#danger`) rendered in `SettingsClient.tsx`. Save model is per-panel using `SettingsFooter` and right-aligned 176px `SettingsSaveButton` (Profile, Reminders, Daily goal, and preferred-model changes use direct client-side supabase `profiles` updates in SettingsClient.tsx; API keys and preferred provider use server actions in `actions.ts`); active provider, preferred model, and theme autosave on change; BYOK keys and resumes mutate immediately; export data is fetched on click via the browser RLS client and the export file is built client-side; account deletion is an inline 3-step progressive disclosure flow; pageshow event listener provides bfcache guards.
- **Settings AI preferences**. The model selector autosaves both preferences with the browser RLS client and updates the displayed model and provider only after the write returns exactly one profile row. A page-local guard covers initial model loading and model, provider, and key mutations through any resulting `/api/models` refresh. A failed model-list request clears the choices and shows an inline status. A successful fetch restores them. Provider and key server actions remain the persistence paths for their respective controls. See the [Settings model autosave decision](decisions.md#2026-12-23-confirmed-settings-model-autosave-7).
- **Analytics & Performance**: Vercel Analytics and Speed Insights are mounted once at the root layout level (`app/layout.tsx`) to track traffic and web vitals across the application.
- **Auth Callback Redirect**: `app/auth/callback/route.ts` ignores any `next` query parameter and derives the post-login target only from `resolveCallbackPath` in `lib/utils/auth-redirect.ts` (allowlisted `intent` values `login` and `signup`; target `/migrate` or `/migrate?intent=<value>`). Covered by `tests/auth-redirect.test.ts` and `tests/auth-callback-route.test.ts` (issue #52).
- **Application Archiving & Snapshotting (`#43`, Merge A)**:
  - `POST /api/archives` defaults `remove` to `false`, while `ArchiveDialog` defaults the remove checkbox to `true` and always sends explicit `ids` (never `null`).
  - `revalidateTag(\`applications-${user.id}\`)` is called on `/api/archives` `POST` only when `removed === true`, and always on `/api/archives/[id]/restore` `POST`.
  - `/api/archives/import` enforces a 4 MB raw-body cap (`4 * 1024 * 1024`) before `JSON.parse` to stay under Vercel's 4.5 MB limit.
  - Zod schemas live exclusively in server-only `lib/utils/archive-schemas.ts` (never imported in `lib/utils/archive.ts`) so client bundles do not pull `zod`.
  - `/archives` fetches metadata on the server (`app/(protected)/archives/page.tsx`) and passes `initialArchives` to `ArchivesClient` when signed in, while Local Mode fetches from IndexedDB in a `useEffect` (`isLoading` initial `true` for Local Mode); `/archives/[id]` fetches detail on the client in both modes and shares `ArchiveDetailSkeleton.tsx` with `loading.tsx`; `middleware.ts` allowlists `/archives` and `/archives/[id]` in `isPublicRoute`.
- **Local Mode Archives & Migrate-on-Signup (`#43`, Merge B)**:
  - `lib/local/archives.ts` implements `listLocalArchives`, `getLocalArchive`, `getAllLocalArchives`, `createLocalArchive` (atomic single-transaction readwrite over `archives` and `applications`), `deleteLocalArchive`, `restoreLocalArchive` (duplicate skipping by `lower(company_name)`, `lower(role)`, `date_applied` + field coercions), `getLocalDataCounts`, and `clearLocalApplications`, driven by pure rules in `lib/utils/local-archive.ts` (`50` archives, `1000` items, `3,670,016` bytes / 3.5 MiB body cap, `26,214,400` bytes / 25 MiB total cap).
  - `app/(protected)/migrate/page.tsx` reads `getLocalDataCounts()`, migrates applications first via `POST /api/applications/migrate` (which returns additive `failed_updates`), then imports archives one-by-one oldest-first via `POST /api/archives/import`, deleting each imported local archive immediately and keeping failed/stopped items via `planMigrationCleanup`.
  - `SettingsClient.tsx` (`getLocalDataCounts`) and `ClearLocalDataButton.tsx` account for both local applications and local archives.
- **Archive Detail Insights & Filtering (`#73`)**:
  - Client-only enhancement on `/archives/[id]` with no schema, API, or data-source changes; `lib/utils/archive-insights.ts` stays pure (no `zod` or `react`), `ArchiveSummary.tsx` and `ArchiveInsights.tsx` are presentational, and `ArchiveDetailClient.tsx` manages local search, status filter, sort, and `Applications`/`Insights` tab state.

## Public metadata and crawler endpoints

- **Origin and inheritance.** `lib/site-url.ts` provides `https://mkro-uppend.vercel.app`. The root layout uses it for `metadataBase` and retains the neutral site title and existing icons. Only `app/page.tsx` declares the homepage canonical, product title and description, Open Graph and X metadata, and JSON-LD. The origin is independent of request headers and generated deployment URLs.
- **Social card and structured data.** The homepage uses `/images/uppend-social-v1.png`, a public 1200 × 630 PNG of 64,792 bytes, with explicit Open Graph MIME type and dimensions, shared alt text, and an X large-image card. The static `WebSite` object identifies Marcus Oliver as its `Person` creator with GitHub and portfolio identity links. The JSON-LD serializer escapes `<`. These metadata fields draw only from fixed public values.
- **Crawl and index policy.** `app/robots.ts` allows crawling and advertises the absolute sitemap URL. `app/sitemap.ts` lists the canonical homepage only and omits modification timestamps. Auth, workspace, and draft legal layouts emit `noindex, follow`. This includes the guest workspace shells used by Local Mode. Privacy and Terms remain accessible pending `#9`. Keep the utility pages crawlable so their indexing directives can be read.
- **Middleware and security.** Exact `GET` and `HEAD` requests to `/robots.txt` and `/sitemap.xml` pass through before Supabase client creation. Near misses, other methods, and application routes continue through the existing rules. Auth, user scoping, RLS, storage, IndexedDB, AI quota admission, and deployment protection remain the access boundaries. Keep tenant data, session state, resumes, and AI output out of public metadata, structured data, images, and sitemap URLs.
- **Search Console setup.** Use the HTTPS URL-prefix property for the production origin. The homepage adds the verification tag when `VERCEL_ENV` is `production` and `GOOGLE_SITE_VERIFICATION` has a nonempty value. Provision the value through Vercel Production and redeploy so the prerendered head contains the tag. Check tag presence without logging the value, verify property ownership, submit `/sitemap.xml`, and inspect the canonical homepage. Monitor results in Search Console after submission.
- **Verification and rollback.** Run the [synthetic SEO HTTP regression](../tests/seo-http.md) with the standard build and test gates, then check anonymous production HTML, image responses, crawler endpoints, and redirects after an approved release. If a regression requires rollback, prepare a scoped fix on top of the hardened release. Keep both retired dashboard files and their old references removed. For a social regression, retain the approved static PNG or remove the affected social tags. For a crawler routing regression, remove the affected document endpoint and exact middleware exception together. Review the diff for preserved auth, Local Mode, deployment protection, and `#68` quota safeguards before redeploying. If the verification tag changes, coordinate Search Console re-verification with the owner. No database or history rewrite is required.

## AI run deployment and rollback

GitHub deployment record `8778254224` confirms a successful Vercel Production-target build for merge `46e2bbd14ad6791522897307cf1e355566fb211d`. Separately, owner-supplied Vercel inspection JSON showed `READY`, target `production`, and `/api/extract` `timeout: 300` seconds, runtime `nodejs24.x`, region `hnd1` and memory `2048 MB`. The inspection JSON omitted the commit SHA. The owner confirmed production smoke passed after the temporary firewall denial was lifted. Two sampled legacy generated URLs redirected anonymous root requests to Vercel sign-in. Verification of full legacy deployment protection remains **UNVERIFIED**, including aliases, previews and exceptions.

1. Review the quota migration before applying it through the Supabase SQL editor. Check aggregate counts of balances below zero or above five. Pause for a separate balance decision if either count is nonzero. The migration validates the invariant transactionally and preserves stored balances.
2. Apply the database migration before promoting the combined-route build. The older extraction build can still use the existing debit RPC during the transition. The Next.js build emits a 300-second `maxDuration`. Before opening traffic, use `vercel inspect <deployment-url> --json` on the intended deployment and confirm the extraction function's effective `timeout` is 300 seconds. The route stops waiting for work after 255 seconds, and each provider call retains its 45-second timeout. The whole-run limit can cut off a long fallback chain, and a platform or transport failure after admission can leave a paid run with no delivered result.
3. At cutover, prevent new AI requests from reaching every previous deployment that shares production provider credentials. Include direct deployment URLs, custom aliases, and previews with shared credentials. Allow in-flight requests to drain through the effective platform timeout before declaring the cutover complete. Verify the legacy URLs are blocked and have stale browser tabs reload to load the combined client. Promotion alone leaves old deployments reachable in some configurations.
4. For an incident, deploy the hardened build with AI runs paused using `UPPEND_AI_RUNS_PAUSED=1`. Wait for in-flight invocations and keep legacy deployment URLs protected. Restore a pre-cutover build only after blocking both AI POST routes across all reachable domains and deployment URLs. If that coverage cannot be guaranteed, keep the hardened build paused and revoke both old shared credentials at the providers to contain shared spend on reachable stale URLs. Keep profile protections, admission records, and balances in place. Restore AI traffic after re-verifying the hardened app, database privileges, and legacy deployment protection.

Shared provider counters measure validated results for availability and fallback. They remain advisory and can lag concurrent calls. Best-effort counter write failures leave valid results intact. Credits are charged at admission. The app offers no automatic refund or replay of model output, and an ambiguous request can reuse its ID while the original page state is still available.

## Known constraints
- **Function region**: Set in the Vercel dashboard (`hnd1`, co-located with Supabase Tokyo `ap-northeast-1`; Vercel Hobby plan allows a single region); `vercel.json` mirrors it.
- **Gemini Rate Limits**: Requests can hit quota limits (`429`) or demand limits (`503`), necessitating the multi-model fallback design.
- **Client/Server Boundary**: API keys never touch the browser; all AI calls are handled securely in Next.js API routes.
- **Cron Scheduling limits**: Vercel Hobby plan restricts native cron jobs (`vercel.json`) to run at most once daily. As a result, the application relies on an external scheduler (cron-job.org) to handle high-frequency recurring tasks like the minute-resolution reminder emails.
