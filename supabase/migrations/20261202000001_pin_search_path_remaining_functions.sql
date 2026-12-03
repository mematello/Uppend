-- Issue #2: pin search_path = '' on 7 public functions. Bodies unchanged except schema-qualified table names. Owners and ACLs unchanged.

CREATE OR REPLACE FUNCTION public.block_model(p_model_name text, p_blocked_until timestamp with time zone)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
  v_old_blocked_until TIMESTAMPTZ;
BEGIN
  -- Check existing blocked_until
  SELECT blocked_until INTO v_old_blocked_until 
  FROM public.ai_model_usage 
  WHERE model_name = p_model_name AND date = CURRENT_DATE;
  
  -- If it's already blocked beyond or equal to requested time, return false
  IF v_old_blocked_until IS NOT NULL AND v_old_blocked_until >= p_blocked_until THEN
    RETURN false;
  END IF;

  -- Otherwise, apply the block and return true
  INSERT INTO public.ai_model_usage (model_name, date, request_count, blocked_until)
  VALUES (p_model_name, CURRENT_DATE, 0, p_blocked_until)
  ON CONFLICT (model_name, date)
  DO UPDATE SET blocked_until = p_blocked_until;
  
  RETURN true;
END;
$function$;

CREATE OR REPLACE FUNCTION public.increment_model_usage(p_model_name text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
BEGIN
  INSERT INTO public.ai_model_usage (model_name, date, request_count)
  VALUES (p_model_name, CURRENT_DATE, 1)
  ON CONFLICT (model_name, date)
  DO UPDATE SET request_count = ai_model_usage.request_count + 1;
END;
$function$;

CREATE OR REPLACE FUNCTION public.decrement_free_ai_uses(p_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
  v_updated_count int;
BEGIN
  -- Atomically decrement ONLY if greater than 0
  UPDATE public.profiles
  SET free_ai_uses_remaining = free_ai_uses_remaining - 1
  WHERE id = p_user_id AND free_ai_uses_remaining > 0;
  
  -- Check if any row was actually updated
  GET DIAGNOSTICS v_updated_count = ROW_COUNT;
  
  -- If no row was updated, it means the user had 0 uses remaining
  IF v_updated_count = 0 THEN
    RAISE EXCEPTION 'FREE_LIMIT_EXHAUSTED';
  END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.record_exhaustion_event()
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
  v_last_alert TIMESTAMPTZ;
  v_count INT;
BEGIN
  -- 1. Log event
  INSERT INTO public.system_events (event_type) VALUES ('EXHAUSTION');
  
  -- 2. Cleanup old events
  DELETE FROM public.system_events WHERE created_at < NOW() - INTERVAL '48 hours';
  
  -- 3. Atomic lock on alert state
  SELECT last_alert_sent_at INTO v_last_alert 
  FROM public.system_alerts_state 
  WHERE alert_type = 'EXHAUSTION' 
  FOR UPDATE;
  
  -- 4. Suppression check (within 1 hour)
  IF v_last_alert IS NOT NULL AND v_last_alert >= NOW() - INTERVAL '1 hour' THEN
    RETURN false;
  END IF;
  
  -- 5. Count events in the sliding window
  SELECT count(*) INTO v_count 
  FROM public.system_events 
  WHERE event_type = 'EXHAUSTION' AND created_at >= NOW() - INTERVAL '1 hour';
  
  -- 6. Check threshold
  IF v_count >= 3 THEN
    UPDATE public.system_alerts_state SET last_alert_sent_at = NOW() WHERE alert_type = 'EXHAUSTION';
    RETURN true;
  END IF;
  
  RETURN false;
END;
$function$;

-- Trigger functions: no table references in the bodies, pin only.
ALTER FUNCTION public.set_updated_at() SET search_path = '';
ALTER FUNCTION public.protect_free_ai_uses() SET search_path = '';

-- Last: anon/authenticated-executable (issue #4 validation review is separate).
CREATE OR REPLACE FUNCTION public.redeem_reengagement_token(p_token uuid, p_action text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
    v_user_id UUID;
    v_action_type TEXT;
    v_expires_at TIMESTAMPTZ;
    v_consumed_at TIMESTAMPTZ;
BEGIN
    -- Look up the token
    SELECT user_id, action_type, expires_at, consumed_at 
    INTO v_user_id, v_action_type, v_expires_at, v_consumed_at
    FROM public.action_tokens
    WHERE token = p_token
    FOR UPDATE; -- Lock the row to prevent race conditions on redemption

    IF NOT FOUND THEN
        RETURN 'expired'; -- Or invalid, but we treat it simply as expired/invalid in the UI
    END IF;

    IF v_consumed_at IS NOT NULL THEN
        RETURN 'already_used';
    END IF;

    IF v_expires_at < NOW() THEN
        RETURN 'expired';
    END IF;

    -- Token matches the expected action string? 
    -- (Safety check: p_action must match the token's original action_type)
    IF p_action != v_action_type THEN
        RETURN 'expired'; -- Treat tampering as invalid
    END IF;

    -- Mark consumed
    UPDATE public.action_tokens
    SET consumed_at = NOW()
    WHERE token = p_token;

    -- Apply the appropriate profile update
    IF p_action = 'found_job' THEN
        UPDATE public.profiles
        SET reengagement_status = 'paused_found_job'
        WHERE id = v_user_id;
    ELSIF p_action = 'snooze' THEN
        UPDATE public.profiles
        SET reengagement_status = 'snoozed',
            reengagement_snoozed_until = NOW() + INTERVAL '30 days'
        WHERE id = v_user_id;
    ELSIF p_action = 'still_looking' THEN
        -- No state change to profiles, just mark token consumed
        NULL;
    ELSE
        -- Unknown action type in the token, should not happen, but return expired to fail safe
        RETURN 'expired';
    END IF;

    RETURN 'success';
END;
$function$;

-- Rollback (manual, bodies stay qualified and still work):
-- ALTER FUNCTION public.block_model(text, timestamptz) RESET search_path;
-- ALTER FUNCTION public.increment_model_usage(text) RESET search_path;
-- ALTER FUNCTION public.decrement_free_ai_uses(uuid) RESET search_path;
-- ALTER FUNCTION public.record_exhaustion_event() RESET search_path;
-- ALTER FUNCTION public.set_updated_at() RESET search_path;
-- ALTER FUNCTION public.protect_free_ai_uses() RESET search_path;
-- ALTER FUNCTION public.redeem_reengagement_token(uuid, text) RESET search_path;
