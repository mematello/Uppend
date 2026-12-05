begin;
revoke all on table public.applications, public.profiles, public.resumes, public.user_api_keys,
  public.ai_model_usage, public.interview_stages, public.users,
  public.system_events, public.system_alerts_state from anon, authenticated;
grant select, insert, update, delete on table public.applications, public.resumes, public.user_api_keys to authenticated;
grant select, insert, update on table public.profiles to authenticated;
grant select on table public.ai_model_usage, public.interview_stages to authenticated;
commit;