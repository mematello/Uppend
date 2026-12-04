-- Revoke client-role privileges on public.action_tokens (issue #4).
-- The table is deny-all via RLS; service_role and postgres keep access, and
-- redeem_reengagement_token is SECURITY DEFINER so redemption is unaffected.
REVOKE ALL ON TABLE public.action_tokens FROM PUBLIC, anon, authenticated;

-- Rollback (manual):
-- GRANT ALL ON TABLE public.action_tokens TO anon, authenticated;