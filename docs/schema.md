# Uppend Database Schema

This document is a snapshot of the actual PostgreSQL database schema as generated from the `supabase/migrations/` files.

## Tables

### `users`
Synced directly from `auth.users` via a foreign key with cascade deletion.
- `id` (UUID, Primary Key, Default `gen_random_uuid()`, References `auth.users(id)` ON DELETE CASCADE)
- `email` (TEXT, UNIQUE, NOT NULL)
- `created_at` (TIMESTAMPTZ, NOT NULL, Default `NOW()`)

### `profiles`
User profile data, linked to authentication.
- `id` (UUID, Primary Key, References `auth.users(id)` ON DELETE CASCADE)
- `full_name` (TEXT, NOT NULL)
- `created_at` (TIMESTAMPTZ, NOT NULL, Default `NOW()`)
- `preferred_model` (TEXT, nullable)
- `preferred_provider` (TEXT, nullable)
- `free_ai_uses_remaining` (INT, NOT NULL, Default `5`, range 0 through 5 after migration `20261223000000_ai_run_admission.sql`)
- `reminder_timezone` (TEXT, nullable)
- `reminder_send_time` (TIME, nullable, Default `'09:00:00'`)
- `daily_goal` (INT, NOT NULL, Default `5`, CHECK `daily_goal > 0`)
- `daily_summary_enabled` (BOOLEAN, NOT NULL, Default `FALSE`)
- `daily_summary_last_sent_date` (DATE, nullable)
- `reengagement_status` (`reengagement_status` enum `'active','paused_found_job','snoozed'`, NOT NULL, Default `'active'`)
- `reengagement_snoozed_until` (TIMESTAMPTZ, nullable)
- `reengagement_last_sent_date` (DATE, nullable)

### `applications`
Core entity for tracking job applications.
- `id` (UUID, Primary Key, Default `gen_random_uuid()`)
- `user_id` (UUID, NOT NULL, References `users(id)` ON DELETE CASCADE)
- `company_name` (TEXT, NOT NULL)
- `role` (TEXT, NOT NULL)
- `tech_stack` (TEXT[], array of strings)
- `date_applied` (DATE)
- `status` (`application_status` enum, NOT NULL, Default `'draft'`)
- `job_link` (TEXT, nullable)
- `location` (TEXT, nullable)
- `salary_range` (TEXT, nullable)
- `currency` (TEXT, Default `'PHP'`)
- `source` (TEXT, nullable)
- `recruiter_name` (TEXT, nullable)
- `contact_info` (TEXT, nullable)
- `next_action` (TEXT, nullable)
- `next_action_date` (DATE, nullable)
- `priority` (`application_priority` enum, nullable)
- `resume_version` (TEXT, nullable)
- `cover_letter_sent` (BOOLEAN, Default `FALSE`)
- `role_fit` (SMALLINT, nullable)
- `culture_fit` (SMALLINT, nullable)
- `rejection_reason` (TEXT, nullable)
- `notes` (TEXT, nullable)
- `raw_jd` (TEXT, nullable)
- `extraction_confidence` (JSONB, nullable)
- `created_at` (TIMESTAMPTZ, NOT NULL, Default `NOW()`)
- `updated_at` (TIMESTAMPTZ, NOT NULL, Default `NOW()`, auto-updates via trigger)
- `interview_stage` (TEXT, nullable)
- `interview_notes` (TEXT, nullable)
- `reminder_enabled` (BOOLEAN, Default `FALSE`)
- `next_action_reminder_sent` (BOOLEAN, Default `FALSE`)

### `resumes`
Stores references to physical PDF/DOCX resumes uploaded by the user.
- `id` (UUID, Primary Key, Default `gen_random_uuid()`)
- `user_id` (UUID, NOT NULL, References `auth.users(id)` ON DELETE CASCADE)
- `version_label` (TEXT, NOT NULL)
- `storage_path` (TEXT, NOT NULL)
- `extracted_text` (TEXT, nullable)
- `is_current` (BOOLEAN, Default `false`)
- `created_at` (TIMESTAMPTZ, Default `NOW()`)

### `ai_model_usage`
Internal tracking for Gemini API rate limits and fallbacks.
- `model_name` (TEXT, NOT NULL)
- `date` (DATE, NOT NULL)
- `request_count` (INT, NOT NULL, Default `0`)
- `blocked_until` (TIMESTAMPTZ, nullable)
- **Primary Key**: `(model_name, date)`

### `ai_run_admissions`
Defined by migration `20261223000000_ai_run_admission.sql`. Records each admitted shared AI run by `(user_id, request_id)` with an admission timestamp. The profile foreign key cascades on deletion. RLS is enabled without policies. Application roles access admission only through the server-only RPC.

### `user_api_keys`
Stores encrypted API keys for users utilizing the BYOK (Bring Your Own Key) feature.
- `id` (UUID, Primary Key, Default `gen_random_uuid()`)
- `user_id` (UUID, NOT NULL, References `auth.users(id)` ON DELETE CASCADE)
- `provider` (TEXT, NOT NULL)
- `encrypted_key` (TEXT, NOT NULL)
- `iv` (TEXT, NOT NULL)
- `auth_tag` (TEXT, NOT NULL)
- `created_at` (TIMESTAMPTZ, NOT NULL, Default `NOW()`)
- **Constraints**: UNIQUE `(user_id, provider)`

### `system_events`
Stores ephemeral log records for system alerts. Features an automated 48-hour cleanup in the corresponding RPC.
- `id` (UUID, Primary Key, Default `gen_random_uuid()`)
- `event_type` (TEXT, NOT NULL)
- `created_at` (TIMESTAMPTZ, NOT NULL, Default `NOW()`)

### `system_alerts_state`
State tracker for atomic locking and deduplication suppression of operator alerts. 
- `alert_type` (TEXT, Primary Key)
- `last_alert_sent_at` (TIMESTAMPTZ, nullable)

### `action_tokens`
Tokens for re-engagement email actions (e.g., snooze, found_job).
- `token` (UUID, `PRIMARY KEY DEFAULT gen_random_uuid()`, verified via `20260920212200_reengagement_feature.sql:9`)
- `user_id` (UUID, `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`, verified via `20260920212200_reengagement_feature.sql:10`)
- `action_type` (TEXT, `NOT NULL`, verified via `20260920212200_reengagement_feature.sql:11`)
- `expires_at` (TIMESTAMPTZ, `NOT NULL`, verified via `20260920212200_reengagement_feature.sql:12`)
- `consumed_at` (TIMESTAMPTZ, verified via `20260920212200_reengagement_feature.sql:13`)
- **Privileges (Live DB)**: Client roles revoked by migration `20261204000000` (applied by owner 2026-12-04); ACL verified: `postgres` and `service_role` only (the extra `MAINTAIN` entry appears in the ACL listing); `has_table_privilege` false for `anon` and `authenticated`; RLS enabled, no policies.

### `application_archives`
Stores user-named JSON snapshots of archived job applications (`20261220000000_application_archives.sql` and `20261220000100_archive_lossless_restore.sql`, owner-applied).
- `id` (UUID, Primary Key, Default `gen_random_uuid()`)
- `user_id` (UUID, NOT NULL, References `auth.users(id)` ON DELETE CASCADE)
- `name` (TEXT, NOT NULL, CHECK `char_length(name) between 1 and 60`)
- `items` (JSONB, NOT NULL, CHECK `jsonb_typeof(items) = 'array'`)
- `item_count` (INT, NOT NULL, CHECK `item_count between 1 and 1000`)
- `size_bytes` (INT, NOT NULL, Default `0`, added in `20261220000100`)
- `schema_version` (SMALLINT, NOT NULL, Default `1`)
- `created_at` (TIMESTAMPTZ, NOT NULL, Default `NOW()`)
- **Constraints & Indexes**: `application_archives_size_check` (`size_bytes between 0 and 8388608 and octet_length(items::text) <= 8388608`, replacing the initial 2 MB check from `20261220000000`); index `idx_application_archives_user_created` on `(user_id, created_at desc)`.
- **Privileges (Live DB, owner-reported)**: `anon` none; `authenticated` `SELECT`, `DELETE` only (`INSERT`/`UPDATE` excluded; creation/import go through `SECURITY DEFINER` RPCs); RLS enabled (not forced) with `SELECT` and `DELETE` policies scoped to `user_id = (select auth.uid())`.

### `v_reengagement_candidates` (View)
Identifies users eligible for a re-engagement email based on inactivity.
- Columns: `user_id`, `full_name`, `email`, `reminder_timezone`, `reengagement_last_sent_date`, `reengagement_status`, `reengagement_snoozed_until`, `last_application_at`.
- **Note**: This view joins `auth.users`. It does NOT use `security_invoker = true`.
- **Privileges (Live DB)**: `SELECT` revoked from `anon` and `authenticated`. Accessible only by `service_role` (and superusers).

---

## Enums
- **`application_status`**: `'draft', 'applied', 'screening', 'interview', 'offer', 'rejected', 'withdrawn', 'ghosted'`
- **`application_priority`**: `'low', 'medium', 'high'`
- **`reengagement_status`**: `'active', 'paused_found_job', 'snoozed'`

---

## Row Level Security (RLS) Policies

All application tables have RLS enabled to isolate tenant data.

- **`applications`**:
  - Full CRUD access ("Users can manage their own applications") where `user_id = auth.uid()`
- **`profiles`**:
  - SELECT: `id = auth.uid()`
  - INSERT/UPDATE: `id = auth.uid()`
- **`resumes`**:
  - Full CRUD access where `user_id = auth.uid()`
- **`user_api_keys`**:
  - Full CRUD access where `user_id = auth.uid()`
- **`application_archives`**:
  - `SELECT` and `DELETE` access for `authenticated` where `user_id = (select auth.uid())` (no `INSERT` or `UPDATE` policy)
- **`storage.objects` (Bucket: 'resumes')**:
  - View/Upload/Update/Delete files where the first segment of the storage folder path exactly matches `auth.uid()`.
- **`ai_model_usage`**:
  - SELECT access granted to all authenticated users (so the frontend can render which models are available). Inserts/Updates are isolated server-side via Security Definer RPC functions.
- **`users`, `system_events`, `system_alerts_state`, `action_tokens`**:
  - RLS enabled (not forced) with NO policy (not deny-all policies). `users`, `system_events`, `system_alerts_state`, and `action_tokens` have no client grants (`anon` or `authenticated`).

---

## Client privileges after the AI admission migration

Migration `20261223000000_ai_run_admission.sql` retains authenticated profile reads and replaces table-wide insert and update privileges with column grants. Authenticated onboarding can insert `id` and `full_name`. Authenticated updates cover the name, reminder timezone and send time, daily goal and summary toggle, and model and provider preferences. The quota balance is excluded from both write grants.

**Hosted verification, owner-confirmed on 2026-12-23.** The owner applied the migration manually and reported zero invalid balances, a validated `0–5` range constraint, the expected profile column grants, and enabled RLS. Application roles have no direct access to `ai_run_admissions`. Only `service_role` among application roles can execute `admit_free_ai_run` and `decrement_free_ai_uses`. The admission RPC is owned by `postgres`, has an empty pinned `search_path`, and the ACL check returned zero unexpected rows. The synthetic PostgreSQL suite separately verified onboarding, quota write denials, cross-user RLS, last-credit concurrency, retry handling, and legacy debit compatibility.

## Historical client privileges (Live DB)
`interview_stages` dropped by `20261206000000_drop_interview_stages.sql` (owner-applied 2026-12-06, verified: `to_regclass` `null`, 9 base tables in `public`, remaining 9 tables' privilege matrix identical to 2026-12-05; `v_reengagement_candidates` was not part of the 2026-12-06 matrix query).
Owner-verified via live queries on 2026-12-05 after manual application of `20261205000000_revoke_client_table_grants.sql` and `20261205000001_revoke_default_privileges_postgres.sql`:
- **`anon`**: No privileges on any public table or view.
- **`authenticated`**:
  - `applications`, `resumes`, `user_api_keys`: `SELECT`, `INSERT`, `UPDATE`, `DELETE`
  - `application_archives`: `SELECT`, `DELETE` (verified live by owner after `20261220000000` and `20261220000100`; live privilege query returned 11 rows all as expected; rolled-back behavior test `FAILS: 0 of 62`, `has_followup_fixes: true`)
  - `profiles`: `SELECT`, `INSERT`, `UPDATE`
  - `ai_model_usage`: `SELECT` only (Session 38 read-only call inventory: `ai_model_usage` is read by service-role code only; the `authenticated` `SELECT` grant is unused by the app and kept to match the existing policy)
  - `users`, `system_events`, `system_alerts_state`, `action_tokens`, `v_reengagement_candidates`: none
- **`service_role`**: Unchanged.
- **RLS & Policies**: RLS is enabled (not forced) on all 9 public tables. Policies exist only on `ai_model_usage`, `applications`, `profiles`, `resumes`, and `user_api_keys`. `users`, `system_events`, `system_alerts_state`, and `action_tokens` have RLS enabled and no policies.
- **Column ACLs & Public Sequences**: None (owner queries returned no rows).
- **Default ACLs (`public` schema)**: `postgres` default ACLs in `public` no longer grant to `anon` or `authenticated` (`20261205000001`). `supabase_admin` default ACLs in `public` still grant `ALL` on tables/sequences and `EXECUTE` on functions to `anon`/`authenticated`; `ALTER DEFAULT PRIVILEGES` returned `42501 permission denied` and is accepted (only Supabase-internal tooling creates objects as `supabase_admin`).

---

## Postgres Functions & Triggers

- **`set_updated_at()` & `set_applications_updated_at` (Trigger)**
  Automatically sets `updated_at = NOW()` on the `applications` table before any `UPDATE` operation.
  - **Privileges (Live DB)**: `EXECUTE` revoked from `PUBLIC`, `anon`, `authenticated` (migration `20261202000002_revoke_execute_trigger_functions.sql`); live ACL verified 2026-12-02: `postgres`, `service_role`.
  - **Properties**: LANGUAGE plpgsql, `search_path = ''` (pinned by migration `20261202000001_pin_search_path_remaining_functions.sql`; live `proconfig = search_path=""` verified 2026-12-02; owner unchanged (ACL changed later by migration 20261202000002)).
- **`increment_model_usage(p_model_name)` (RPC)**
  Runs with elevated privileges (SECURITY DEFINER) to upsert and increment the `request_count` for a specific AI model for the current date, avoiding race conditions.
  - **Privileges (Live DB)**: `EXECUTE` revoked from `PUBLIC`, `anon`, `authenticated`. Granted to `service_role`.
  - **Properties**: SECURITY DEFINER, LANGUAGE plpgsql, `search_path = ''` (pinned by migration `20261202000001_pin_search_path_remaining_functions.sql`; live `proconfig = search_path=""` verified 2026-12-02; owner, SECURITY DEFINER flag, and ACL unchanged).
- **`block_model(p_model_name, p_blocked_until)` (RPC)**
  Runs with elevated privileges (SECURITY DEFINER) to upsert and update the `blocked_until` timestamp when a model hits a 429 Quota Exceeded error or is deprecated. Now returns a `boolean` indicating if the block was successfully/newly applied.
  - **Privileges (Live DB)**: `EXECUTE` revoked from `PUBLIC`, `anon`, `authenticated`. Granted to `service_role`.
  - **Properties**: SECURITY DEFINER, LANGUAGE plpgsql, `search_path = ''` (pinned by migration `20261202000001_pin_search_path_remaining_functions.sql`; live `proconfig = search_path=""` verified 2026-12-02; owner, SECURITY DEFINER flag, and ACL unchanged).
- **`admit_free_ai_run(p_user_id, p_request_id, p_provider_available)` (RPC)**
  A server-only `SECURITY DEFINER` function with an empty `search_path`. It locks the profile, checks prior admission and balance, then debits and records a new shared run in one transaction when the server preflight succeeds. The caller supplies the authenticated user ID. `service_role` has execute access. The migration validates balances without updating them.
- **`decrement_free_ai_uses(p_user_id)` (legacy RPC, retained for rollout)**
  Runs with elevated privileges (SECURITY DEFINER) to atomically decrement `free_ai_uses_remaining` in the `profiles` table. Raises a `FREE_LIMIT_EXHAUSTED` exception if the user has 0 uses remaining to prevent negative balance race conditions.
  - **Privileges (Live DB)**: `EXECUTE` revoked from `PUBLIC`, `anon`, `authenticated`. Granted to `service_role`.
  - **Properties**: SECURITY DEFINER, LANGUAGE plpgsql, `search_path = ''` (pinned by migration `20261202000001_pin_search_path_remaining_functions.sql`; live `proconfig = search_path=""` verified 2026-12-02; owner, SECURITY DEFINER flag, and ACL unchanged).
- **`protect_free_ai_uses()` & `trg_protect_free_ai_uses` (Trigger)**
  Reverts any updates to `free_ai_uses_remaining` on the `profiles` table unless performed by the `service_role`.
  - **Privileges (Live DB)**: `EXECUTE` revoked from `PUBLIC`, `anon`, `authenticated` (migration `20261202000002_revoke_execute_trigger_functions.sql`); live ACL verified 2026-12-02: `postgres`, `service_role`.
  - **Properties**: LANGUAGE plpgsql, `search_path = ''` (pinned by migration `20261202000001_pin_search_path_remaining_functions.sql`; live `proconfig = search_path=""` verified 2026-12-02; owner unchanged (ACL changed later by migration 20261202000002)).
- **`record_exhaustion_event()` (RPC)**
  Runs with elevated privileges (SECURITY DEFINER) to record an exhaustion event, purge events older than 48 hours, and utilize a `FOR UPDATE` lock on `system_alerts_state` to prevent concurrent alerts. Returns a `boolean` if the alert should fire (>= 3 events in a 1-hour rolling window).
  - **Privileges (Live DB)**: `EXECUTE` revoked from `PUBLIC`, `anon`, `authenticated`. Granted to `service_role`.
  - **Properties**: SECURITY DEFINER, LANGUAGE plpgsql, `search_path = ''` (pinned by migration `20261202000001_pin_search_path_remaining_functions.sql`; live `proconfig = search_path=""` verified 2026-12-02; owner, SECURITY DEFINER flag, and ACL unchanged).
- **`redeem_reengagement_token(p_token, p_action)` (RPC)**
  Runs with elevated privileges (SECURITY DEFINER) to consume a single-use action token and update the user's `reengagement_status`.
  - **Privileges (Live DB)**: `EXECUTE` is available to `anon` and `authenticated` (verified live) so the unauthenticated `/api/reengagement` route can call it.
  - **Properties**: SECURITY DEFINER, LANGUAGE plpgsql, `search_path = ''` (pinned by migration `20261202000001_pin_search_path_remaining_functions.sql`; live `proconfig = search_path=""` verified 2026-12-02; owner, SECURITY DEFINER flag, and ACL unchanged).
- **`handle_new_user()` (Trigger)**
  Defined by migration `20261202000000_pin_handle_new_user_search_path.sql`; trigger `on_auth_user_created` (`AFTER INSERT ON auth.users`, `FOR EACH ROW`, enabled) verified live 2026-12-02; `search_path` pinned to empty string (live `proconfig = search_path=""`); ACL changed by migration `20261202000002_revoke_execute_trigger_functions.sql` (see Privileges); live post-apply check: synthetic insert into `auth.users` produced 1 `public.users` row, rolled back, leftover 0.
  `INSERT INTO public.users (id, email) VALUES (new.id, new.email); RETURN new;`
  - **Privileges (Live DB)**: `EXECUTE` revoked from `PUBLIC`, `anon`, `authenticated`, explicit grant to `supabase_auth_admin` (same migration); live ACL verified 2026-12-02: `postgres`, `service_role`, `supabase_auth_admin`.
  - **Properties**: SECURITY DEFINER, LANGUAGE plpgsql, `search_path = ''` (pinned).
- **`create_application_archive(p_name text, p_ids uuid[] default null, p_remove boolean default false)` (RPC)**
  Defined by `20261220000000_application_archives.sql` (2-arg) and replaced by `20261220000100_archive_lossless_restore.sql` (3-arg, owner-applied). Normalizes archive name, locks per user via `pg_advisory_xact_lock`, enforces 50-archive / 1000-item / 8 MB per-archive / 25 MB total limits, snapshots `ARCHIVE_FIELDS` (including `raw_jd`), and optionally deletes matched `applications` rows atomically via `WITH d AS (DELETE ... RETURNING *)` when `p_remove` is `true`. Returns `{id, name, item_count, created_at, removed}`.
  - **Privileges (Live DB, owner-reported)**: `EXECUTE` revoked from `PUBLIC`, `anon`, `authenticated`; granted to `authenticated` only.
  - **Properties**: SECURITY DEFINER, LANGUAGE plpgsql, `search_path = ''`.
- **`import_application_archive(p_name text, p_items jsonb, p_created_at timestamptz default null)` (RPC)**
  Defined by `20261220000000_application_archives.sql` and updated by `20261220000100_archive_lossless_restore.sql` (owner-applied). Validates `p_items` (1..1000 objects with non-empty `company_name` and `role`), filters keys to `ARCHIVE_FIELDS` (including `raw_jd`), clamps `created_at` to `now()`, and enforces 50-archive / 8 MB / 25 MB limits. Returns `{id, name, item_count, created_at}`.
  - **Privileges (Live DB, owner-reported)**: `EXECUTE` revoked from `PUBLIC`, `anon`, `authenticated`; granted to `authenticated` only.
  - **Properties**: SECURITY DEFINER, LANGUAGE plpgsql, `search_path = ''`.
- **`restore_application_archive(p_id uuid)` (RPC)**
  Defined by `20261220000100_archive_lossless_restore.sql` (owner-applied). Appends items from the owned archive as new `applications` rows (new UUIDs, `user_id = auth.uid()`, `reminder_enabled = false`, `next_action_reminder_sent = false`, `created_at` preserved and clamped to `now()`), skipping duplicates by `lower(company_name)`, `lower(role)`, and `date_applied IS NOT DISTINCT FROM` and coercing/guarding invalid values per row. Returns `{inserted, skipped}`.
  - **Privileges (Live DB, owner-reported)**: `EXECUTE` revoked from `PUBLIC`, `anon`, `authenticated`; granted to `authenticated` only.
  - **Properties**: SECURITY DEFINER, LANGUAGE plpgsql, `search_path = ''`.
