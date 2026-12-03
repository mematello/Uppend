-- Revoke EXECUTE on trigger functions from PUBLIC, anon, authenticated. Owners and bodies unchanged.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO supabase_auth_admin;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.protect_free_ai_uses() FROM PUBLIC, anon, authenticated;

-- Rollback (manual):
-- GRANT EXECUTE ON FUNCTION public.handle_new_user() TO PUBLIC, anon, authenticated;
-- GRANT EXECUTE ON FUNCTION public.set_updated_at() TO PUBLIC, anon, authenticated;
-- GRANT EXECUTE ON FUNCTION public.protect_free_ai_uses() TO PUBLIC, anon, authenticated;
