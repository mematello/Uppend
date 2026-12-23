BEGIN;

-- Validate existing balances in place. Any out-of-range balance aborts this
-- migration for owner review. The migration does not rewrite balances.
ALTER TABLE public.profiles ADD CONSTRAINT profiles_free_ai_uses_range
  CHECK (free_ai_uses_remaining BETWEEN 0 AND 5);

REVOKE INSERT, UPDATE ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
GRANT INSERT (id, full_name) ON TABLE public.profiles TO authenticated;
GRANT UPDATE (full_name, reminder_timezone, reminder_send_time, daily_goal,
  daily_summary_enabled, preferred_model, preferred_provider)
  ON TABLE public.profiles TO authenticated;

CREATE TABLE public.ai_run_admissions (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  request_id uuid NOT NULL,
  admitted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, request_id)
);
ALTER TABLE public.ai_run_admissions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ai_run_admissions FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.admit_free_ai_run(p_user_id uuid, p_request_id uuid, p_provider_available boolean)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_remaining integer;
  v_debited_balance integer;
BEGIN
  -- Serialize admissions for this user. Every outcome observes the balance
  -- after any earlier admission for this profile has committed.
  SELECT free_ai_uses_remaining INTO v_remaining
  FROM public.profiles WHERE id = p_user_id FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('outcome', 'missing_profile');
  END IF;

  IF EXISTS (SELECT 1 FROM public.ai_run_admissions
             WHERE user_id = p_user_id AND request_id = p_request_id) THEN
    RETURN jsonb_build_object('outcome', 'duplicate', 'remaining', v_remaining);
  END IF;

  IF v_remaining = 0 THEN
    RETURN jsonb_build_object('outcome', 'exhausted', 'remaining', v_remaining);
  END IF;

  IF p_provider_available IS DISTINCT FROM true THEN
    RETURN jsonb_build_object('outcome', 'unavailable', 'remaining', v_remaining);
  END IF;

  UPDATE public.profiles
  SET free_ai_uses_remaining = free_ai_uses_remaining - 1
  WHERE id = p_user_id
  RETURNING free_ai_uses_remaining INTO v_debited_balance;

  IF v_debited_balance IS DISTINCT FROM v_remaining - 1 THEN
    RAISE EXCEPTION 'AI run debit did not update the profile balance';
  END IF;

  INSERT INTO public.ai_run_admissions (user_id, request_id) VALUES (p_user_id, p_request_id);
  RETURN jsonb_build_object('outcome', 'admitted', 'remaining', v_debited_balance);
END;
$function$;

REVOKE ALL ON FUNCTION public.admit_free_ai_run(uuid, uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admit_free_ai_run(uuid, uuid, boolean) TO service_role;

COMMIT;
