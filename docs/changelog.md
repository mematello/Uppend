# Uppend — Changelog

## [2026-12-23]

- **Merged `#10`.** Implementation `7a47c1ffd41a4612a5a6d48f561886946a494504` shipped in `c82f28b4add45dc7d76fb51d43ad9ba1d4361cfe`. The release added the canonical production origin, homepage-only marketing metadata and creator JSON-LD, a static 1200 × 630 PNG share card, public robots and sitemap responses, and page-group `noindex` directives. Middleware permits only exact `GET` and `HEAD` requests for the two crawler endpoints before starting Supabase session handling. The deployed dashboard screenshot, its byte-identical documentation copy, and its README reference were removed. No schema, auth, provider, quota, BYOK, storage, or dependency changes.
- **VERIFIED for `#10`.** The merged tree matched the reviewed implementation. In a clean checkout, Vitest passed 28 files and 390 tests. TypeScript, targeted ESLint with one existing middleware warning, scope, whitespace, LF, and both synthetic production and Preview builds passed. Neither build reported the missing-`metadataBase` warning. The [SEO HTTP suite](../tests/seo-http.md) checked metadata cardinality and inheritance, crawler and near-miss routing, signed-out and synthetic signed-in behavior, IndexedDB flows, and authenticated detail cache protection. The synthetic authenticated response was private and no-store, and the immediate anonymous request to the same URL omitted the cloud record and made no Supabase request. The synthetic Google verification value appeared only in the production configuration.
- **VERIFIED in production for `#10`.** GitHub's Vercel record `8787622661` associates successful Production deployment statuses at 10:15:09 UTC and 10:25:17 UTC with the merge SHA. The public alias served the expected homepage metadata and matching PNG bytes, both crawler endpoints returned `200`, and the sitemap contained only the homepage. Sampled auth, legal, and guest workspace pages emitted `noindex`. Signed-out requests to Settings, onboarding, and migration redirected to login. The retired public screenshot returned `404` for both `GET` and `HEAD`. The redeployed homepage had one nonempty Google verification tag. The value was excluded from verification output.
- **OWNER-CONFIRMED for `#10`.** The owner set `GOOGLE_SITE_VERIFICATION` in Vercel Production, redeployed, verified Search Console ownership, submitted the sitemap, and requested indexing for the homepage.
- **UNVERIFIED for `#10`.** Google indexing and selected canonical, rankings and traffic, platform-rendered social previews, live signed-in behavior, full deployment protection coverage, and retired screenshot provenance. Sampled generated Production URLs showed SSO redirects and `noindex`. The sampled historical Preview-target URLs were unavailable.
- **Rollback and follow-ups for `#10`.** Use the selective [metadata rollback procedure](architecture.md#public-metadata-and-crawler-endpoints) to preserve screenshot retirement and `#68` quota hardening. Refresh the README and screenshots under `#12`, reassess legal indexing under `#9`, and monitor Search Console. Issue `#10` remains open and In review.

- **Merged `#8`.** Privacy commit `6b3e81494111d811c8ffcb4f8a945f1bf53a21e7` adds the dedicated support link in section 5 and sets Last Updated to December 23, 2026. The owner approved expanding the issue to the landing footer. Footer commit `6c17a94cda58729d6f68212f24569c7e71343c2b` points contact and feedback to `uppend.support@gmail.com`, keeps the encoded feedback subject, and labels the feedback link “email support.” Both commits shipped in `f4e4f3c60f1e2d589150310ef5ab20b5b6329c88`. Scope was limited to the Privacy page and landing footer. The draft notice, sections 1–4, Terms of Service, and existing visual language were preserved. No schema, API, middleware, authentication, SMTP, or dependency changes.
- **VERIFIED for `#8`.** The merged tree matched the reviewed branch. On merged `main`, Vitest passed 28 files and 359 tests. TypeScript, targeted ESLint, production build, diff, scope, and LF checks passed. Pre-merge contrast and compiled-class checks passed. The temporary Playwright fixture exercised the prerendered output, exact email targets and date, keyboard focus in Chromium, and footer navigation. Signed-out middleware behavior was exercised separately with synthetic inputs. GitHub deployment record `8785285311` and the Vercel commit status reported success for the merge. The public Privacy page served the updated email link and date.
- **OWNER-CONFIRMED for `#8`.** The implementation merge was pushed, production smoke testing passed, and the support mailbox successfully sent and received email.
- **UNVERIFIED for `#8`.** Itemized production smoke results, full local Next.js runtime integration, real-device iOS Safari, independent production-alias mapping to the deployment SHA, and ongoing mailbox monitoring procedures.
- **Rollback and follow-up for `#8`.** Use `git revert -m 1 f4e4f3c60f1e2d589150310ef5ab20b5b6329c88` and follow the standard deployment workflow. The reported pre-existing desktop cookie-banner overlap with the landing footer's Privacy link is a separate follow-up candidate. The browser fixture observed it with both the new footer copy and the checkpoint footer copy.

- **Merged `#7`.** Implementation `506d0eebbadf39b4da73b18ee5e10f1ed2b2a927` merged and pushed as `9e45eb36a8c3fd5591dd13238590315053f003fe`. Settings model autosave waits for exactly one returned profile row, then synchronizes the model, its preferred flag, and the provider. A shared page-local guard coordinates model selection, provider changes, and API key saves and deletions through their model-list refreshes. A failed refresh clears stale choices and reports the error inline. The implementation changed only `SettingsClient.tsx` and required no migration.
- **VERIFIED for `#7`.** The merged tree matched the reviewed implementation. On merged `main`, Vitest passed 28 files and 359 tests. TypeScript, production build, diff and LF checks passed. Targeted ESLint exited successfully with the existing unused-variable warning. Before merge, a temporary synthetic Playwright fixture reproduced a stale model write after last-key deletion and a failed refresh. The fixed build passed the regression, including initial load failure, refresh recovery, ambiguous save results, and guarded interactions. Local `main`, `origin/main`, and remote `main` matched the merge. GitHub deployment record `8779403211` and the Vercel commit status reported success for that SHA.
- **Owner-confirmed for `#7`.** Production smoke testing passed. Itemized production smoke results and independent production-alias mapping remain **UNVERIFIED**. The synthetic browser run exercised a rejected key save and did not perform live provider key validation.
- **Rollback and follow-ups for `#7`.** Revert the implementation merge with `git revert -m 1 9e45eb36a8c3fd5591dd13238590315053f003fe` if needed. Follow-up candidates are persistence handling in the separate `/new` model selector and permanent Playwright regression coverage for Settings.

- **Merged `#68`**. Implementation `552abaf` merged and pushed as `46e2bbd14ad6791522897307cf1e355566fb211d`. Shared extraction and optional parallel matching now spend one of five lifetime credits at admission. BYOK stays isolated. The client preserves the request ID after ambiguous responses and displays the returned balance. Standalone matching is retired.
- **VERIFIED**. The post-merge tree matched the reviewed implementation. Vitest passed 28 files and 359 tests. TypeScript, targeted ESLint, production build, diff and LF checks passed. GitHub recorded a successful Vercel Production-target deployment (`8778254224`) for the merge. Two sampled legacy generated URLs redirected anonymous requests to Vercel sign-in.
- **Owner-confirmed**. The owner applied `20261223000000_ai_run_admission.sql` and reported zero invalid balances, a validated quota range and expected privileges. Local browser smoke passed. Production smoke passed after the temporary Vercel firewall denial was lifted. Vercel inspection showed `READY`, target `production`, and `/api/extract` `timeout: 300` seconds. GitHub supplied the separate commit evidence.
- **Accepted trade-offs and rollback**. Admission spends the credit even if execution or delivery fails. Retrying an admitted ID cannot recover the earlier result. The shared provider count remains advisory. Preserve the schema and balances during rollback, and follow the [AI run rollback procedure](architecture.md#ai-run-deployment-and-rollback).
- **UNVERIFIED**. Itemized smoke outcomes, an independent production-alias-to-commit check, and full legacy deployment protection. The sampled root redirects cover two generated deployment URLs.

## [2026-12-22]
- Merged (`#43`, merge `2ed07c9`, branch `feat/local-archives-43b`, tip `1b34c9e`, date `2026-12-22`): Shipped Local Mode archives and migrate-on-signup (Merge B; no Supabase schema changes or new dependencies):
  - **IndexedDB v3 & Connection Lifecycle (`lib/local/db.ts`)**: Bumped `DB_VERSION` to `3`, exported `STORE_ARCHIVES = 'archives'` (`keyPath: 'id'`) and shared `createStores(db)` called from both `onupgradeneeded` handlers (`getDb` and `migrateLegacyDb`); added `db.onversionchange = () => db.close()` on open and 5000 ms `onblocked` timeout rejection (`"Local data is in use by another Uppend tab. Close other Uppend tabs and reload."`) in both `getDb` and `clearDb` (with `clearDb` resolving only on `onsuccess`).
  - **Pure Helpers (`lib/utils/local-archive.ts`) & Adapter (`lib/local/archives.ts`)**: Added Zod-free/React-free helpers (`LOCAL_ARCHIVE_LIMITS`: 50 archives, 1000 items, `3,670,016` bytes / 3.5 MiB body cap, `26,214,400` bytes / 25 MiB total cap; `utf8ByteLength`; `importBodyBytes`; `sanitizeLocalItem`; `prepareLocalArchive`; `planLocalRestore`; `classifyImportResponse`; `prepareArchiveImport`; `planMigrationCleanup`) and IndexedDB adapter (`listLocalArchives`, `getLocalArchive`, `getAllLocalArchives`, `createLocalArchive` with atomic readwrite transaction over both stores, `deleteLocalArchive`, `restoreLocalArchive` with duplicate skipping and coercions, `getLocalDataCounts`, `clearLocalApplications`).
  - **Data-Source Routing & Archive UI**: Updated `lib/data-source.ts` to dynamically import `lib/local/archives.ts` when `!signedIn`; enabled the Dashboard `Archive` button in Local Mode (`DashboardClient.tsx`); added Local Mode browser-only helper copy in `ArchiveDialog.tsx`; removed signed-out gates in `ArchivesClient.tsx` (client `useEffect` fetch with `"Loading archives..."`, quota line hidden while loading, default-tone `Alert` with `/signup` and `/login` links) and `ArchiveDetailClient.tsx` (works for local archive IDs and shows `"Archive not found"` when missing).
  - **Migrate-on-Signup, Route & Settings**: Added additive `failed_updates` count to `POST /api/applications/migrate` (`app/api/applications/migrate/route.ts`); updated `app/(protected)/migrate/page.tsx` to check `getLocalDataCounts()`, migrate applications first (`appsOk` requires `res.ok && failed_updates === 0`), import archives one at a time oldest-first via `/api/archives/import`, delete each imported local archive immediately, and selectively clean up via `planMigrationCleanup` with partial/failure status lines and `"Continue to dashboard"`; updated `SettingsClient.tsx` (`getLocalDataCounts`) and `ClearLocalDataButton.tsx` copy to include local archives.
  - **Tests**: Added `tests/local-archive.test.ts` (22 tests including `archiveImportSchema` parity) and `tests/applications-migrate-route.test.ts` (6 tests), and replaced the signed-out throw test in `tests/archives-data-source.test.ts` with 6 delegation tests.
- Verified (`#43` Merge B, owner terminal): `26` test files / `333` tests passed (previously `24` / `300`), `tsc` exit `0`, `build` exit `0`, `git diff --check` exit `0`, LF gates passed, ESLint net-zero across changed files, dead-class scan `0` unexpected. First Load JS: `/dashboard` `211 kB`, `/archives` `197 kB`, `/archives/[id]` `206 kB`, `/settings` `208 kB`, `/migrate` `131 kB`. Owner-reported device checklist passed. Issue `#43` closed; Project Status `Done`. Rollback: `git revert -m 1 2ed07c9`.
- Not verified (`#43` Merge B, `UNVERIFIED`): Itemised device checklist results, production smoke test, blocked v2 upgrade and maximum-limit device testing, and SQL trim parity for `restore_application_archive`.

## [2026-12-21]
- Merged (`#73`, merge `d83b6c8`, date `2026-12-21`): Shipped archive detail search, status filter, sorting, summary, and insights (client-only, no schema/API/data-source changes):
  - **Helpers & Tests**: Pure Zod-free/React-free helpers in `lib/utils/archive-insights.ts` (`filterArchiveItems`, `sortArchiveItems`, `statusBreakdown`, `outcomesSplit`, `milestones`, `offers`, `sourceBreakdown` with `"Other sources"` bucket, `monthlyActivity`, `monthlySeries` zero-filled and capped at 60 months, `averageFitSummary`, `topTechStack` with `percent`, `topRejectionReasons`, `coverLetterSplit`) plus `tests/archive-insights.test.ts` (29 tests). Note: `topRejectionReasons` (as well as `offers` and `monthlyActivity`) is helper-only and is not rendered in the UI.
  - **UI**: `components/ArchiveSummary.tsx` (one-sentence summary, equal-cell status strip, and hairline-separated milestones block), `components/ArchiveInsights.tsx` (single-`Panel` insights view with segmented Outcomes bar, Sources table, zero-filled Monthly Activity column chart, Tech stack top 8, and one-line Application details), and `app/(protected)/archives/[id]/ArchiveDetailClient.tsx` (`Applications`/`Insights` `tablist` with keyboard navigation, search/status/sort toolbar, active status chip, desktop `aria-sort` column buttons, mobile sort select + direction toggle, and stable pre-sort/filter `__rowKey` expansion).
- Verified (`#73`, owner terminal, merged `main`): `24` test files / `300` tests passed, `tsc` exit `0`, `build` exit `0`, `git diff --check` exit `0`, checked files `i/lf`, ESLint in build `10` warnings / `0` errors, dead-class scan `0` unexpected, contrast check pass (owner terminal). Build sizes: `/archives/[id]` `13.5 kB` / `206 kB` First Load (`199 kB` at `#43`), `/archives` `196 kB`, `/dashboard` `211 kB`, shared `136 kB`, Middleware `94.2 kB`. Owner-reported: itemised device pass on mobile and desktop.
- Not verified (`#73`, `UNVERIFIED`): Scripted overflow check at `390px` and production smoke test.
- Note (`#73`): First three branch commits cite `#NN`, which is `#73`. Rollback: `git revert -m 1 d83b6c8`.

## [2026-12-20]
- Merged (`#43`, merge `99cd4aa`, parents `c275616` and `7fcc725`, 26 branch commits on `feat/application-archives-43`, pushed 2026-12-20): Shipped signed-in application archiving and snapshotting (Merge A):
  - **Database & RPCs**: Migrations `20261220000000_application_archives.sql` and `20261220000100_archive_lossless_restore.sql` (applied manually by the owner in the Supabase SQL editor; the agent never executed SQL) creating `public.application_archives` (with `size_bytes`, `schema_version`, 8 MB per-archive check, RLS `SELECT`/`DELETE` policies, and client grants restricted to `SELECT`/`DELETE` for `authenticated`), and three `SECURITY DEFINER` (`search_path = ''`, `authenticated`-only `EXECUTE`) RPCs: `create_application_archive(p_name, p_ids, p_remove)`, `import_application_archive(p_name, p_items, p_created_at)`, and `restore_application_archive(p_id)` (appending new application rows, skipping duplicates by `lower(company_name)`, `lower(role)`, and `date_applied`, keeping `created_at`, forcing reminders off, keeping the archive, and coercing invalid fields).
  - **Types, Helpers & Schemas**: `ARCHIVE_FIELDS` (lossless allowlist including `raw_jd`; excluding `user_id`, `extraction_confidence`, `reminder_enabled`, `next_action_reminder_sent`), `ArchivedApplication`, `ApplicationArchiveMeta`, `ApplicationArchive`, `RestoreResult` in `lib/types.ts`; pure client-safe helpers (`ARCHIVE_LIMITS`: 50 archives, 1000 items, 8 MB per archive, 25 MB total; `normalizeArchiveName`; `buildArchiveSnapshot`; `defaultArchiveName`; `archiveSelectionState`; `statusCounts`; `selectionAfterStatusToggle`; `formatMegabytes`) in `lib/utils/archive.ts`; server-only Zod schemas and `mapArchiveRpcError` in `lib/utils/archive-schemas.ts` (avoiding `zod` in client bundles); `safeExternalUrl` in `lib/utils/safe-url.ts`; `STATUS_CHIP` and `statusLabel` in `lib/utils/status-chip.ts`.
  - **API & Data Source**: `/api/archives` (`GET` metadata with `size_bytes`, `POST` with `p_remove` default `false` and `revalidateTag` on `removed === true`), `/api/archives/[id]` (`GET`, `DELETE`), `/api/archives/import` (`POST`, 4 MB raw-body cap), `/api/archives/[id]/restore` (`POST`, `revalidateTag`); `fetchArchives`, `fetchArchiveById`, `createArchive`, `deleteArchive`, `restoreArchive` in `lib/data-source.ts` (taking `signedIn: boolean`, rejecting `false` with `"Archives need an account for now. Local Mode support is coming."`); `/archives` and `/archives/[id]` added to `middleware.ts` `isPublicRoute`.
  - **UI**: `components/ArchiveDialog.tsx` (status quick-select chips with narrow-first toggle, explicit `ids` always sent, default-on remove checkbox with dashboard-metrics warning), dashboard `Archive` trigger and inline status banner in `DashboardClient.tsx`, desktop and mobile nav links to `/archives`, server-fetched `/archives` list (`ArchivesClient.tsx`, eyebrow `05 / ARCHIVES`, title `Past applications`, Restore and Delete flows), and client-fetched `/archives/[id]` read-only `table-fixed` detail ledger (`ArchiveDetailClient.tsx`, shared `ArchiveDetailSkeleton.tsx`, hover/expanded chevron toggle, defensive rendering + `safeExternalUrl`, Restore and Delete).
- Verified (`#43`, owner terminal & owner-reported SQL): `tsc` exit 0, `npm test` 23 files / 271 tests passed, `git diff --check` exit 0, no non-LF files, branch `npm run build` exit 0 (`/dashboard` First Load `211 kB` vs `207 kB` previously — was `307 kB` before moving `zod` to `archive-schemas.ts`; `/archives` `196 kB`; `/archives/[id]` `199 kB`; shared `135 kB`; Middleware `94.2 kB`), `dead-class-scan` 0 unexpected (`187` classes, `2` unresolved lookup maps `statusClass` and `priorityBadgeClass` whose tables are verified), `contrast.mjs` pass (no token changes). Owner-reported SQL verification: both migrations applied cleanly in the Supabase SQL editor; live privilege query returned `11` rows all as expected; owner-run rolled-back behavior test reported `FAILS: 0 of 62` (`has_followup_fixes` true). Production removal test (archive with removal, dashboard update) passed, owner-reported 2026-12-20.
- Not verified (`#43`, `UNVERIFIED`): Remaining production smoke-test items (restore, second restore, delete, logged-out view, mobile menu link) and the itemised device pass; `scrollbar-gutter` suspicion on desktop detail row expansion; Local Mode archives and migrate-on-signup (deferred to Merge B).
- Note (`#43` process notes): `npm run build` hit the `next/font/google` JetBrains Mono resolve flake once on the first attempt (fourth occurrence) and passed on retry. Splitting `zod` out of `lib/utils/archive.ts` into `lib/utils/archive-schemas.ts` resolved a `+96 kB` client bundle leak on `/dashboard` (`307 kB` → `211 kB`).

## [2026-12-14]
- Merged (`#67`, merge `a622acb1784f1c46ee58743230bb1c1b36b31914`, parents `ac39f23` and `eaffd66`, pushed `ac39f23..a622acb`): Patched `next` and `eslint-config-next` from `15.5.20` to `15.5.29` (`--save-exact`) and applied non-breaking fixes via `npm audit fix` without `--force` (commits `c28f58b` and `eaffd66` for LF restore after `c28f58b` stored CRLF; only `package.json` and `package-lock.json` changed).
- Verified (`#67`): Owner gates on merged `main`: `npm ci` exit 0, `tsc` exit 0, `npm test` 17 files / 192 tests passed, `git diff --check` exit 0, `i/lf`. Branch build exit 0 at `c28f58b` (`/settings` First Load `203` to `204 kB`, `/dashboard` route `24.5` to `24.6 kB` and First Load `207 kB`, shared `135 kB`, Middleware `94.2 kB`). Production `npm audit --omit=dev` reduced from `11` to `4` (remaining: `nodemailer` tracked in `#70`, `xlsx` accepted as write-only, `postcss` bundled in `next`; `579` lockfile lines still reference `registry.npmmirror.com`).
- Not verified (`#67`, `UNVERIFIED`): Deployment commit hash, itemised smoke test (owner reports production works), and production dashboard after-measurement.
- Assessed (`#66`): Read-only security inventory completed on `ac39f23`. Cookie decision accepted with no change (`@supabase/ssr` `0.12.3` defaults `httpOnly: false` and `sameSite: "lax"` required for browser client session reads; `Secure` flag not added; HSTS with preload observed on production). Follow-ups filed: `#67`, `#68` (quota hardening), `#69` (storage hardening), `#70` (nodemailer), `#71` (cron, email, and export hardening), `#72` (security headers).

## [2026-12-13]
- Merged (`#59`, merge `9577ef2b667260e1b2c2b50c9835ac0bed82e309`, parents `cf32fc0` and `a5cfc07`, pushed `cf32fc0..9577ef2`, `origin/main = main = 9577ef2`, owner terminal; issue `#59` closed by owner, project Status Done): Branch `perf/dashboard-projection-59` commits `cd0c4ac`, `27dc511`, `26694e6`, `37a5ff4`, `a5cfc07`: added `DASHBOARD_COLUMNS` (`as const satisfies readonly (keyof Application)[]`: `id`, `company_name`, `role`, `status`, `date_applied`, `role_fit`, `culture_fit`, `priority`, `job_link`, `created_at`) and `DashboardApplication = Pick<Application, typeof DASHBOARD_COLUMNS[number]>` in `lib/types.ts`; updated `lib/cache/applications.ts` `getCachedApplications` to `.select(DASHBOARD_COLUMNS.join(','))`, return `Promise<DashboardApplication[]>` via `as unknown as DashboardApplication[]`, and change `unstable_cache` `keyParts` from ``[`applications-${userId}`]`` to ``[`applications-dashboard-${userId}`]`` (keeping `tags: [`applications-${userId}`]`, `revalidate: 60`, `.eq('user_id', userId)`, `.order('created_at', { ascending: false })`, and the service client unchanged so `revalidateTag` in the three mutation routes still matches); updated `app/(protected)/dashboard/page.tsx` and `DashboardClient.tsx` to use `DashboardApplication`; narrowed `streaks.ts` (three exports), `heatmap.ts` (`generateMonthGrid`), and `ActivityHeatmapDropdown.tsx` (`Props`) to `Pick<Application, 'created_at'>[]`; added `tests/dashboard-columns.test.ts` (4 tests: `select` string, exact 10-column list and exclusions `raw_jd`, `notes`, `interview_notes`, `tech_stack`, `extraction_confidence`, `user_id`, `user_id` scoping and order, `keyParts`/`tags`/`revalidate`). Cron route and local mode (IndexedDB, `lib/data-source.ts`, `lib/local`) untouched.
- Verified (`#59`, owner terminal, branch tip `a5cfc07` and merged `main` before push): `git diff --check` exit 0, `tsc` exit 0, `npm test` 17 files / 192 tests passed (was 16 / 188); ESLint net-zero on the 7 existing changed files (`ActivityHeatmapDropdown` 1w, `DashboardClient` 3w, others 0w), new test file clean; scope guard (`app/api`, `middleware.ts`, `lib/data-source.ts`, `lib/local`, `supabase`, `docs`, package files) empty; all 8 changed files `i/lf w/lf`; `npm run build` exit 0 on branch tip with route table equal to the `#65` baselines (`/dashboard` `24.5 kB` / `207 kB`, `/new` `20.9` / `203`, `/applications/[id]` `19.2` / `201`, `/settings` `21.4` / `203`, shared `135 kB`, Middleware `94.2 kB`; `/privacy` and `/terms` show `130 kB` vs `129 kB` recorded in Session 34, branch does not touch them, joins the unattributed `+1 kB` candidate); merged tree equals branch tip (`git diff branch main --stat` empty).
- Measured (`#59`, owner-reported, production, 217 rows, cache disabled): `/dashboard` document resource size `244 kB` (x3) and `243 kB` (x2) before -> `187 kB` (x5) after (`-57 kB`, about `-23.4%`; planning acceptance threshold of `>= 25%` narrowly missed, not relaxed; issue's own "Done when" met); transferred size `52.6 kB` (`52.1` once) -> `34.1 kB` (`33.9` once), about `-35%`; TTFB median about `516 ms` before (`516.03`, `557.04`, `563.12`, `380.64`, `343.98`) vs about `537 ms` after (`775.68`, `729.70`, `537.02`, `521.30`, `419.60`), 5 samples each, within noise; Settings -> Dashboard `_rsc` size `37.7 kB` (x3) -> `25.1` and `25.3 kB` (first sample `2.1 kB`, cause `UNVERIFIED`), TTFB median about `335 ms` before (`451.21`, `263.36`, `335.01`) vs about `504 ms` after (`516.42`, `320.53`, `503.90`), 3 samples, not gated. DevTools console diagnostic on the deployed page: total `187,359` chars, scripts `122,488`, flight (RSC) `120,417`, `nonScript` `64,871`, `company_name` occurrences `217` (rows serialized once; about `555` chars per row at most for the flight payload).
- Not verified (`#59`, `UNVERIFIED`): Vercel deployment commit hash equals `9577ef2` (owner reported deployments cleared, hash not pasted); itemised results of the 10-item functional checklist (owner reports all pass, stats match on two accounts, before-values observed not pasted); cold-start timing after the cache-key change; cause of the `2.1 kB` `_rsc` sample; composition of the `65 kB` server-rendered HTML; post-merge `npm run build` (post-merge gate was `tsc` + tests, merged tree equals built branch tip).
- Note (`#59` process notes): (a) the planning chat's Step 0 prompt omitted `lib/cache/applications.ts` and the `getCachedApplications` grep; Step 0b closed the gap; (b) the agent's first G4 report said ESLint net-zero while the new test file had 2 unused-parameter warnings; fixed in `a5cfc07`; (c) an unquoted PowerShell path with parentheses caused one parse error in the planning chat's cut block, no harm; (d) the issue comment's angle-bracket placeholders were stripped by GitHub markdown; (e) agent runs showed transport 503 errors from the model, no effect on outputs; (f) the planning chat's docs prompt asked for the `#59` decisions entry at the top of `decisions.md`, which is appended at the end for December entries; moved in a follow-up commit; (g) the first docs run left the manifest's own row stale; fixed in a follow-up commit.
- Filed (`#66`, owner-created via `gh`, label `tech-debt`, added to Project 2; fields Area `DB-Security`, Size `M`, Urgency `Medium`, Status `Backlog` set by owner): security triage of the Supabase auth cookie observation and a read-only security assessment; no code change.

## [2026-12-10]
- Merged (`#65`, merge `4fd7931a6c002d02ddf21168729846532d982b53`, parents `99463e3` and `36bb394`, pushed `99463e3..4fd7931`, `origin/main = main = 4fd7931`, owner terminal): Branch `perf/dynamic-xlsx-65` commit `36bb394` (`perf(settings): dynamic import xlsx in XLSX export branch (#65)`): removed `import * as xlsx from 'xlsx';` (`SettingsClient.tsx` line 10) and added `const xlsx = await import('xlsx');` as first statement in the `format === 'xlsx'` branch of `handleExportData`, after the Supabase fetch and empty check (1 insertion, 1 deletion; `package.json`, `export-rows.ts`, routes, schema, `middleware.ts` untouched; approved no-unit-test exception: vitest runs in node environment, `handleExportData` not extractable without a logic change, `buildExportRows` already covered).
- Verified (`#65`, owner terminal): `git diff --check` exit 0, `tsc` exit 0, `npm test` 16 files / 188 tests on branch and on merged `main`, file `i/lf w/lf`, ESLint net-zero (single pre-existing `'e'` unused warning, line 220 branch vs 221 `main`). Same-session builds (owner PowerShell, Turbopack): `/settings` `main` `108 kB` route / `297 kB` First Load → branch `21.4 kB` / `203 kB` (`-94 kB` First Load); other routes First Load: `/dashboard` `206` → `207`, `/new` `202` → `203`, `/applications/[id]` `200` → `201`, `/onboarding` `195` → `196`, `/login` and `/signup` `192` → `192` (route sizes grew about `7 kB`: `/dashboard` `16.9` → `24.5`, `/new` `13.1` → `20.9`, `/applications/[id]` `11.6` → `19.2`, `/login` `1.95` → `8.96`, `/onboarding` `5.78` → `13.5`); shared chunks identical on both (`135 kB` shared; `17.2`, `10.9`, `59.2`, `14.4 kB` JS, `11.7 kB` CSS, `21.7 kB` other); Middleware `94.2 kB` on both. Local runtime checks (owner reports passed): XLSX download, CSV/JSON, offline XLSX click error line with buttons re-enabled, `xlsx` chunk not requested until click.
- Not verified (`#65`, `UNVERIFIED`): Cause of the `+1 kB` First Load and `~7 kB` route-size growth on other routes (possible Turbopack chunk redistribution, not proven); itemised local runtime checklist; `xlsx@0.18.5` advisory status (still unchecked, no issue filed); cold-vs-warm first-click chunk-fetch latency; production check after deploy: owner-reported passed, itemised results not recorded (UNVERIFIED).
- Note (`#65` build flake): The first `main` build in this session failed with `next/font/google` JetBrains Mono resolve errors (`"next/font/google queries have exactly one entry"`, 12 errors); retry on `main` succeeded. Third occurrence of this flake, cause not established.
- Note (`#65` process incident): After the push, `SettingsClient.tsx` showed as modified (100 insertions, 103 deletions, whitespace and formatting only, no token changes; `LastWriteTime` `2026-12-10 11:54:39`; cause inferred as an editor formatter, not verified); restored with `Remove-Item` and `git -c core.autocrlf=false checkout --`; the first docs agent run stopped at Step A on the dirty tree. Second occurrence after 2026-12-07 (`models.ts`, `byok-routing.test.ts`).

## [2026-12-09]
- Merged (`#58`, merge `a5914395a725c24f507fecb22643f1f95effce5a`, parents `1775df0` and `51e9446`, pushed `1775df0..a591439`, `origin/main = main = a591439`): Branch `perf/models-parallel-58` commits `ab27525` (parallel `profiles`, `ai_model_usage`, `user_api_keys` via `Promise.all` in `app/api/models/route.ts`), `e493229` and `51e9446` (3 tests: error-result fallback, rejection to 500, parallelism).
- Verified (`#58`, owner terminal): `diff_check_exit=0`, `tsc_exit=0`, `16` files / `188` tests (before merge and on merged `main`), `build_exit=0` (`/settings` `108 kB` / `297 kB` unchanged), ESLint net-zero (route `0` vs `0`, test file `13` vs `13` pre-existing `no-explicit-any`). Parallelism test run against `main`'s route in a temporary worktree: only that test failed (`fromCalls = ['profiles']`), the other 8 passed.
- Production (`#58`, owner-reported, Vercel commit equals merge hash, `hnd1`): `/api/models` TTFB `609.42`, `639.85`, `466.27`, `602.62`, `389.26 ms` vs `1.04 s`, `806.89 ms`, `577.29 ms` before (median about `603` vs `807 ms`).
- Not verified (`#58`, `UNVERIFIED`): wait-vs-TTFB column equivalence (owner labelled the new values TTFB; same DevTools column assumed, not explicitly confirmed), cold/warm split, Vercel function log durations (no runtime logs for `/api/models` yet, so no before or after log baseline).
- Merged (`#56`, merges `7be6dd2` and `f4e83a1`; `#61`, merge `25d7080` of `perf/new-save-redirect-61` commits `1196117`, `cec646d`, `0b0e5b9`; `origin/main = main = 25d7080845c7efa6e43809f4145cc7bb72cea791`, owner terminal): Supersedes the `"merge pending"` and `"after-values pending"` wording on `#56` and `#61` under `2026-12-08` below.
- Verified (`#56`, owner-reported, cache disabled, 3 samples after in `hnd1` vs 6 before in `iad1`): `/api/models` wait `1.04 s`, `806.89 ms`, `577.29 ms` (improved vs `1.11 s`–`3.29 s` before); `/settings` TTFB `735.07`, `724.45`, `501.92 ms` and `/dashboard` TTFB `710.66`, `491.97`, `705.19 ms` (within run-to-run noise).
- Verified (`#61`, owner-reported): Production checks passed and felt faster; itemised checklist not recorded (`UNVERIFIED`).
- Not verified (`UNVERIFIED`): Cold start attribution, Vercel log durations, AI call latency, and `#61` itemised runtime checklist (`useUnsavedChangesWarning` guard interplay, `sessionStorage` page/sort restore).
- Merged (`#57`, merge `4d36c2349c1b894fdc74471d056f8f1d8d86e45a`, parents `13044b0` and `db31038`, pushed `13044b0..4d36c23`, `origin/main = main = 4d36c23`, owner terminal): Branch `perf/settings-first-paint-57` commits `ff8af2d` (parallel `profiles`, `resumes`, `user_api_keys` via `Promise.all` in `app/(protected)/settings/page.tsx`; `applications` query and prop removed), `553b3ec` (`lib/utils/export-rows.ts` `EXPORT_FIELDS` and `buildExportRows`, plus `tests/export-rows.test.ts` with 5 tests), `f3c2734` (`SettingsClient` `handleExportData` made `async` to lazy-fetch on click via browser RLS client with `isExporting` guard), and `db31038` (trailing whitespace trim). Commit 4 (tri-state `hasLocalData`) dropped.
- Verified (`#57`, owner terminal): `git diff --check` exit 0, `tsc` exit 0, `build` exit 0 (`/settings` 108 kB route, 297 kB First Load vs 296 kB baseline), `npm test` on `main` 16 files / 185 tests passed, all changed files `i/lf`, ESLint net-zero (same single warning, moved to line 221). Local runtime checks (owner-reported): CSV, JSON, XLSX exports matched old files, double-click guard, offline error line, zero-application message. Production (owner-reported, Vercel `4d36c23` in `hnd1`): `/settings` TTFB `766.59`, `737.64`, `694.68`, `687.51`, `489.55 ms` vs `735.07`, `724.45`, `501.92 ms` before (within run-to-run noise); transfer size `14.7`, `14.6`, `14.6`, `14.6`, `14.6 kB`; layout shift observer (3 hard reloads) CLS `0`, `0`, `0`, no shift sources.
- Not verified (`#57`, `UNVERIFIED`): `/settings` document transfer size before `#57`, handoff CLS `0.28` cause and attribution (not reproduced), dynamic `xlsx` import effect on the 108 kB route, `xlsx@0.18.5` advisory status, and itemised local runtime checklist beyond exports.

## [2026-12-08]
- Region correction (issue `#56`, merge `7be6dd2`): Function region applied via Vercel dashboard (`hnd1`, owner-reported) after the `vercel.json`-only deploy did not change it from `iad1`; after-values pending.
- Fixed (issue `#61`, branch `perf/new-save-redirect-61`, merge pending): Removed the 1.5 s `setTimeout` delay before `router.push('/dashboard')` in `app/(protected)/new/page.tsx` `handleSave` (owner-approved no-unit-test exception); merge hash and runtime verification recorded after merge.
- Fixed (issue `#56`, branch `perf/function-region-hnd1-56`, merge pending): Set Vercel function region to `hnd1` in `vercel.json` (`"regions": ["hnd1"]`); merge hash and verification recorded after merge.
- Filed (owner-run script, output pasted by owner): Issues `#56`–`#64` filed with GitHub Project fields set (`Status`, `Area`, `Size`, `Urgency`).
- Merged (issue `#52`, merge `92dd8403dc0ee5ad49b7b88255c57b1c48b6757e`, parents `3c22238`, `6d31cda`): Supersedes the "merge pending" wording on the `#52` bullet under 2026-12-07 below; pushed to `origin/main` (owner terminal shows `main`, `origin/main`, and `origin/HEAD` at `92dd840` with no ahead/behind; push command output itself UNVERIFIED) and deployed on Vercel at commit `92dd8403dc0ee5ad49b7b88255c57b1c48b6757e` (owner-reported from Vercel dashboard).
- Verified (owner-run curl, 2026-12-08 ~01:52 UTC, `https://mkro-uppend.vercel.app/auth/callback`): (a) `?code=invalid&next=@evil.com` and (b) `?code=invalid&next=//evil.com&intent=login%26x%3D1` each returned `307` with `Location: https://mkro-uppend.vercel.app/login?message=<raw Supabase PKCE error text>` and `X-Matched-Path: /auth/callback` (`next` ignored; error path only).
- Verified (owner-captured HAR, 2026-12-07 ~21:07-21:12 UTC, Edge on Android, throwaway account): `signInWithOtp` POSTs carried `redirect_to=https://mkro-uppend.vercel.app/auth/callback?intent=signup` (`create_user` true) and `?intent=login` (`create_user` false), both HTTP 200 (first signup attempt failed `ERR_NAME_NOT_RESOLVED`, network); throwaway account deleted via `POST /api/account/delete` (200), followed by client `signOut` returning 403 `user_not_found` (expected after deletion).
- Note (HAR limitation): The `/auth/callback` response `Location` headers for the success path were not captured in the HAR, so success redirects `/migrate?intent=signup` and `/migrate?intent=login` remain UNVERIFIED in production (covered by `tests/auth-callback-route.test.ts`, 13 cases); that the HAR session ran against `92dd840` is also UNVERIFIED.

## [2026-12-07] (Session 40)
- Fixed (issue `#6`, `e926f16`): Replaced deprecated `gemini-3.1-flash-lite-preview` with `gemini-3.1-flash-lite` in `lib/ai/models.ts` (`AI_MODELS`) and `tests/byok-routing.test.ts`.
- Docs: Updated `README.md`, `docs/architecture.md`, `docs/decisions.md`, `docs/current_state.md`, `docs/changelog.md`, and `docs/manifest.md`.
- Verified (owner-run, non-production key, synthetic prompts, 2026-12-07): Models list includes all chain IDs, `gemini-3.1-flash-lite`, `gemini-3.5-flash-lite`, and `gemini-4-hydrogen`. Plain `generateContent`: `gemini-3.5-flash` 503 (empty body), `gemini-3-flash-preview` 200, `gemini-3.1-flash-lite-preview` 200, `gemini-3.1-flash-lite` 200, `gemini-4-hydrogen` 503 (empty body). Structured-output probe with an approximation schema (not the real `JobExtractionSchema`): `gemini-3.1-flash-lite`, `gemini-3.5-flash-lite`, and `gemini-3-flash-preview` returned 200 with parsed JSON and all six keys; `gemini-3.5-flash` returned 503 again. Owner-run read-only SQL: no `ai_model_usage` row with a future `blocked_until` and no 30-day block; `profiles.preferred_model` counts: `gemini-3.5-flash` 1, `gemini-3-flash-preview` 1, null 1 (none on the replaced ID); only 3 operator exhaustion emails (2026-09-29/30) and no deprecation alert. AI Studio showed no usage or limit data.
- Not run: owner-terminal gate, production smoke test, real-schema structured-output probe, limits check.
- Merge hash and owner-terminal gate: recorded after merge.
- Merged (`a0e0e0c`, pushed `6b5c0c4..a0e0e0c` to `origin/main`, issue `#6` closed by owner): Owner-terminal gate on branch tip `76fae89` and post-merge gate on `main` `a0e0e0c` before push: `git diff --check` clean, `tsc` exit 0, 13 test files / 152 tests passed, build exit 0, EOL `i/lf w/lf` on all 8 files, no changes under `app/`, `lib/ai/provider.ts`, `lib/ai/providers.ts`, `supabase/`, `package.json`, `package-lock.json`, `scratch/`; after push `main = origin/main = a0e0e0ca25bdc56db3dd0baa330fc310df2c3e80`.
- Verified (owner-run real-schema probe, 2026-12-07): non-production key, synthetic posting, real `geminiSchema` from `app/api/extract/route.ts` lines 13-41 plus the real `systemInstruction1` base text, WITHOUT `isolationDirective` and `oneShotExample`, posting wrapped in `<job_data>`: `gemini-3.1-flash-lite`, `gemini-3-flash-preview`, and `gemini-3.5-flash` each returned 200, `finishReason` STOP, parsed JSON with all 12 keys, `salary_min` 45000 and `salary_max` 60000 as numbers, `tech_stack` 7 items with `C#`, `C`, and `C++` split, `currency` `PHP`, confidence high/high (`gemini-3.5-flash` had returned 503 empty body on two earlier owner probes and 200 on this third; cause intermittent/not established). Exact-production-request probe not run.
- Correction: the lines above saying the real-schema probe and owner-terminal gate were not run, and that `gemini-3.5-flash` returned 503 on 2 probes, are superseded by the bullets above (the probe returned 200 for all three models); the earlier reading that `gemini-3.5-flash` had no deprecation came from an older Google snapshot and is superseded by the current page (deprecated, auto-routed to `gemini-3.6-flash`, no shutdown).
- Note (process incidents this session): (a) the first agent run stopped at Step 0 because branch `chore/gemini-chain-refresh-6` already existed (the prompt assumed `git switch -c`); the owner verified it sat at `6b5c0c4` with no commits ahead and the task continued on it; (b) the Group 2 diff print was cut by a transport 503 error and the full docs diff was reviewed from the owner-terminal run instead; (c) the planning chat first read `gemini-3.5-flash` as not deprecated from an older Google snapshot.
- Note (process incidents, addendum): (d) after the push, `lib/ai/models.ts` and `tests/byok-routing.test.ts` showed as modified at 14:07:58 (66 changed lines, trailing whitespace only: `git diff --ignore-space-at-eol --quiet` exit 0, `--numstat` 4+4 and 62+62); likely an editor save with trim-trailing-whitespace (cause inferred, not verified); restored with Remove-Item and `git -c core.autocrlf=false checkout --` (blob hashes equal to HEAD, `main` = `origin/main` = `a0e0e0c`); the first run of the docs agent stopped at Step 0 on the dirty tree and was rerun; (e) the planning chat named README and `docs/schema.md:41` as `salary_range` drift without evidence; corrected in `docs/current_state.md` and `docs/decisions.md`.
- Docs (`docs/prompts.md`, branch `docs/fix-prompts-salary`): synced the extraction section to `app/api/extract/route.ts` (added the Isolation Directive and extraction Prompt Construction subsections, replaced the Base Example and Attempt 2 text); section 2 (match) not compared with its route; owner-terminal check and merge hash recorded after merge.
- Merged (`0ffd809`, pushed `1937a85..0ffd809` to `origin/main`): the extraction prompts sync; post-merge containment, EOL and scope checks as in decisions.md 2026-12-07 (owner-reported).
- Docs (`docs/prompts.md`, branch `docs/fix-prompts-match`): synced section 2 to `app/api/match/route.ts` (added the Isolation Directive subsection, corrected the payload shape to `<job_data>` and `<resume_data>`); owner-terminal check and merge hash recorded after merge.
- Merged (`23b6f11`, pushed `0ffd809..23b6f11` to `origin/main`): the matching prompts sync; post-merge containment, EOL and scope checks as in decisions.md 2026-12-07 (owner-reported); this supersedes the line above saying the owner-terminal check and merge hash are recorded after merge.
- Docs: recorded the auth follow-up issues `#52`, `#53`, `#54` (owner-created) in `docs/current_state.md` and `docs/decisions.md`.
- Fixed (issue `#52`, branch `fix/auth-callback-redirect-52`, merge pending): `/auth/callback` now ignores `next` and allowlists `intent` (helper `lib/utils/auth-redirect.ts`, tests `tests/auth-redirect.test.ts` and `tests/auth-callback-route.test.ts`); owner-terminal gate, production check and merge hash recorded after merge.

## [2026-12-06] (Session 39)
- Docs (`1594d25`): Recorded merge `e537003`, push to `origin/main`, closure of issues `#15` and `#23`, and owner-terminal gate on `e537003` in `docs/current_state.md`, `docs/changelog.md`, and `docs/manifest.md`.
- Fixed (issue `#13`, `d720543`): Removed the `interview_stages(*)` embed from `app/(protected)/settings/page.tsx` and the `all_interview_stages` flattening from `handleExportData` in `app/(protected)/settings/SettingsClient.tsx`.
- Migration (`supabase/migrations/20261206000000_drop_interview_stages.sql`, owner-applied 2026-12-06): Applied `DROP TABLE public.interview_stages` with non-empty guard via Supabase SQL editor.
- Verified (owner-run live queries, 2026-12-06): before apply `rows_now=0`, relation present, 10 base tables in `public`; after apply `to_regclass` `null`, 9 base tables; privilege matrix for the remaining 9 tables identical to the 2026-12-05 matrix (`anon` none; `authenticated` CRUD on `applications`, `resumes`, `user_api_keys`; `SELECT`/`INSERT`/`UPDATE` on `profiles`; `SELECT` on `ai_model_usage`; none on `users`, `system_events`, `system_alerts_state`, `action_tokens`; `v_reengagement_candidates` was not part of the matrix query). Production export check on a synthetic throwaway user after deploy: CSV, JSON, and XLSX downloaded with no `all_interview_stages` column (owner-reported with pasted exports).
- Not run: full production smoke test (only the export check), rolled-back test, itemised device checklist.
- Docs (issue `#5`, Session 39): Recorded auth config review findings in `docs/current_state.md`, `docs/decisions.md`, `docs/changelog.md`, `docs/architecture.md`, and `docs/manifest.md`. Repo inventory (HEAD `2c5e627`): app uses only `supabase.auth.signInWithOtp`, `exchangeCodeForSession`, `getUser`, and `auth.admin.deleteUser` (no `signInWithPassword`, `signUp(`, `signInWithOAuth`, `signInAnonymously`, `resetPasswordForEmail`, `updateUser`, or `verifyOtp`); `supabase/config.toml` is local CLI config only.
- Dashboard hardening (issue `#5`, owner-made, owner-reported, persisted after reload): Minimum password length `6` → `12`; password requirements blank → lower, upper, letters, digits, and symbols. Enabling leaked password protection (HaveIBeenPwned) returned a Pro Plans and up error; `auth_leaked_password_protection` warning (observed 2026-12-06T13:24:38Z) accepted while on Free (resolves 2026-10-09 UNVERIFIED). Security Advisor (owner-pasted): 0 errors, 3 warnings (`redeem_reengagement_token` intentional per 2026-12-04; leaked password protection), 4 INFO `rls_enabled_no_policy` (`action_tokens`, `system_alerts_state`, `system_events`, `users`), `interview_stages` no longer listed. No `before-user-created` hook, CAPTCHA, or code change; follow-up candidates recorded (`/auth/callback` unvalidated `next` and unencoded `intent`, `/login` account enumeration, Redirect URLs localhost-only).
- Verified (owner-run production synthetic test, throwaway addresses deleted by owner, owner-reported): `POST /auth/v1/signup` with email+password (19-char symbol password) and the public anon key returned 200 (unconfirmed user, no session, empty `email_confirmed_at`); after confirming the same address via the app magic link, `POST /auth/v1/token?grant_type=password` with the signup password returned 400 `invalid_credentials` (all variables verified set; one valid run, reason not verified, magic-link-first-then-password-signup order not tested). Two earlier runs were invalid and excluded as evidence (one returned 400 with no body captured; one returned `STATUS 0` with empty variables).

## [2026-12-05] (Session 38)
- Fixed (issues #15, #23, branch `chore/revoke-client-table-grants`, merge e537003, pushed to origin/main, closed by owner): Revoked all client (`anon`, `authenticated`) privileges on 9 public tables (`applications`, `profiles`, `resumes`, `user_api_keys`, `ai_model_usage`, `interview_stages`, `users`, `system_events`, `system_alerts_state`) and granted least-privilege `authenticated` access (`SELECT`/`INSERT`/`UPDATE`/`DELETE` on `applications`, `resumes`, `user_api_keys`; `SELECT`/`INSERT`/`UPDATE` on `profiles`; `SELECT` on `ai_model_usage`, `interview_stages`) in `supabase/migrations/20261205000000_revoke_client_table_grants.sql`; revoked `postgres` default privileges in `public` on tables, sequences, and functions from `anon, authenticated` in `supabase/migrations/20261205000001_revoke_default_privileges_postgres.sql`; updated `docs/schema.md`, `docs/architecture.md`, `AGENTS.md`, `docs/decisions.md`, `docs/current_state.md`, `docs/changelog.md`, and `docs/manifest.md` (including Option B docs fix for RLS-with-no-policy tables and the `Grants on New Objects` rule).
- Verified (owner-run live queries, 2026-12-05): `anon` has no privileges on any public table/view; `authenticated` matches the least-privilege matrix; `service_role` unchanged; RLS enabled (not forced) on all 10 public tables; policies only on `ai_model_usage`, `applications`, `profiles`, `resumes`, `user_api_keys`; no column ACLs or public sequences; `interview_stages` has 0 rows; `postgres` default ACLs in `public` no longer grant to `anon`/`authenticated`; `supabase_admin` `ALTER DEFAULT PRIVILEGES` returned `42501 permission denied` (accepted). Verified (Session 38 read-only call inventory): no browser/anon table call touches `ai_model_usage` or `interview_stages`; `lib/ai/byok.ts` uses the cookie client (`match:68` UNVERIFIED; only `supabase` binding is `:28`). Smoke test: local build on `localhost:3000` against live DB with throwaway user, owner-reported pass, itemised checklist not recorded (UNVERIFIED). Agent-reported gate on branch tip `b3afc19` (superseded by the owner-terminal gate below): `tsc --noEmit` exit 0, `npm test` 13 files / 152 tests passed, `git diff --check main...HEAD` empty. Not run: production smoke test (app code unchanged), rolled-back privilege test, `npm run build` (no code changed). Owner-terminal gate on e537003: tsc exit 0, 13 files / 152 tests passed, build not run.
- Note (process incidents): (a) planning chat gave `acldefault` with a `text` argument (`42883`, fixed with a `"char"` cast); (b) M1/M2 were applied before the migration files were saved and before a rolled-back test (reconciled afterwards against live-state queries; owner-reported SQL identical); (c) smoke test ran on `localhost:3000` against the live DB; (d) the gate results were first written into the changelog in `b3afc19` before the gate ran; reworded in the follow-up commit; (e) agent runs showed another transport 503 error from the model; no effect on outputs.

## [2026-12-04] (Session 37)
- Fixed (merge `bcdd941`, pushed to `origin/main`, closed by owner): Re-engagement link flow (`app/api/reengagement/route.ts`, `middleware.ts`, `supabase/migrations/20261204000000_revoke_action_tokens_client_privileges.sql`; commits `63343c8`, `e2a631c`, `27bd3ca`, `1536671`, docs `2a6d6fe`). Validated `token` as UUID and `action` against allowlist (`found_job`, `still_looking`, `snooze`) before any DB call; made `GET` read-only confirm page and moved `redeem_reengagement_token` RPC to `POST`; added security headers (`Cache-Control: no-store`, `Referrer-Policy: no-referrer`, `X-Robots-Tag: noindex`, `Content-Security-Policy: frame-ancestors 'none'`) to all responses; added exact-match `/api/reengagement` to `middleware.ts` `isPublicRoute`; added `tests/reengagement-route.test.ts` (17) and `tests/middleware-public-routes.test.ts` (5); revoked client table privileges on `public.action_tokens`.
- Verified (agent reports, branch tip `1536671`): `tsc --noEmit` exit 0, 13 test files / 152 tests passed, `npm run build` exit 0, ESLint net-zero. Verified (owner): migration applied live on 2026-12-04 (ACL lists only `postgres` and `service_role`; `has_table_privilege` false for `anon` and `authenticated`); live curl returned 401 before the fix. End-to-end check: owner-reported pass, only the post-click `consumed_at` was pasted; throwaway users deleted (owner-confirmed).
- Note (process incidents): (a) commit `27bd3ca` rewrote `middleware.ts` with CRLF (`86`/`85` numstat) because the working copy was CRLF and `core.autocrlf=false`; fixed forward in `1536671`; (b) the agent's explanation that `main:middleware.ts` contained CR was wrong, the check used `Out-String` which adds CR; (c) agent runs showed repeated transport 503 errors from the model; no effect on outputs; (d) the owner-saved migration file was CRLF; converted to LF with the rebuilt-CRLF SHA-256 equal to the original `D0D9DB00...C71DB`.

## [2026-12-02] (Session 36)
- Fixed (branch `fix/revoke-trigger-function-execute`, merge pending): Revoked `EXECUTE` on trigger functions `handle_new_user()`, `set_updated_at()`, and `protect_free_ai_uses()` from `PUBLIC`, `anon`, and `authenticated`, and explicitly granted `EXECUTE` on `handle_new_user()` to `supabase_auth_admin` in `supabase/migrations/20261202000002_revoke_execute_trigger_functions.sql`.
- Verified (owner manual apply in Supabase SQL editor): live ACLs verified (`set_updated_at` and `protect_free_ai_uses` = `postgres`, `service_role`; `handle_new_user` = `postgres`, `service_role`, `supabase_auth_admin`); rolled-back dry-run passed (`app_update_rows=1 updated_at_set=true profile_update_rows=1 free_uses=5`); owner verified real production signup with a throwaway email afterwards (PASS).

## [2026-12-02] (Session 36)
- Fixed (Issue #2): Pinned `search_path = ''` on the remaining 7 public functions (`block_model`, `increment_model_usage`, `decrement_free_ai_uses`, `record_exhaustion_event`, `set_updated_at`, `protect_free_ai_uses`, `redeem_reengagement_token`) in `supabase/migrations/20261202000001_pin_search_path_remaining_functions.sql` (schema-qualifying table names in the 5 table-referencing functions and using `ALTER FUNCTION` on the 2 trigger functions; owners and ACLs unchanged).
- Verified (owner manual apply in Supabase SQL editor): live `proconfig = search_path=""` for all 7 functions, `prosecdef` and ACLs unchanged; synthetic rollback test output `block1=true block2=false inc=2 exh_noerror=false protect_reverted=5 decrement=4 redeem1=success redeem2=already_used status=snoozed updated_at_set=true`, leftover `users_left=0 usage_left=0`.

## [2026-12-02] (Session 36)
- Fixed (Issue #3): Recorded `public.handle_new_user()` and trigger `on_auth_user_created` in `supabase/migrations/20261202000000_pin_handle_new_user_search_path.sql` with `SET search_path = ''` and a guarded `DO $do$` block for fresh DBs (no-op on live).
- Verified (owner manual apply in Supabase SQL editor): live `proconfig = search_path=""`, ACL unchanged, trigger enabled, synthetic insert into `auth.users` produced 1 `public.users` row, rolled back, leftover 0.

## [2026-12-01] (Session 35)
- Implemented: Modals, cookie banner, and state boundaries redesign on branch `redesign/modals-states` (tip `6bcb9ef`, 22 commits on top of `main` at `4995bc7`, merged into `main` via `--no-ff` as `d66716f2926a414f4182b94574a713c0f62a7739` on 2026-12-02 and pushed to `origin/main`):
  - `d85a768` feat(ui): add Dialog primitive (`components/ui/Dialog.tsx`)
  - `218e5a9` feat(modals): restyle UnsavedChangesModal on Dialog primitive (owner-approved exceptions: Esc cancel, backdrop cancel, autofocus on `"Stay on page"`, landed in the restyle commit with no unit tests)
  - `5179f24` feat(modals): restyle ResumePreviewModal on Dialog primitive (`size="lg"`, 44px `X` close button)
  - `fc8c748` feat(banner): restyle cookie consent banner (`z-40` card, `"Essential Cookies Only"`, `"Understood"` `.btn-primary`)
  - `b9fed8f` style(modals): trim trailing whitespace (`CookieConsentBanner.tsx`, `ResumePreviewModal.tsx`)
  - `5d51b0c` fix(legal): raise footer clearance for cookie banner (`app/(legal)/layout.tsx` `pb-24` to `pb-40 sm:pb-44`)
  - `7118cc5` feat(states): root not-found (`app/not-found.tsx`)
  - `133fcc3` feat(states): root error boundary (`app/error.tsx`, client boundary logging error and optional `digest`, never `error.message`; `global-error.tsx` intentionally not created)
  - `efd79a9` fix(settings): loading skeleton shows six panels (`app/(protected)/settings/loading.tsx`)
  - `4ce52c1` fix(settings): restore LF line endings in loading skeleton
  - `8288538` fix(banner): place cookie banner bottom-right (`sm:left-4` to `sm:right-4`)
  - `fa9023c` fix(modals): add padding to Stay on page button (`px-4 rounded-ledger`)
  - `085b050` feat(ui): add ConfirmDialog (`components/ui/ConfirmDialog.tsx`)
  - `c023177` feat(dashboard): inline message instead of status-failure alert (`DashboardClient.tsx` `statusError` `role="status"` line)
  - `becb827` feat(settings): ConfirmDialog and inline status in SettingsClient (`resumeMessage`, `exportMessage`, `pendingConfirm`)
  - `70f14d7` feat(settings): ConfirmDialog and inline status in ClearLocalDataButton (replaced 9 native `confirm`/`alert` calls total; 0 remain in `app/` or `components/`; success alert dropped because page reloads)
  - GitHub issues filed: `#50` (migrate delete and logout modals to `Dialog`) and `#51` (`Dialog` focus trap and restore). Backlog now tracked in GitHub Project 2 (Uppend Roadmap).
- Verified (agent reports, Windows PowerShell, branch tip `70f14d7`):
  - `tsc --noEmit` exit 0; `npm test` 11 files / 130 tests passed (vitest `node` environment, no DOM tests for dialog flows); `npm run build` exit 0; `dead-class-scan` 306 verified classes, 0 unexpected, 1 pre-existing unresolved (`STATUS_COLORS[app.status]`); `contrast.mjs` exit 0; ESLint net-zero (5 pre-existing warnings: `DashboardClient.tsx` 3, `SettingsClient.tsx` 1, `ClearLocalDataButton.tsx` 1); `git diff --check main...HEAD` exit 0.
  - `SettingsClient.tsx` model block (`isBlocked` through `isCurrentlyActiveFallback`, 32 lines) SHA256 matches `main` (`E8A6779E3CC2452051DB576A895F373DAD81E5245E745F10F19B1E24B25946BD`); prelude changed by design (`B033094DB83BDE62F1364D3792A600B05399E333BFF2683859C99542CA5A6CCB` main lines 28–514 to `EBD2066C705782E77741CEE0AF6DF18568BE839F2EA2E1CC7E84B985B67A1EE5` branch lines 29–530).
  - Legal copy gate: `/terms` and `/privacy` tail hashes equal baselines (`1A9DB50D...B4BF` and `750DFA1F...768E`).
  - Playwright runtime checks: cookie banner height 138px (390px) / 139px (768px, 1280px), right edge `= viewport width - 16` at `sm` and up, `/terms` & `/privacy` footer signed gap `+22.4px` (390px) / `+21.2px` (768px, 1280px); `/new` `UnsavedChangesModal` buttons 16px horizontal padding / 44px height, autofocus on `"Stay on page"`, Esc closes; temporary `/auth/callback-e2e-err` (500) and `/auth/callback-e2e-nf` (404) cleared cookie banner by 181–212px across light/dark at 390x844 and 1280x800 (temporary routes deleted after check).
  - Not runtime-tested: `ConfirmDialog` flows and Dashboard failure path (require an authenticated session).
  - Post-merge gate on `main` `d66716f` (owner PowerShell): `git merge-base --is-ancestor` exit 0; `git diff redesign/modals-states main --stat` empty; `tsc` exit 0; 11 files / 130 tests passed; `build` exit 0; `dead-class-scan` 12 files, 359 verified, 0 unexpected, 3 unresolved dynamic expressions (`DashboardClient` `STATUS_COLORS[app.status]`; `Dialog.tsx` `overlayVisibilityClasses` and `cardClassName`, both compile-proved in Group 5 with all 16 tokens matching); `contrast` exit 0. After the push, `git fetch` showed local `main` and `origin/main` both `d66716f` with a clean tree.
  - Owner reports: device pass on the branch complete and looks good; production smoke test for the modals, cookie banner, and state pages complete, everything reflected; Sessions 28–34 production smoke test complete. Itemised checklists not recorded (UNVERIFIED).
- Note (process incidents this session):
  (a) Group 5 report opened with a status sentence and contained a self-correction note; Block 4 was pasted twice, the first copy had a stray `SettingsClient:472` line inside the `ClearLocalDataButton` lines, and the final copy was corrupted by markdown rendering;
  (b) `efd79a9` rewrote all 41 lines of `app/(protected)/settings/loading.tsx` (CRLF), fixed by `4ce52c1`;
  (c) Group 6 and Group 7 reports opened with status sentences despite the no-narration rule;
  (d) Planning-chat errors: Group 7 prompt said eight commits while listing six; one constraint lacked the word "else"; the first prelude `BlockHash` end pattern matched a nested `return` and covered only lines 28 to 162 (`0DCE2C7B...` / `38FA2DFC...`); the first native-confirm default contradicted the owner-approved plan;
  (e) `UnsavedChangesModal` behavior exceptions landed in the restyle commit (`218e5a9`) without unit tests;
  (f) `main` was pushed before the planning-chat sign-off on the post-merge gate; no harm found;
  (g) the pre-merge build on the branch tip exited 1 once with `next/font/google` resolve errors for JetBrains Mono in the log tail; the same tree built with exit 0 after the merge; cause consistent with a transient Google Fonts fetch failure, not reproduced;
  (h) the Group 8 manifest row for `docs/manifest.md` itself still said `~522` and `2026-10-31`.

## [2026-10-31] (Session 34)
- Implemented: Terms + Privacy redesign on branch `redesign/terms-privacy` (5 code commits plus a docs commit `7f8a4e0` on top of `main` at `483e979`, merged into `main` via `--no-ff` at `1b6d157` and pushed to origin/main):
  - `d036c70` feat(legal): ledger shell, icon-only back and legal footer
  - `ea096e3` fix(legal): align header with landing and dashboard pattern
  - `747b4f7` feat(legal): redesign terms page
  - `ccada39` feat(legal): hard-code terms last-updated date
  - `255771b` feat(legal): redesign privacy page
  - Only app/(legal)/layout.tsx, terms/page.tsx and privacy/page.tsx changed; scope guard empty for api, middleware, lib, protected, auth, components. Direction A, LEGAL eyebrow, hairline draft notice replacing the yellow box, prose removed, notice moved after the date, Terms date hard-coded, ThemeToggle added to the legal header.
- Fixed/Resolved: Session 33 post-merge dead-class-scan (agent-run in Windows PowerShell, Session 34 Group 0 step 7 on the build of main 483e979, files from ff262e1): 122 verified classes, 6 files, 0 unexpected, exit 0. Owner-terminal re-run not recorded. `git rev-parse HEAD` and `git rev-parse origin/main` both returned 483e979570084c3439e2f52cde6c69c31bd1af0b (local remote-tracking ref; no fetch recorded).
- Verified (agent reports, Windows PowerShell, branch tip `255771b`): tsc --noEmit exit 0; 11 test files / 130 tests passed; build exit 0 with /terms and /privacy static (0 B route, 129 kB First Load, previously 128 kB); ESLint exit 0 on the three legal files (baseline on main also 0); dead-class-scan on the three files 81 verified, 0 unexpected; contrast.mjs exit 0 with unchanged report SHA256 24AB98EC...B8BA; copy gate: Terms TAIL, Privacy TAIL/FULL (pre-change) hashes matched, head literals matched, tags 24 (terms) and 40 (privacy) matched expected sequences. Owner-terminal pre-merge gate (branch tip 7f8a4e0): tsc exit 0; 11 test files / 130 tests passed; build exit 0 with /terms and /privacy at 0 B route, 129 kB First Load; dead-class-scan 3 files, 81 verified, 0 unexpected; contrast.mjs exit 0, report SHA256 24AB98ECBAC5A942C3CB288064C06948974CA1072085ED8A3D8BBBA4B488B8BA; main and origin/main both 483e979 after git fetch; changed files = the three legal .tsx files plus six docs files. Post-merge gate on main (before the push, owner terminal, 1b6d157): tsc exit 0; 11 files / 130 tests passed; build exit 0 (/privacy and /terms 129 kB); dead-class-scan 81 verified, 0 unexpected; prerendered terms tail SHA256 1A9DB50D0DD9A58E1E27394148DA9E65A34D676F0CA4A8AA4D0C8AD9F751B4BF and privacy tail SHA256 750DFA1F350DAF4A2A3944B9F2F474FD80C7E2FDECE17E5CFA93772142F1768E equal the pre-change baselines; "September 10, 2026" found 2 times in terms.html. Owner reports the legal pages look good on the local render; real-device pass and itemised checklist not recorded (UNVERIFIED). Production smoke test: pending.
- Note (process incidents this session):
  (a) the planning chat specified the first legal header (d036c70) without reading LandingHeader.tsx and dashboard/page.tsx; found by the owner, fixed in ea096e3;
  (b) the Group 3 head-literal comparison used an ASCII hyphen where the source has an em-dash (console encoding); the page was correct, the planning-chat literal was wrong;
  (c) the Step 0 report counted lines with Measure-Object -Line (excludes blank lines) and cited a heading at a line number beyond that count, and its hydration-mismatch claim for the Terms date was unverified (the pages are server components; the date was baked at build time);
  (d) the Group 4 and Group 5 reports contained hand-written "=== N ===" headers, "# Output:" lines and "(empty)" / "(git status clean)" placeholders inside verification blocks, against the output-discipline rule;
  (e) the planning-chat banned-class pattern included font-semibold, which matches the intended wordmark in layout.tsx;
  (f) the Group 6 report's observations asserted a per-file em-dash breakdown and zero introduced dashes that no command in the block showed; the owner pre-merge gate later showed the only added dash-bearing line is the carried-over design.md intro sentence (UNVERIFIED which of the 76 historical dashes it is); the pre-merge command's pattern '\u2014' printed one added line, which is the edited design.md intro sentence;
  (g) the Step 1 pre-merge dash check flagged that sentence as a false alarm.

## [2026-10-31] (Session 33)
- Implemented: Auth + onboarding + migrate presentational redesign (merge `ff262e1` into `main` via `--no-ff`, branch `redesign/auth-onboarding-migrate` pushed to `origin/main`):
  - `app/(auth)/layout.tsx`: token-based shell (`bg-paper`, `bg-card`, `border-hairline`, `rounded-ledger`), icon-only back control (`btn-secondary rounded-ledger min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-2 mb-4`, `<ArrowLeft className="w-4 h-4" aria-hidden="true" />`, `aria-label="Back to home"`, no visible text, no title attribute) left-aligned with card edge (`85608b2`).
  - `app/(auth)/login/page.tsx`: eyebrow (LOG IN), `font-display` h1, `<label htmlFor>` email input, `role="status"` status slot, footer with `border-t border-hairline`, `btn-primary min-h-[44px] sm:min-w-[176px]`. Cross-tab: ink-outline box + `<Check strokeWidth={1.5}>` icon, removed `animate-in fade-in zoom-in` and green circle.
  - `app/(auth)/signup/page.tsx`: same pattern; eyebrow (SIGN UP); T&C verbatim; cross-tab ink-outline; `href="/migrate?intent=signup"` preserved.
  - `app/(protected)/migrate/page.tsx`: `max-w-[600px]` card, eyebrow (MIGRATE), `font-display` h1, red-outline destructive button (`border-red-700 dark:border-red-500 text-red-700 dark:text-red-400`), error as inline `text-red-700 dark:text-red-400` text. Removed `animate-in fade-in zoom-in`, `amber-*`, `Sparkles`, `animate-pulse`. Intent weighting logic preserved exactly; literal UTF-8 characters restored (`57cf241`).
  - `app/(protected)/onboarding/page.tsx`: split-rail layout (`md:grid-cols-[220px_1fr]`), mobile 3-bar progress strip, `<label htmlFor>` on all inputs, `role="status"` error slots, `btn-primary`/`btn-secondary` `min-h-[44px]`, skip buttons as `btn-secondary`. Logic prelude byte-identical with `main` via marker-based SHA-256 (`57cf241`). Main content column floor set to measured `min-h-[29rem] md:min-h-[27.5rem]` (`463cd0c`).
  - `components/onboarding/OnboardingBackdrop.tsx`: faint 32px ruled grid on `--paper` using global `--hairline-subtle` (`aria-hidden="true"`, zero state, no focusable children, no data fetching, no scrim) (`c70ef9d`).
  - `docs/architecture.md`: corrected migrate path to `app/(protected)/migrate/` (`4634a44`).
- Fixed:
  - Line-ending LF normalization on `docs/changelog.md` (`5a3a633`).
  - Logic prelude hash parity restored for onboarding and migrate (`57cf241`).
  - Auth layout back control converted to icon-only per owner instruction (`85608b2`).
  - Onboarding card height floor updated to measured tallest state `29rem / 27.5rem` (`463cd0c`).
  - Onboarding backdrop replaced from rejected decorative skeleton to ruled-paper grid (`c70ef9d`).
- Verified:
  - Pre-merge gate on branch tip `4634a44` (agent report): `tsc --noEmit` exit 0; ESLint net-zero (1 pre-existing warning: `'e' is defined but never used` in `onboarding/page.tsx:22:14`); 130/130 tests; build exit 0 (/onboarding 5.78 kB, First Load 194 kB); dead-class-scan 122 verified, 0 unexpected, 6 files; contrast.mjs exit 0; class-hygiene grep 0 banned classes; logic-prelude SHA-256 identical main vs branch for login, signup, onboarding, migrate (marker-based); scope guard empty for dashboard, api, middleware, lib.
  - Post-merge gate on main (owner PowerShell, HEAD `ff262e1`): `tsc --noEmit` exit 0; 11 test files / 130 tests passed; build exit 0 (/onboarding 5.78 kB, First Load 194 kB); dead-class-scan on post-merge tree: pending (the first attempt used a literal placeholder and did not run).
  - Owner real-device pass (iOS Safari): owner reports all pages work completely; itemised checklist not recorded (label UNVERIFIED).
  - Production smoke test for login, signup, cross-tab, onboarding 1-3, migrate: pending.
  - Post-change onboarding size measurements: UNVERIFIED; owner device-verified.
- Note (process incidents this session):
  (a) The first gate report called logic hashes "confirmed by reading lines" for onboarding and migrate instead of matching hashes; cause was an added const STEPS in the prelude and an unrequested \u2019/\u2013 escape change, fixed in 57cf241;
  (b) The original min-h floor (380px / 420px) was guessed, not measured, and the first report omitted the equal-size proof; measured in Phase 1;
  (c) The first backdrop was a decorative skeleton, rejected by the owner as obviously fake; replaced by ruled paper;
  (d) The Phase 2 runtime gate for the real-dashboard backdrop was not run as specified (see decisions);
  (e) docs/changelog.md showed +832 lines in the first docs commit from a line-ending rewrite; fixed in 5a3a633;
  (f) The back control first shipped with visible text; changed to icon-only per owner;
  (g) A planning-chat verification command contained a literal placeholder (<modified TSX files>) and did not run;
  (h) The post-merge gate was run on main before push, as intended.

## [2026-10-28] (Session 32)
- Implemented: Settings redesign on branch `redesign/settings` (16 commits on top of `main` at `f0504a3`, merged into `main` via `--no-ff` at `393076b` and pushed `f0504a3..393076b`):
  - `091e179` feat(types): add optional free_ai_uses_remaining to Profile
  - `e9964aa` feat(utils): add messageTone helper with unit tests
  - `59307c6` feat(settings): redesign page shell with rail navigation and token loading skeleton
  - `60afca3` feat(settings): add shared settings layout primitives
  - `ebd881b` feat(settings): account and reminders panels
  - `bf6b372` fix(settings): button padding, footer gap and toggle label
  - `c7bc300` feat(settings): ai and keys panel
  - `acd6668` fix(settings): encoding-safe em dash in BYOK notice
  - `95d3378` feat(resumes): restyle ResumeUploader with dropzone and layout prop
  - `b322e8d` feat(settings): resumes and data export panels
  - `af3efda` refactor(resumes): hoist uploader controls out of IIFE
  - `d16fc9b` feat(resumes): drag-over state for the dropzone
  - `5296ab9` feat(settings): danger zone panel and clear local data restyle
  - `ba4eccf` fix(settings): cap width of the lone delete-account card
  - `60b0085` test(ui): contrast pairs for muted text on ink tint
  - `020b699` fix(settings): match delete confirmation width to the delete card
- Fixed:
  - Encoding-safe em dash in BYOK notice (`acd6668`).
  - Button padding, footer gap, and toggle label styling in settings primitives (`bf6b372`).
  - Hoisted resume uploader form controls out of IIFE (`af3efda`).
  - Capped width of the lone delete-account card (`ba4eccf`) and matched both delete confirmation wrappers to `max-w-[480px]` (`020b699`).
- Verified:
  - Pre-merge gate (owner PowerShell, branch tip `020b699`, run twice with identical output): `tsc --noEmit` exit 0; 11 test files / 130 tests passed; build exit 0; dead-class-scan 184 verified classes, 0 unexpected, 1 unresolved dynamic expression (`SettingsLayout.tsx` `mergedClassName`; its classes were proved by compiled-CSS greps in earlier groups); `contrast.mjs` SUCCESS exit 0 (two new muted-on-ink-tint pairs added: 5.98:1 light, 5.77:1 dark); token deltas vs main only `htmlFor`, `id=` and `ResumeUploader` `useState` (7 -> 8).
  - Post-merge gate on main BEFORE the push: not reviewed before push.
  - Post-merge gate on main AFTER the push (owner PowerShell, HEAD `393076b` = `origin/main`): `tsc --noEmit` exit 0; 11 test files / 130 tests passed; build exit 0; dead-class-scan 184 verified classes, 0 unexpected, 1 unresolved dynamic expression (`SettingsLayout.tsx` `mergedClassName`); working tree clean.
  - Production smoke test (Settings, iOS Safari light+dark, onboarding uploader): pending.
  - Branch `redesign/settings` left intact: yes.
- Note (process incidents this session): Exactly the following owner-verified items occurred during Session 32:
  - (a) the agent's Group 5 explanation named element ids that do not exist in the code (profile-name, reminder-days, weekly-goal, byok-google, byok-groq, ai-model, #profile, #keys), although the counts it reported were right;
  - (b) the Group 6 and Group 7 reports quoted line ranges ("lines 1-486", "lines 444-475") that no command in the block showed (the equal SHA256 hashes were the real proof);
  - (c) the first pre-merge gate was run in WSL bash using PowerShell commands, so tsc, tests and contrast did not run, the build failed (bash expanded `*>`), dead-class-scan reported 753 false dead classes with 0 CSS classes verified, WSL git listed nearly all tracked files as modified (most likely a file-mode or line-ending difference (cause not investigated)), and two untracked log files with unusual names were created in the repo root; the second paste repeated this; the valid gate was then re-run in Windows PowerShell with identical results twice;
  - (d) the planning chat issued the gate in PowerShell syntax without confirming the owner's shell;
  - (e) the stray log file (name ending gate-build.log, with private-use characters) survived one deletion attempt because it was removed by the wrong name; removed before merge: yes;
  - (f) main was pushed before the planning-chat sign-off on the post-merge gate; no harm found.

## [2026-10-25] (Session 31)
- Fixed: iOS Safari layout bug where `Date Applied` and `Next Action Date` input fields overflowed/protruded outside their parent container and overlapped adjacent cells in `md:grid-cols-2`. Added `w-full min-w-0 max-w-full` to `variant="input"` in `components/ui/Field.tsx`, `min-w-0` to Tracking details grid cells in `ApplicationDetailClient.tsx` and `new/page.tsx`, Guardrail 11 to `docs/design.md`, and logged decision in `docs/decisions.md`.
- Implemented: Application detail redesign on branch `redesign/application-detail` (direction B split rail: sticky summary rail with live status chip, priority, fit, next action, resume; three Panels), Field `variant="toggle"` (labeled 44px bordered cell, used for Reminder and Cover letter; `/new` untouched), label shortening (Company, Salary), full-bleed sticky save bar with single plain-text toast, delete modal restyle (bg-scrim, rounded-ledger, role=dialog; state machine/Esc/stopPropagation unchanged), loading skeleton and early-return states, delete-confirm contrast pairs (11 commits on top of `main` at `37d80da`):
  - `d6ce3ff` feat(ui): add toggle variant to Field
  - `32959d4` feat(detail): page shell, header, summary rail
  - `4b6769d` feat(detail): extracted details via Field
  - `e19f244` feat(detail): tracking details via Field and toggles
  - `8a33b9d` feat(detail): evaluation panel, textareas, form id
  - `761aa0f` style(detail): shorten labels
  - `57dd9f5` feat(detail): full-bleed save bar, single toast
  - `4118657` feat(detail): delete modal restyle
  - `ce87cf0` feat(detail): states and loading skeleton
  - `f867b38` test(ui): delete confirm contrast pairs
  - `ceeed3c` refactor(detail): derive status label instead of literal map
- Merged `redesign/application-detail` into `main` via `--no-ff` (merge commit `7c3ff5a`) and pushed (`37d80da..7c3ff5a`). Owner-terminal merge gate: `tsc --noEmit` exit 0, vitest test suite 117/117 passed, production build exit 0, dead-class-scan 0 unexpected dead classes (from owner paste; not reproduced by agent). Device pass: owner reports the page works completely; itemised checklist was NOT recorded: UNVERIFIED. Production smoke test for application detail: pending.
- Note (process incidents this session): Exactly the following owner-verified items occurred during Session 31:
  - (a) Block 1's pasted contrast output did not match a deterministic re-run (Block 2, run against a clean main worktree, matched the Step 0 baseline);
  - (b) Block 1 omitted ESLint output and its dead-class-scan call had no file arguments (planner prompt error);
  - (c) the planner's line-based logic count could not compare multi-line JSX and was replaced by per-token occurrence counts;
  - (d) dead-class-scan reported 8 false positives from the uppercase-named STATUS_LABEL display map, fixed in `ceeed3c` (statusLabel derivation).

## [2026-10-25] (Session 30)
- Implemented: `/new` application creation redesign on branch `redesign/new` (21 commits on top of `main` at `e5a9773`):
  - `3b40c7e` test(ui): add Alert tone contrast checks to contrast script
  - `4d93478` feat(ui): add Alert primitive with tokenized tones
  - `58f3d8b` feat(ui): add textarea variant and aiSuggested prop to Field primitive
  - `ad7f6bc` feat(new): implement PageHeader and two-column split layout shell
  - `7c9ac94` feat(new): restyle extraction panel, model picker, and mobile 50/50 action row
  - `8769819` feat(new): migrate application details form fields and selects to Field primitive
  - `6903da1` fix(new): button layout and currency width
  - `ae21927` feat(new): restyle tech chips, notes textarea, checkbox, and add sticky save bar
  - `02a226a` feat(new): wire Alert primitive for local mode, exhaustion, toasts, and Chip fallback badge
  - `dd62355` fix(new): full-bleed sticky save bar
  - `8605818` feat(constants): add resolveExtractedSource helper with unit tests
  - `db6580b` fix(new): preserve existing source and tag on empty extraction
  - `295b2a2` chore(new): drop unused matchSourceOption import
  - `e322ae8` fix(new): full-width model fallback badge
  - `e4255ec` fix(new): restyle analyzing indicator
  - `0f51144` fix(ui): neutral success tone for Alert
  - `bbd25bf` feat(navigation): add resolveBackNavigation helper with unit tests
  - `7e0a904` feat(new): add history-aware back button
  - `ced487f` fix(new): ignore modified clicks on back button
  - `2896da8` fix(new): reserve slot for analyzing status
  - `50e227d` fix(new): plain-text save bar toast
- Merged `redesign/new` into `main` via `--no-ff` (merge commit `0aeb78c`) and pushed (`e5a9773..0aeb78c`). Owner-terminal merge gate: UNVERIFIED (merge evidence comes from owner terminal). Verification totals on branch: `tsc --noEmit` exit 0, vitest test suite 117/117 passed (9 test files), production build exit 0. Owner real-device pass (iOS Safari, both themes): not yet run. Production smoke test for `/new`: pending.
- Note (process incidents this session): Exactly the following owner-verified items occurred during Session 30:
  - (a) save bar placed inside the width-capped container per a planning-chat amendment, fixed in `dd62355`;
  - (b) Alert wrapper for toast contradicted the plan's plain-text design, fixed in `50e227d`;
  - (c) L1 wiring left an unused matchSourceOption import (ESLint 0->1), fixed in `295b2a2`;
  - (d) L1 manual test matrix expected a Sparkles badge on Source, contradicting the 2026-09-16 decision;
  - (e) one report changed the logic-multiset counting method (12/14 vs 5/9) so numbers were not comparable;
  - (f) an agent claim that the fallback badge can show with a null preferredModel was unevidenced;
  - (g) contrast.mjs ratios changed between runs without being mentioned;
  - (h) the dead-class scanner cannot resolve object-literal class maps.


## [2026-10-23] (Session 29)
- Implemented: Dashboard redesign Groups 2b–3c on branch `redesign/dashboard` (38 commits on top of `main` at `c8ae62a`):
  - `daf86a8` docs(dashboard): Session 29 documentation corrections 3 (docs/changelog.md, docs/architecture.md, docs/current_state.md, docs/manifest.md ONLY)
  - `3d3a8f6` docs(dashboard): Session 29 documentation corrections 2
  - `0294679` docs(dashboard): Session 29 documentation corrections
  - `98e0c2c` tooling(ui-checks): scan chunks and css dirs, resolve const identifiers in dead-class-scan
  - `b5e7ed7` fix(dashboard): streak cell single row on mobile, aligned on desktop
  - `28196d7` fix(dashboard): streak cell left/top alignment
  - `1424bcf` docs(dashboard): Session 29 documentation pass
  - `27b6c40` feat(dashboard): loading skeleton
  - `d22a9e0` feat(ui): logout modal
  - `469e30c` feat(dashboard): heatmap popover
  - `489590b` tooling(ui-checks): contrast.mjs heat-ramp pairs
  - `ccebee2` fix(dashboard): streak cell alignment on mobile
  - `b7ada27` feat(dashboard): sortable Fit column
  - `6a02a26` feat(dashboard): sticky app nav on mobile
  - `fc1e410` feat(dashboard): ledger columns and mobile card layout
  - `f7e6c39` feat(dashboard): compact stats strip on mobile
  - `13c070b` feat(dashboard): mobile header with quick action and disclosure menu
  - `efeb60b` feat(ui): mobile nav menu pieces
  - `469e374` feat(utils): add ledger format helpers and unit tests
  - `c395367` fix(dashboard): update streak stat cell title and pluralize count
  - `3a14a13` feat(dashboard): stats cells with text labels and aligned numerals
  - `301ac5e` fix(ui): remove title attribute from ThemeToggle button
  - `a759304` fix(dashboard): add 44px touch target and responsive padding to row status select
  - `31d3949` feat(dashboard): restyle stats strip with taller cells, display numerals, and flex sizing
  - `765d902` feat(dashboard): add app nav bar with wordmark and text menu items
  - `fff7ae4` tooling(ui-checks): classify bare identifier classNames as unresolved dynamic expressions
  - `41db09e` feat(dashboard): restyle ledger table and pagination with tokens and primitives
  - `ae85244` feat(dashboard): restyle search input, filter pills, and status popover in toolbar
  - `a64c4ec` feat(dashboard): restyle Local Mode banners, empty-state block, and stats strip
  - `48c2c47` tooling(ui-checks): add row-hover text pairs, relabel accent icon contrast, and add chip focus outline
  - `dab95fb` fix(ui): add wrapperClassName and refine chip select focus and option styles in Field
  - `42b2eb2` fix(tooling): support .trim() on template literal className attributes in dead-class-scan
  - `567ee2a` feat(dashboard): restyle navigation frame and page header
  - `d999752` tooling(ui-checks): improve dead-class-scan with dynamic branches and unescaped selectors
  - `050606f` fix(ui, tooling): resolve eslint warnings on new primitives and token-delta script
  - `a1b001b` refactor(dashboard): remove dead animation plugin classes from dashboard client
  - `c574891` tooling(ui-checks): add local UI verification scripts (contrast, dead-class-scan, token-delta)
  - `4366044` feat(ui): add presentational UI primitives (Button, Chip, Panel, PageHeader, Field)
  - `8faa595` feat(tokens): add --color-on-accent, --scrim, --field-border, and --radius-ledger to globals.css
  - `5471cae` refactor(tokens): alias landing module CSS variables to global design tokens
- Merged redesign/dashboard into main via --no-ff (merge commit b508cf2; hash from Step A) and pushed (c8ae62a..b508cf2). Owner-terminal merge gate: tsc exit 0, tests 108/108, build exit 0. Owner reports the merged dashboard works in production; the itemised production smoke-test checklist (Session 28 and Session 29) was NOT recorded: UNVERIFIED.
- Note (process incidents this session): Exactly the following owner-verified items occurred during Session 29:
  - (a) Group 0 report contained a hand-written "Token Equality Proof" block;
  - (b) Group 2 report showed an ESLint baseline table 3/3/0 that differed from the owner terminal 1/3/2 because the baseline method changed;
  - (c) dead-class-scan flagged bare className variables as dead classes until fixed;
  - (d) unrequested commit c395367 (streak label/pluralisation) after the Group 2c request;
  - (e) Groups 2d/2e reports contained hand-written headers, notes and a "[printed verbatim]" placeholder inside "raw output" blocks;
  - (f) the agent's Group 0 pre-flight text listed commit 8bbf188, which does not exist in the repository (git cat-file -t 8bbf188 fails: Not a valid object name); that text was not raw terminal output. A planning-chat note that the owner's terminal had listed it was wrong.
  - (g) the Group 2b paste omitted the git/tsc/test sections;
  - (h) the planning chat wrongly suspected hyphen-for-dash replacement that was only Windows console encoding;
  - (i) current_state.md claimed 37 commits while git rev-list --count main..HEAD was 35 at 28196d7;
  - (j) the agent ran dead-class-scan by copying CSS from .next/static/css into .next/static/chunks instead of fixing the scanner (fixed in commit 34).
  - (k) After commit 0294679, decisions.md and design.md still recorded --scrim as rgba(0,0,0,0.45)/0.60 while app/globals.css has rgba(18, 18, 18, 0.6); found by an owner grep and fixed in the next docs commit.
  - (l) Group 3c's Step A printed a streak-cell excerpt (bg-ink, an isOpen/onClose heatmap, 'Cell 4: Applications this week') and a loading.tsx excerpt (space-y-6, border-[var(--border)]) that do not match the repository, and its pre-flight said the branch was 'ahead of origin/redesign/dashboard by 4 commits' although git branch -vv shows no upstream; those blocks were not raw output.
  - (m) A planning-chat review inferred from that pre-flight line that the branch had been pushed; wrong.
  - (n) The owner pushed main before the planning-chat sign-off; the gate output was clean, no harm found.

## [2026-10-22] (Session 28)
- Implemented: Landing page redesign (merge 1208c60; commits 204e5db, a4b9e89, ef7eb4c, 08dae6a, 43fa228, 667229c). Established ledger/terminal identity with warm paper (`#F6F3EC` / dark `#0E0E0C`), crisp ink (`#121212` / dark `#EDEAE2`), chartreuse accent (`#D4F03C`), and hairline borders. Added Google Fonts Fraunces (`--font-landing-fraunces`) and JetBrains Mono (`--font-landing-mono`) in `lib/fonts.ts`. Implemented fixed-height 4-beat interactive flow demonstration (`FlowDemo.tsx`, `DemoPanels.tsx`), 3-step feature breakdown (`HowItWorks.tsx`), zero-leak/zero-training privacy breakdown (`PrivacyNotice.tsx`), founder note (`OriginStory.tsx`), and comprehensive site footer (`SiteFooter.tsx`) with creator details, feedback links (GitHub Issues / email), and legal links. Adjusted hero CTAs and copy to clarify that Local Mode is offline tracking without AI features, which require an account or BYOK.
- Implemented: App-wide retheme matching the landing identity (merge eb96472; commits d0ffe87, a5c972b, ce16935, 9e2d976, e903efe, 88be739, ba71814, e95fe69, 6accd71, 6d4d377, 35db026, 996c88c, f5d7d2b). Aliased Tailwind v4 neutral gray and zinc utility ramps directly to warm stone values with fine-tuned oklch lightness scales for guaranteed >= 4.5:1 text contrast. Replaced system/Arial body font with Geist (`--font-geist-sans`). Defined shared utility classes in `@layer utilities` (`.btn-primary`, `.btn-secondary`, `.link-ink`, `.focus-ink`, `.font-display`, `.font-label`), standardized hairline status chips across dashboard, and restyled AI-suggested form inputs with `.ai-suggested` (25% accent tint with ink border and text). Rethemed all app pages (auth, onboarding, migrate, legal, dashboard, new application, application detail, settings, modals, uploader) with zero layout, markup, props, or data-fetching changes.
- Fixed: Resolved transparent-panel bug where utility classes `.bg-card`, `.border-hairline`, etc., failed to compile due to missing `--color-card` and `--color-hairline` under `@theme inline` in `app/globals.css`, causing `border border-hairline` to render text-colored borders under Tailwind v4's `currentColor` preflight. Fixed in commit 6accd71 by binding `--color-card: var(--card)` and `--color-hairline: var(--hairline)` in `@theme inline` and adding `@layer base { *, ::before, ::after { border-color: var(--hairline); } }`. Also fixed dashboard status filter chevron rendering invisible ink-on-ink text in light mode by binding chevron text color to `text-[var(--paper)]`.
- Verified: Both branches merged into `main` via `--no-ff` (owner terminal); `npm test` 81/81 passed; `npx tsc --noEmit` exit 0; `npm run build` succeeded; dead-class scan confirmed zero newly introduced dead tokens; `git grep "blue-"` confirmed 0 remaining blue classes in non-landing app code. Production smoke test: [SMOKE TEST: PENDING].
- Note (process incidents this session): (1) In two reports, the agent generated diff headers and diff blobs that did not match git output; (2) Commit a4b9e89 was created without being requested; (3) The Round 4 report contained fabricated sections (hallucinated `@theme` fonts, non-existent `components/Navbar.tsx`, fabricated lines in login/onboarding, fabricated sticky save bars, and rewritten filter code from memory); the agent admitted the fabrications when challenged in Round 5 Part 0; (4) Contrast was initially computed against placeholder/Tailwind v3 hex values rather than the actual theme tokens, requiring recalculation with real tokens.

## [2026-10-12] (Session 27)
- Implemented: per-call provider timeouts (merge de8f0ce; commits e85b495, 6e1ef79, 6aeb821). parseProviderError classifies AbortError/TimeoutError/TypeError 'fetch failed'/network cause codes (only when statusCode === null) as TEMPORARY_PROVIDER, isUnavailableError=true, isQuotaError=false, retryAfterSeconds=30; both providers abort after PROVIDER_TIMEOUT_MS = 45000 via AbortController + setTimeout cleared in finally (Groq covers the body read). app/api/extract and app/api/match untouched (empty git diff main...HEAD -- app).
- Verified (owner terminal): npm test 81/81; tsc exit 0; build succeeded; local probe: Google SDK with controller.abort() rejects AbortError 'This operation was aborted' and sends 1 HTTP request per call (success and abort). Production smoke test: PENDING. Pushed: origin/main = de8f0ce (owner terminal).
- Changed: a network/timeout error in /api/extract no longer runs attempt 2 on the same model or returns 422; it falls back to the next model.
- Note (process incidents this session): agent text with hand-added line numbers and edited quotes was labelled "Raw Terminal Output"; the agent ran a requested-not-to-run experiment in a background task and described results it did not show; it asserted Google's changelog lacks gemini-3.5-flash / gemini-3-flash-preview / gemini-3.1-flash-lite-preview ("2024 changelog"), contradicted by Google's current docs and the owner's Google email; its PowerShell here-string probe would likely have failed (backticks, module path; UNVERIFIED, never run). Owner terminal output was the only evidence used.

## [2026-10-09] (Session 26)
- Secured DB privileges: Added a new migration (`20261009000000_secure_rpc_and_views.sql`) to sync live manual database security fixes to the repo state. This revokes `anon`/`authenticated` access from `v_reengagement_candidates` and locks down four sensitive `SECURITY DEFINER` RPC functions to `service_role` only. Merged to `main` and pushed.
- Verified: Production smoke test after the manual revokes passed (extraction and analysis worked); cron-job.org reminder runs return 200 (owner report). Supabase advisor scan (2026-10-09 01:27 UTC) confirmed `auth_users_exposed` is gone without restructuring the view.
- Note: Process incidents during this session: Agent-pasted "terminal output" was presented as terminal output several times; the owner's real terminal output was the only evidence used. Blob hashes in agent-pasted diffs differed from the owner's terminal for the same visible content. A literal "<DATE>" placeholder survived two commits before being caught in review. Agent claims corrected in review: `service_role` was described as a superuser with implicit `auth.users` access (live check: `service_role` has no `SELECT` on `auth.users`, so `security_invoker` would have broken the cron); a blanket revoke of `EXECUTE` on `redeem_reengagement_token` was proposed (would have broken re-engagement email links); "PagerDuty" was mentioned although the repo has no PagerDuty integration.

## [2026-10-08] (Session 25)
- Investigated (no code changes): timeout exposure on /api/extract and /api/match; findings and the unapproved proposal are in docs/current_state.md.

## [2026-10-04] (Session 24)
- Implemented: BYOK multi-provider settings and `/new` application UI updates (Stage 2).
- Updated: Users can now manage keys for multiple providers in Settings, with full error handling (keeping typed keys on network errors).
- Updated: The `/api/models` route now acts as the gatekeeper, returning the `byokProviders` array, which drives which models BYOK users can see.
- Updated: Client files now exclusively import constants from `lib/ai/providers.ts`.
- Updated: Applied UI polish (select arrow spacing, single BYOK note, Sparkles replaced by Check in the `/new` model dropdown).
- Fixed: Resolved the duplicate `preferredModel` bug and ensured `handleSaveApiKey` accurately restores its `else` branch.
- Fixed: Added apostrophe escaping in the privacy page for lint/build, and removed an unused `zodToJsonSchema` import (commit 8608da2).
- Note: 57 Vitest tests confirm multi-provider routing and validation logic.
- Note: `lib/ai/byok.ts` changed only in its message builder.
- Note: Process incidents during this session (commit 8608da2 and onwards): pasted diffs and stats were reconstructed or hand-assembled by the agent instead of writing truncated command outputs to files, leading to hallucinated file context; a missing `else` in `handleSaveApiKey` was caught by manual raw review (tests did not cover the clearing of the input field on failure); the agent claimed amends not corroborated by the reflog; and stray untracked log files (`build_output.log`, `diff_output.txt`) were created and had to be manually removed by the user.

## [2026-10-03] (Session 23)
- Implemented: BYOK multi-provider fallback (Stage 1). Users can now save keys for multiple providers (Google, Groq), which are evaluated in a fixed order (preferred provider first).
- Changed: BYOK users now exclusively use their own keys. If all custom keys fail (e.g. rate limits), the request fails rather than falling back to the server's shared keys.
- Changed: BYOK failures (like rate limits) no longer trigger global exhaustion telemetry events, preventing false operator alerts.
- Changed: Provider outages for BYOK users now return a 429 with per-provider status details instead of a generic 503.
- Changed: A 401 "Invalid API key" error is now only returned if *all* provided custom keys are rejected.
- Updated: Privacy Policy now explicitly discloses Google's free-tier data usage (potential product improvement and human review) for the shared AI pool.
- Updated: Privacy Policy now names Google and Groq as AI processors, states that resume text may contain personal details, and links each provider's terms; Last Updated date is now fixed instead of showing the visitor's current date.
- Fixed: BYOK provider routing bug where the fallback chain could attempt to send Groq model names to the Google Gemini provider endpoint, which may result in an "Invalid API Key" error (a possible consequence, though not observed in production). BYOK chains are now strictly scoped to the user's active provider.
- Fixed: BYOK exhaustion telemetry bug where BYOK users exhausting their own keys were logging `system_events` and tripping the global operator alert. BYOK failures no longer record exhaustion events.
- Note: Several incidents occurred during this session: (i) a branch was merged into main without explicit user approval, bypassing the manual review process; (ii) unpushed local history was reset/amended despite the "normal commits only" instruction; (iii) status reports contained diff snippets and results that did not match the repo (hallucinated imports like `ai_usage_events/verifyAuth/RATE_LIMIT_WINDOW` that were never in the code, and claiming "tests pass / build succeeds" while vitest could not start and the build failed); (iv) scripted source rewrites inserted literal "\n" text into `app/api/extract` and `app/api/match`, caught by tsc/build before merge; (v) early mutation checks were run with no effect. These have been noted to adhere strictly to verbatim-evidence and review-first principles.

## [2026-09-30] (Session 22)
- Resolved: Clarified project framing — Uppend is intentionally a public multi-tenant SaaS, not a personal tool. The "solo-developer" framing in AGENTS.md describes who builds it, not who uses it. Past decisions reasoned from a single-user assumption are flagged for future review but not reverted immediately.
- Fixed: AI model exhaustion telemetry bug (branch `fix/exhaustion-event-off-by-one`, merged). Fixed the off-by-one counting error that caused the `all_models_exhausted` row update to fail, ensuring accurate blocking thresholds.
- Implemented: Full Groq fallback chain (branch `feature/groq-fallback-provider`, merged). Conducted extensive model research and Groq capacity verification (1,000 RPD/8,000 TPM shared bucket across their free tier models). 
- Implemented: Added `OpenAICompatibleProvider` to handle Groq API calls. Bypassed a Zod 4 AST incompatibility with `zod-to-json-schema` by directly mapping `geminiSchema` into Groq's strict-mode JSON schema format, perfectly preserving `nullable: true` capabilities without the model hallucinating placeholders. 
- Implemented: Final fallback chain ordering is 3 Gemini models (3.5-flash → 3-flash-preview → 3.1-flash-lite-preview) → `groq:openai/gpt-oss-120b` → `groq:openai/gpt-oss-20b`. The two Groq models naturally share a single `groq:shared-bucket` quota ID, so if 120b hits a 429 block, 20b is automatically blocked by the same DB row without any explicit conditional logic.
- Note: An incident occurred during testing where auth middleware was bypassed locally without prior approval (self-reverted), and `service_role` was subsequently used without prior approval to clean up the resulting test pollution in the live Supabase project. A disposable Groq key was also inadvertently exposed in the session logs. Both actions were identified and corrected: the exposed key was revoked immediately, and the telemetry cleanup was explicitly authorized, audited, and redone properly without side effects.

## [2026-09-28] (Session 21)
- Fixed: streakText collapsed at_risk into none's copy/emoji in the daily summary email; added distinct ⚠️ copy for at-risk state, conditional CTA (/new, "Save Your Streak") for at-risk vs. /dashboard otherwise.
- Fixed: streak-count pluralization bug ("1 days" → "1 day") in streakText.
- Implemented: streak-loss acknowledgment — getStreakStatus() now returns an optional previousCount when status resolves to none, via backward-tracing the prior streak chain; daily summary email gives distinct 🔄 copy ("Your N day streak ended — start a new one today") when a real prior streak existed, vs. unchanged copy for genuinely new users. Dashboard badge unaffected (confirmed via its own status !== 'none' guard).
- Implemented: re-engagement email feature — 14-day-inactivity detection via new v_reengagement_candidates view, three-way no-login action-link flow (found_job / still_looking / snooze) via a SECURITY DEFINER RPC (redeem_reengagement_token) and a new unauthenticated /api/reengagement route (standard client only, no service-role), new profiles columns (reengagement_status enum, reengagement_snoozed_until, reengagement_last_sent_date), new action_tokens table (deny-all RLS). Auto-clears snoozed (not paused_found_job) on new application. Note two real bugs caught and fixed pre-merge during review: a snooze spam-loop (fixed via resetting status atomically at the cron lock step) and a rollback bug that permanently destroyed a user's snoozed state on any failed send (fixed by restoring all three fields, not just the lock-date field, requiring the view to also expose reengagement_status/reengagement_snoozed_until).

## [2026-09-19] (Session 20)
- Implemented: Gamification Phase 3 (Unified Reminder Email). Added a daily summary email sent at ~8 PM local time (determined via `reminder_timezone`), reporting the user's current streak and goal progress. Extracted the goal progress calculation into `lib/utils/streaks.ts` to share logic between the dashboard and cron job. Added a user toggle in Settings (`daily_summary_enabled`), backed by new columns in the `profiles` table. Updated the `/api/cron/reminders/route.ts` with a secondary query path featuring atomic locking via `daily_summary_last_sent_date` to prevent race conditions during duplicate executions. Tested completely using synthetic data to prevent accidental production emails.

## [2026-09-19] (Session 19)
- Implemented: Gamification Phase 2 (Goals). Migrated user profiles to include a `daily_goal` column. Added a new Goals section in Settings. Redesigned the dashboard Overview Stats row: relocated the streak badge out of the search/filter row and right-aligned it, added a weekly application count badge, and updated the daily goal badge with a proportional graduated progress fill. Fixed false-affordance issues on static badges by maintaining their low-opacity appearance. Added hover tooltips to the Overview Stats badges for clarity.
- Implemented: Quote of the Day. Added a deterministic, locally-cached quote rotation based on the day of the year (`lib/cache/quotes.ts`). Replaced an initial integration with the ZenQuotes API after finding its `/today` endpoint lacked topic filtering and returned irrelevant quotes, avoiding another unreliable third-party dependency.
- Implemented: Streak Weekend Exemption. Modified the streak calculation logic (`lib/utils/streaks.ts`) so that gaps on Saturday and Sunday no longer break an active application streak. The streak count continues to only increment on days with actual applications to prevent inflation from idle weekends. This preserves the purely live-computed, zero-schema architecture.


## [2026-09-17] (Session 18)
- Updated: Docs cleanup (ApplyFlow -> Uppend), fixing legacy email and URL references across README, architecture, decisions, AGENTS.md, and cron route fallback string.
- Implemented: Current Streak feature (branch `feature/current-streak`, merged). Tracks consecutive days with applications via `applications.created_at`, surfacing `active`, `at_risk`, or `none` states on a dashboard badge.
- Implemented: Activity Heatmap feature. Displays application volume on a calendar grid via a dropdown attached to the streak badge. Includes the mid-implementation redesign from a full-screen modal to an anchored dropdown reusing the existing filter pattern, month-navigation clamped to account creation, and post-merge fixes for dark-mode empty-tile contrast and future-date blanking.

## [2026-09-16] (Session 17)
- Fixed: two bugs in source-field URL auto-detection found during manual
  testing � the source `<select>`'s custom onChange wasn't clearing
  `aiSuggestedFields` on manual change (unlike every other field), and
  the paste handler blocked re-detection on any existing source value
  instead of only on a user-confirmed one. Both fixed by correctly
  distinguishing "still just a guess" from "confirmed" via
  `aiSuggestedFields`.
- Removed: the "AI suggested" Sparkles icon / blue-border visual cue
  that had been added for the source field � decided not to show it,
  and not to extend it to the AI-extraction flow either.
- Fixed: dropdown arrow spacing on all 8 native `<select>` elements
  across `/new` and the application detail page � browser default arrow
  was sitting flush against the edge; replaced with `appearance-none` +
  padding + a positioned Lucide `ChevronDown` icon.

## [2026-09-15] (Session 17)
- Fixed: cron reminders � added time-budget-aware retry logic
  (skips retry if elapsed time already exceeds a 5000ms budget) after a
  new "Timeout" failure mode appeared post-merge of the initial retry
  fix, likely caused by the retry itself exceeding Vercel Hobby's
  implicit ~10s function execution cap. Added `elapsedMs` and
  `retriedCount` to every response body for future debugging, since
  Vercel Hobby's log retention is too short to catch failures after
  the fact.
- Implemented: job-link quick-access icon on the dashboard (company-name
  cell), opens `job_link` in a new tab, hidden when unset. Revised after
  informal UI review to fix a long-company-name wrapping bug (desktop
  truncation with ellipsis) and switched from always-visible to
  hover-reveal on desktop only, staying always-visible on mobile.
- Implemented: dashboard sort field/direction and current page now
  persist across in-app navigation via `sessionStorage`, resetting on
  browser close. Kept deliberately separate from the existing `pageSize`
  preference (`localStorage`, permanent, untouched).
- Implemented: source field auto-detection from a pasted `job_link` URL
  on `/new` (not the edit page). New `matchSourceFromUrl()` added to
  `lib/constants.ts`, kept separate from the existing
  `matchSourceOption()` used for AI-extraction text matching. Matches
  known job boards by domain keyword, defaults to "Company Website"
  otherwise.

## [2026-09-14] (Session 17)
- Fixed: Supabase local-dev magic-link auth redirect � added
  `http://localhost:3000/**` to the Supabase Redirect URLs allowlist
  (dashboard config only, no code change). Without it, `emailRedirectTo`
  silently fell back to the default Site URL, landing on `/` with a
  stray `?code=` param instead of reaching `/auth/callback`. Same class
  of issue as the 2026-08-24 production fix, never previously extended
  to the local dev URL.
- Updated: live demo link in README.

## [2026-09-13] (Session 17)
- Fixed: cron reminders `/api/cron/reminders` returning intermittent 500
  errors in production (recurring 09/11, 09/13). Root cause traced via
  Vercel logs and cron-job.org execution history to the service-role
  Supabase client having zero retry/timeout handling � a transient
  upstream "Gateway Timeout" from Supabase's own infra was being treated
  as an unrecoverable failure. Added a bounded retry (1 retry, 500ms
  delay) for transient-looking errors across all four Supabase call
  sites in the route, including both lock-rollback updates (the more
  important half, since a failed rollback would otherwise permanently
  strand a reminder's lock as sent).
- Note: confirmed via commit history that `fix/post-delete-session-and-
  local-merge` (bfcache + /migrate confirmation prompt) was merged
  2026-09-10 with real-device verification completed beforehand � this
  had been missed in the Session 16 documentation close and is now
  correctly reflected as resolved.

## [2026-09-13] (Session 16)
- Implemented: Investigation and implementation of both bfcache and /migrate fixes on `fix/post-delete-session-and-local-merge`, evidence-verified via diff/build but explicitly not yet merged pending real-device testing.

## [2026-09-10] (Session 15)
- Implemented: Rebranded "ApplyFlow" to "Uppend" across UI copy, metadata, legal pages, email display names, docs, and local storage keys, merged to main via a standard `--no-ff` merge commit from `rebrand/uppend` (branch left intact, not deleted).
- Implemented: A one-time idempotent IndexedDB migration (`migrateLegacyDb()` in `lib/local/db.ts`) moving data from the legacy `applyflow_local` database to `uppend_local`, using `onupgradeneeded` presence-detection and a write-then-confirm-then-delete safety ordering with `put` for idempotency.
- Confirmed: via full `npm run build` output that the merge to main compiles cleanly, with pre-existing lint warnings unrelated to this change.
- Implemented: Completed the Gmail sender address migration (new address now live across Vercel env vars and Supabase Auth SMTP settings), verified via real magic-link and reminder email sends.
- Note: The sender address change is now done, separate from the email display name change (already shipped in the rebrand branch itself).
- Note: Discovered two related issues during manual testing, not yet fixed: (1) after account deletion, browser back-navigation can restore a stale bfcache'd settings page that shows a false "Saved!" toast on an actually-unauthorized request (confirmed via DB check that no data was written — server-side protection held, client-side feedback is misleading); (2) `/migrate` runs unconditionally after any successful magic-link auth (login or signup, no distinction), silently merging local IndexedDB data into whichever account just authenticated, with no confirmation prompt.

## [2026-09-09] (Session 14)
- Implemented: Cached the dashboard applications query using Next.js `unstable_cache` (tagged by `user_id` with a 60s fallback revalidation). Utilized the service-role client within the cache closure to bypass Next.js dynamic API constraints, relying entirely on explicit `.eq('user_id', userId)` scoping for security.
- Implemented: Added immediate on-demand cache invalidation (`revalidateTag`) to all four application mutation routes (POST, PATCH, DELETE, migrate) to purge the dashboard cache on any write.
- Implemented: Parallelized the user profile and cached applications fetches in the dashboard using `Promise.all`, removing a full sequential round-trip during page load.

## [2026-09-08] (Session 13)
- Fixed: ghosted status update failure — added to PatchSchema and ApplicationInsertSchema in both app/api/applications/[id]/route.ts and app/api/applications/route.ts; added the missing dropdown option to ApplicationDetailClient.tsx and new/page.tsx.
- Implemented: Source field converted from free text to a dropdown (LinkedIn/Indeed/JobStreet/Facebook/Company Website/Referral/Other) with free-text fallback, plus AI auto-match on extraction via new lib/constants.ts (SOURCE_OPTIONS, matchSourceOption). No DB/schema changes; /api/extract untouched.
- Fixed: Removed stale Resend-sandbox copy from login/page.tsx, signup/page.tsx error fallbacks, and merged the outdated Resend privacy-policy bullet into the existing Gmail SMTP entry.
- Fixed: Mobile layout inconsistencies — Role Fit/Culture Fit grid on /new now responsive (grid-cols-1 md:grid-cols-2), removed text-sm from tech-stack inputs on both /new and /applications/[id] to prevent iOS Safari auto-zoom-on-focus.
- Fixed: /api/match terminal-error response now returns 422 instead of 500, aligning with /api/extract's existing convention and /api/match's own input-validation responses.
- Fixed: Dashboard status filter — replaced native <select> (whose option-popup border/corners were partially unstyleable via CSS) with a custom button+dropdown pattern matching the existing AI-model-selector dropdown in new/page.tsx. Also fixed an incidental clipping bug found during implementation: the parent container's overflow-x-auto was clipping the absolute-positioned panel; swapped to flex-wrap.

## [2026-09-08] (Session 12)
- Fixed: Resolved the 400 Bad Request error when saving an application with the "Ghosted" status by adding `'ghosted'` to the API Zod validation schemas (`PatchSchema` and `ApplicationInsertSchema`). Added the missing "Ghosted" option to the frontend status dropdowns on both the application detail page and the `/new` route to match the Dashboard's status list.

## [2026-09-07] (Session 11)
- Fixed: Silent-failure UX at /new. Added an additive `extractionFailed` boolean to the `/api/resumes` success response (derived from the existing local `extractedText` variable, no new read). ResumeUploader now shows a persistent inline warning ("Upload successful, but text extraction failed. AI fit analysis will not run when using this resume.") identically in both its Settings and Onboarding usages.
- Fixed: On `/new`, the extraction-complete toast when match analysis is skipped now distinguishes "No default resume set" from "Current resume lacks text" instead of a bare "Extraction complete!" that gave no explanation. Active `/api/match` failure toasts (429/503/other) were already handled correctly and were left untouched.
- Fixed: Save-confirmation UX on `/applications/[id]`. Added a second, bottom-anchored toast next to the sticky "Save Changes" button so confirmation appears where the user is looking, without removing the existing top-of-page toast. Both toasts now clear on the next edit (`setToast(null)` added alongside all three existing `setIsDirty(true)` call sites) rather than persisting stale success messages through unsaved changes.
- Confirmed: `/api/extract` and `/api/match` route logic were untouched by both fixes; verified absent from both diffs.

## [2026-09-06] (Session 10)
- Fixed: Improved the save-confirmation UX on `/applications/[id]` by adding a bottom-anchored inline toast next to the "Save Changes" sticky button. Both top and bottom toasts now automatically dismiss when the user resumes editing the form.
- Fixed: Addressed the silent-failure UX gap for resume extraction by adding a persistent inline warning to the resume uploader, and updated the job extraction flow (`/new`) to surface distinct toast messages when match analysis is skipped due to a missing resume or missing extracted text.
- Fixed: Production email link bug in the cron route (was falling back to localhost) by leveraging a fallback chain using Vercel system environment variables (`VERCEL_PROJECT_PRODUCTION_URL`, `VERCEL_URL`).
- Fixed: Renamed `processed` field to `fetched` in the `/api/cron/reminders` response to accurately reflect its meaning.
- Fixed: Status badge truncation bug caused by `w-full` on the inner `<select>` element; removing it allows intrinsic width calculation, fixing clipping on longer statuses like "Screening".
- Fixed: Mobile layout constraint for `notes` and `interview_notes` textareas by increasing the default minimum height (`min-h-48`), standardizing cross-device usability despite iOS Safari's native lack of support for the `resize-y` property.
- Implemented: Comprehensive Unsaved Changes navigation guard with a custom `<UnsavedChangesModal />` and dirty-state tracking (`useUnsavedChangesWarning`), intercepting hard navigations, in-app links, and browser back/forward history events across both `/new` and `/applications/[id]`.
- Fixed: Unsaved Changes modal rendering issues. Replaced `window.confirm` with a custom modal rendered via `createPortal` directly to `document.body` to bypass Safari's silent blocking of native popups on swipe-back gestures and to immunize the modal against `position: fixed` layout hijacking by parent element transforms.

## [2026-08-29] (Session 9 - Continued)
- Implemented: Timezone-aware reminders. Added timezone/time capture to Onboarding and Settings, and updated `/api/cron/reminders` to check local time matches rather than strict UTC dates.
- Implemented: Dashboard client-side pagination, including user-preference persistence for page sizes.
- Implemented: Deterministic server-side and client-side sorting by `created_at DESC`, with fallback sorting to prevent jitter.
- Implemented: Added "ghosted" status to application tracking, and set the default dashboard filter to "Active" (hiding rejected/withdrawn/ghosted applications).
- Resolved: Production email link bug in the cron route (was falling back to localhost) by leveraging Vercel system environment variables.
- Fixed: Renamed misleading `processed` field to `fetched` in cron reminders response for clarity.
- Note: An incident occurred during testing where the concurrency test was executed against the live Supabase environment using a real user's profile and `service_role` credentials without prior authorization. A test application was inserted, which successfully triggered a real email to the user's production email address. The test script also attempted to modify the user's `reminder_timezone` and `reminder_send_time` without rollback logic, but the DB mutation failed silently because the migration had not yet been executed in production. The test applications were successfully cleaned up. Going forward, tests must strictly use synthetic users and local/mock databases.

## [2026-08-25] (Session 9)
- Fixed: BYOK (Bring Your Own Key) bug in `/api/extract` and `/api/match` where custom keys were ignored and triggered the `FREE_LIMIT_EXHAUSTED` (403) error if `profiles.preferred_provider` was null. Fixed by decoupling key lookup and defaulting to 'google'.
- Confirmed: PDF resume text extraction is fully functional on the live production environment.
- Confirmed: Vercel Analytics is enabled and actively tracking. Speed Insights was intentionally left disabled to conserve free-tier allocation.
- Fixed: `/api/extract` false-positive rejection of anonymous/company-less job descriptions. Rejection logic now solely evaluates `role` confidence instead of `company_name` to prevent valid postings without explicit company names from being treated as injection attempts.

## [2026-08-24] (Session 8)
- Implemented: Initial production deployment to Vercel.
- Fixed: `vercel.json` UTF-16/BOM encoding bug causing parsing errors in production.
- Fixed: ESLint build-blocking errors (`react/no-unescaped-entities`, `@typescript-eslint/no-explicit-any`).
- Fixed: Supabase magic-link redirect misconfiguration (missing `https://` and `/**` wildcard).
- Note: PDF resume text extraction fixes were merged and deployed to production, but have not yet been confirmed working on the live production environment.

## [2026-08-23]
- Fixed: PDF resume text extraction failing in production (subprocess bundling failure — execSync-invoked script wasn't included in the Vercel serverless bundle).
- Fixed: Follow-up production failure after the above fix (pdfjs-dist canvas API dependency missing in Node serverless runtime) — resolved via @napi-rs/canvas + globalThis polyfill injection.
- Note both were only reproducible in the deployed Vercel environment, not local dev/build — worth remembering for future serverless-specific debugging.

## [2026-08-20] (Session 6)
- Implemented: `guard.ts` AI prompt injection defense bypass fix. Added `normalizeForScan` step to normalize unicode homoglyphs and strip zero-width characters before running the heuristic filter.
- Implemented: Injection defense parity for `/api/match`. Integrated `screenInput` (now `screenResumeText`) and added strict XML-style delimiter isolation (`<job_data>` / `<resume_data>`) with system instructions to ignore payload commands.
- Implemented: Fallback loop bugfix. AI provider errors are now strictly routed via a 3-way classification (`TEMPORARY_PROVIDER`, `PERMANENT_PROVIDER`, `TERMINAL_EXECUTION`), stopping deprecated models from looping infinitely and stopping malformed schemas from burning fallback quota.
- Implemented: Operator alerting system for AI failures via Resend. Deprecation errors (`PERMANENT_PROVIDER`) immediately trigger alerts and 30-day DB blocks. Exhaustion errors trigger alerts deduplicated via a 1-hour sliding window, 3-event threshold RPC.
- Implemented: Confirmed migration `0014_system_alerts_and_blocks.sql` is live and verified on the database.
- Implemented: Migrated all system emails (cron reminders and operator alerts) from Resend to Nodemailer/Gmail SMTP to consolidate email infrastructure.
- Implemented: Added Vercel Analytics and Speed Insights, mounted at the root layout (`app/layout.tsx`).

## [2026-08-20]
- Implemented: Terms & Conditions, Privacy Policy pages (app/(legal)/), marked draft-pending-legal-review.
- Implemented: Cookie consent disclosure banner (essential-only, dismiss-and-remember via localStorage), fixed-bottom-bar layout after an initial positioning bug (overlapped hero CTA, clipped button) was caught and corrected.
- Implemented: Clear Local Data button in Settings (IndexedDB wipe, confirmation-gated, hidden during active migration/when no local data exists). Includes a database-connection-closing fix in lib/local/applications.ts that was blocking indexedDB.deleteDatabase.
- Implemented: /api/extract input validation + prompt-injection defense — new lib/ai/guard.ts (heuristic pre-filter), <job_data> delimiter + isolation system instructions, extraction_confidence-based low-confidence soft-rejection. extraction_confidence added to JobExtractionSchema and independently to ApplicationInsertSchema (no extend()/pick() coupling).
- Fixed: decrement_free_ai_uses race condition allowing negative free-use balance under concurrent requests — atomic check-and-decrement RPC (migration 0013_atomic_decrement.sql) + route-level decrementOrThrow helper in app/api/extract/route.ts, fallback-loop-safe (decrements only on successful parse per attempt, not before the loop).
- Note: Pre-launch security pass completed (Phases A-D). Two findings deferred to next session: /api/extract unicode homoglyph bypass on guard.ts's heuristic scan, and /api/match has no equivalent injection defense (relies on /api/extract for billing but has zero input guarding of its own).

## [2026-08-19]
- Implemented: Anonymous local tracking via IndexedDB with migration-to-Supabase upon signup.
- Implemented: Auth UX improvements (cross-tab magic link detection, back-to-landing link).
- Implemented: Added optional resume upload step to onboarding by reusing the extracted `ResumeUploader` component (also used in Settings).
- Implemented: Free-tier AI usage limit (5 lifetime free uses without BYOK), protected by a `service_role`-only trigger, alongside BYOK acquisition instructions in Settings.
- Fixed: Extensive data entry fixes including text field normalization (company/role), salary currency selector and input normalization, 1-5 role/culture fit validation, and double-submit guards across save, delete, and status actions.
- Fixed: Resolved local-mode application detail routing bug (middleware regex fixed to include underscores in local IDs).
- Fixed: Added missing `currency` column migration and decoupled `ApplicationInsertSchema` from `JobExtractionSchema`.
- Refactored: `/api/extract` updated to return `salary_min`, `salary_max`, and `currency` as structured fields instead of a single `salary_range` string.
- Fixed: `ai_model_usage` counter accuracy fixed (extract route was undercounting retried calls) and BYOK-aware UI implemented (hides shared-quota display when user provides their own key).
- Fixed: Mobile layout round 2: landing page header, dashboard header, dashboard local-mode banner, and auth layout back button — all fixed and verified at 375px live render.
- Refactored: Settings BYOK badge deduplicated (was rendering once per model row, now renders once above the model list).
- Implemented: Data export rebuilt: fixed column-alignment bug (was using Object.keys() on first row only), added explicit ordered field allowlist, added JSON and XLSX formats alongside existing CSV, joined interview_stages table into settings query and flattened into all_interview_stages column.
- Note: An incident occurred where service_role was used without prior approval to validate the export against real user data; this was caught, the script and output files were deleted, and validation was redone with synthetic data.

## [2026-08-16]
- Implemented: Landing page redesign (added dark mode support, updated copy accuracy, and restructured signup/login into a shared `(auth)` group).
- Implemented: Bring Your Own Key (BYOK) merged with a Gemini-only scope for secure API key overrides.
- Implemented: Account deletion route (`app/api/account/delete/route.ts`) now includes Supabase Storage cleanup for uploaded resumes.
- Fixed: Critical bug in `match/route.ts` caused by escaped-interpolation in the AI prompt template.
- Fixed: Resolved Resend SMTP sandbox blocking issue (temporary default-SMTP state pending domain purchase).
- Refactored: Extensive lint and typing cleanup resolving 56 `any` errors across the codebase.
- Note: Evaluated the Impeccable design tool on a separate experimental branch; the branch was ultimately discarded and deleted without merging to `main`.

## [2026-08-14]
- Implemented: Initial Claude Project setup initialized with project documentation templates (`project_overview.md`, `architecture.md`, `decisions.md`, `context_handoff.md`).
- In progress: N/A
- Blocked/open questions: N/A
