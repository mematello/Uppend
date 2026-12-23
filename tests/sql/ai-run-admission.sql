\set ON_ERROR_STOP on

-- Run against a fresh, isolated synthetic database only.
DO $$
BEGIN
  IF current_database() <> 'uppend_quota68_synthetic' THEN
    RAISE EXCEPTION 'This suite requires the isolated uppend_quota68_synthetic database';
  END IF;
END $$;

CREATE EXTENSION dblink;
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE
  AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
GRANT USAGE ON SCHEMA auth TO authenticated;
GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated;

\ir ../../supabase/migrations/0004_profiles.sql
\ir ../../supabase/migrations/0012_add_free_ai_uses.sql
\ir ../../supabase/migrations/0013_atomic_decrement.sql

-- Minimal pre-migration profile columns and grants used by the app.
ALTER TABLE profiles ADD COLUMN reminder_timezone text, ADD COLUMN reminder_send_time time,
  ADD COLUMN daily_goal integer, ADD COLUMN daily_summary_enabled boolean,
  ADD COLUMN preferred_model text, ADD COLUMN preferred_provider text;
GRANT SELECT, INSERT, UPDATE ON profiles TO authenticated;
GRANT ALL ON profiles TO service_role;
REVOKE EXECUTE ON FUNCTION decrement_free_ai_uses(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION decrement_free_ai_uses(uuid) TO service_role;

INSERT INTO auth.users VALUES
  ('00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000002'),
  ('00000000-0000-4000-8000-000000000003');
INSERT INTO profiles (id, full_name, free_ai_uses_remaining)
VALUES ('00000000-0000-4000-8000-000000000002', 'Existing synthetic profile', 2);

\ir ../../supabase/migrations/20261223000000_ai_run_admission.sql

DO $$
BEGIN
  ASSERT (SELECT free_ai_uses_remaining = 2 FROM profiles WHERE id = '00000000-0000-4000-8000-000000000002');
  ASSERT NOT has_table_privilege('authenticated', 'public.profiles', 'INSERT,UPDATE');
  ASSERT has_column_privilege('authenticated', 'public.profiles', 'full_name', 'INSERT');
  ASSERT has_column_privilege('authenticated', 'public.profiles', 'preferred_model', 'UPDATE');
  ASSERT NOT has_column_privilege('authenticated', 'public.profiles', 'free_ai_uses_remaining', 'INSERT,UPDATE');
  ASSERT NOT has_table_privilege('anon', 'public.profiles', 'SELECT,INSERT,UPDATE');
  ASSERT NOT has_table_privilege('authenticated', 'public.ai_run_admissions', 'SELECT,INSERT,UPDATE,DELETE');
  ASSERT NOT has_table_privilege('service_role', 'public.ai_run_admissions', 'SELECT,INSERT,UPDATE,DELETE');
  ASSERT has_function_privilege('service_role', 'public.admit_free_ai_run(uuid,uuid,boolean)', 'EXECUTE');
  ASSERT NOT has_function_privilege('authenticated', 'public.admit_free_ai_run(uuid,uuid,boolean)', 'EXECUTE');
  ASSERT NOT has_function_privilege('anon', 'public.admit_free_ai_run(uuid,uuid,boolean)', 'EXECUTE');
  ASSERT NOT EXISTS (
    SELECT FROM pg_proc p CROSS JOIN LATERAL aclexplode(p.proacl) a
    WHERE p.oid = 'public.admit_free_ai_run(uuid,uuid,boolean)'::regprocedure AND a.grantee = 0
  );
END $$;

SET ROLE authenticated;
SET request.jwt.claim.sub = '00000000-0000-4000-8000-000000000003';
DO $$
BEGIN
  BEGIN
    INSERT INTO profiles (id, full_name, free_ai_uses_remaining)
    VALUES ('00000000-0000-4000-8000-000000000003', 'Synthetic profile', 5);
    RAISE EXCEPTION 'A client should not be able to supply the initial quota';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

SET request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
INSERT INTO profiles (id, full_name)
VALUES ('00000000-0000-4000-8000-000000000001', 'Synthetic onboarding');
DO $$
BEGIN
  ASSERT (SELECT free_ai_uses_remaining = 5 FROM profiles);
  ASSERT NOT EXISTS (SELECT FROM profiles WHERE id = '00000000-0000-4000-8000-000000000002');
  UPDATE profiles SET full_name = 'Cross-user change' WHERE id = '00000000-0000-4000-8000-000000000002';
  ASSERT NOT FOUND;
  BEGIN
    INSERT INTO profiles (id, full_name)
    VALUES ('00000000-0000-4000-8000-000000000003', 'Cross-user profile');
    RAISE EXCEPTION 'A client should not be able to insert another profile';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM public.admit_free_ai_run('00000000-0000-4000-8000-000000000001',
      '10000000-0000-4000-8000-000000000001', true);
    RAISE EXCEPTION 'A client should not be able to execute the admission RPC';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  UPDATE profiles SET full_name = 'Updated synthetic profile', reminder_timezone = 'UTC',
    reminder_send_time = '09:00', daily_goal = 2, daily_summary_enabled = true,
    preferred_model = 'synthetic', preferred_provider = 'google';
  ASSERT (SELECT count(*) = 1 FROM profiles WHERE full_name = 'Updated synthetic profile');
  BEGIN
    UPDATE profiles SET free_ai_uses_remaining = 0;
    RAISE EXCEPTION 'Client write to quota should be denied';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;

DO $$
BEGIN
  BEGIN
    PERFORM admit_free_ai_run('00000000-0000-4000-8000-000000000002',
      '10000000-0000-4000-8000-000000000001', true);
    RAISE EXCEPTION 'A suppressed debit must not admit a run';
  EXCEPTION WHEN raise_exception THEN
    ASSERT SQLERRM = 'AI run debit did not update the profile balance';
  END;
  ASSERT NOT EXISTS (SELECT FROM ai_run_admissions);
END $$;

SET ROLE service_role;
SELECT public.decrement_free_ai_uses('00000000-0000-4000-8000-000000000001');
DO $$
DECLARE
  u constant uuid := '00000000-0000-4000-8000-000000000002';
  r constant uuid := '10000000-0000-4000-8000-000000000001';
BEGIN
  ASSERT (SELECT free_ai_uses_remaining = 4 FROM profiles WHERE id = '00000000-0000-4000-8000-000000000001');
  ASSERT admit_free_ai_run(u, r, false) = '{"outcome":"unavailable","remaining":2}'::jsonb;
  BEGIN
    PERFORM admit_free_ai_run(u, NULL, true);
    RAISE EXCEPTION 'A failed admission insert should raise';
  EXCEPTION WHEN not_null_violation THEN NULL;
  END;
  ASSERT admit_free_ai_run(u, r, true) = '{"outcome":"admitted","remaining":1}'::jsonb;
  ASSERT admit_free_ai_run(u, r, false) = '{"outcome":"duplicate","remaining":1}'::jsonb;
  ASSERT admit_free_ai_run('00000000-0000-4000-8000-000000000003', r, true)
    = '{"outcome":"missing_profile"}'::jsonb;
END $$;
RESET ROLE;

-- Hold one paid transaction open while a second connection submits both the
-- same and a distinct ID. Each waiter must see the committed balance.
SELECT dblink_connect('winner', 'dbname=uppend_quota68_synthetic');
SELECT dblink_connect('duplicate', 'dbname=uppend_quota68_synthetic');
SELECT dblink_connect('distinct', 'dbname=uppend_quota68_synthetic');
SELECT dblink_exec('winner', 'SET ROLE service_role');
SELECT dblink_exec('duplicate', 'SET ROLE service_role');
SELECT dblink_exec('distinct', 'SET ROLE service_role');
SELECT dblink_exec('winner', 'BEGIN');

DO $$
DECLARE
  winner_sql constant text := $query$
    SELECT public.admit_free_ai_run('00000000-0000-4000-8000-000000000002',
      '10000000-0000-4000-8000-000000000002', true)
  $query$;
  distinct_sql constant text := $query$
    SELECT public.admit_free_ai_run('00000000-0000-4000-8000-000000000002',
      '10000000-0000-4000-8000-000000000003', true)
  $query$;
BEGIN
  ASSERT (SELECT result FROM dblink('winner', winner_sql) AS t(result jsonb))
    = '{"outcome":"admitted","remaining":0}'::jsonb;
  ASSERT dblink_send_query('duplicate', winner_sql) = 1;
  ASSERT dblink_send_query('distinct', distinct_sql) = 1;
  ASSERT dblink_is_busy('duplicate') = 1;
  ASSERT dblink_is_busy('distinct') = 1;
  PERFORM dblink_exec('winner', 'COMMIT');
  ASSERT (SELECT result FROM dblink_get_result('duplicate') AS t(result jsonb))
    = '{"outcome":"duplicate","remaining":0}'::jsonb;
  ASSERT (SELECT result FROM dblink_get_result('distinct') AS t(result jsonb))
    = '{"outcome":"exhausted","remaining":0}'::jsonb;
END $$;

SELECT dblink_disconnect('winner');
SELECT dblink_disconnect('duplicate');
SELECT dblink_disconnect('distinct');

DELETE FROM auth.users WHERE id = '00000000-0000-4000-8000-000000000002';
DO $$
BEGIN
  ASSERT NOT EXISTS (SELECT FROM ai_run_admissions);
END $$;
SELECT 'PASS: quota insert/update, cross-user RLS, RPC ACLs, rollback, concurrent retries, legacy debit, and deletion cleanup' AS result;
