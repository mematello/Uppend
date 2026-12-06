do $guard$
begin
  if exists (select 1 from public.interview_stages) then
    raise exception 'interview_stages is not empty; refusing to drop';
  end if;
end
$guard$;

drop table public.interview_stages;