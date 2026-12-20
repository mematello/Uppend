-- Migration: Application archiving and snapshotting (Issue #43)
-- Note: Do NOT execute directly from agent tooling; the owner applies this manually in the Supabase SQL editor.
-- Excluded fields: user_id, raw_jd, extraction_confidence, reminder_enabled, next_action_reminder_sent.
-- Both snapshot key lists (create_application_archive and import_application_archive) must equal ARCHIVE_FIELDS in lib/types.ts.

begin;

create table public.application_archives (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  item_count int not null check (item_count between 1 and 1000),
  schema_version smallint not null default 1,
  created_at timestamptz not null default now(),
  check (octet_length(items::text) <= 2097152)
);

create index idx_application_archives_user_created
  on public.application_archives (user_id, created_at desc);

alter table public.application_archives enable row level security;

create policy "Users can view their own application archives"
  on public.application_archives
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can delete their own application archives"
  on public.application_archives
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

revoke all on table public.application_archives from public, anon, authenticated;
grant select, delete on table public.application_archives to authenticated;

create or replace function public.create_application_archive(
  p_name text,
  p_ids uuid[] default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_name text;
  v_archive_count int;
  v_items jsonb;
  v_item_count int;
  v_id uuid;
  v_created_at timestamptz;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  v_name := trim(
    regexp_replace(
      regexp_replace(
        regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'),
        '[[:cntrl:]]',
        '',
        'g'
      ),
      '[\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]',
      '',
      'g'
    )
  );

  if char_length(v_name) = 0 or char_length(v_name) > 60 then
    raise exception 'invalid_name';
  end if;

  if p_ids is not null and cardinality(p_ids) > 1000 then
    raise exception 'item_limit';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 0));

  select count(*)
  into v_archive_count
  from public.application_archives
  where user_id = v_uid;

  if v_archive_count >= 20 then
    raise exception 'archive_limit';
  end if;

  select
    jsonb_agg(
      jsonb_build_object(
        'id', a.id,
        'company_name', a.company_name,
        'role', a.role,
        'tech_stack', a.tech_stack,
        'salary_range', a.salary_range,
        'currency', a.currency,
        'location', a.location,
        'source', a.source,
        'recruiter_name', a.recruiter_name,
        'contact_info', a.contact_info,
        'notes', a.notes,
        'date_applied', a.date_applied,
        'status', a.status,
        'job_link', a.job_link,
        'priority', a.priority,
        'resume_version', a.resume_version,
        'cover_letter_sent', a.cover_letter_sent,
        'role_fit', a.role_fit,
        'culture_fit', a.culture_fit,
        'rejection_reason', a.rejection_reason,
        'next_action', a.next_action,
        'next_action_date', a.next_action_date,
        'interview_stage', a.interview_stage,
        'interview_notes', a.interview_notes,
        'created_at', a.created_at,
        'updated_at', a.updated_at
      )
      order by a.created_at
    ),
    count(*)
  into v_items, v_item_count
  from public.applications a
  where a.user_id = v_uid
    and (p_ids is null or a.id = any(p_ids));

  if v_item_count = 0 or v_items is null then
    raise exception 'empty_archive';
  end if;

  if v_item_count > 1000 then
    raise exception 'item_limit';
  end if;

  if octet_length(v_items::text) > 2097152 then
    raise exception 'archive_too_large';
  end if;

  insert into public.application_archives (user_id, name, items, item_count)
  values (v_uid, v_name, v_items, v_item_count)
  returning id, created_at
  into v_id, v_created_at;

  return jsonb_build_object(
    'id', v_id,
    'name', v_name,
    'item_count', v_item_count,
    'created_at', v_created_at
  );
end;
$$;

revoke execute on function public.create_application_archive(text, uuid[]) from public, anon, authenticated;
grant execute on function public.create_application_archive(text, uuid[]) to authenticated;

create or replace function public.import_application_archive(
  p_name text,
  p_items jsonb,
  p_created_at timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_name text;
  v_archive_count int;
  v_item_count int;
  v_items jsonb;
  v_created_at timestamptz;
  v_id uuid;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  v_name := trim(
    regexp_replace(
      regexp_replace(
        regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'),
        '[[:cntrl:]]',
        '',
        'g'
      ),
      '[\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]',
      '',
      'g'
    )
  );

  if char_length(v_name) = 0 or char_length(v_name) > 60 then
    raise exception 'invalid_name';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'invalid_items';
  end if;

  v_item_count := jsonb_array_length(p_items);
  if v_item_count < 1 or v_item_count > 1000 then
    raise exception 'invalid_items';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_items) as elem
    where jsonb_typeof(elem) <> 'object'
       or jsonb_typeof(elem->'company_name') <> 'string'
       or jsonb_typeof(elem->'role') <> 'string'
       or char_length(trim(elem->>'company_name')) = 0
       or char_length(trim(elem->>'role')) = 0
  ) then
    raise exception 'invalid_items';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 0));

  select count(*)
  into v_archive_count
  from public.application_archives
  where user_id = v_uid;

  if v_archive_count >= 20 then
    raise exception 'archive_limit';
  end if;

  select jsonb_agg(
    coalesce(
      (
        select jsonb_object_agg(kv.key, kv.value)
        from jsonb_each(elem.val) as kv(key, value)
        where kv.key = any(array[
          'id', 'company_name', 'role', 'tech_stack', 'salary_range',
          'currency', 'location', 'source', 'recruiter_name', 'contact_info',
          'notes', 'date_applied', 'status', 'job_link', 'priority',
          'resume_version', 'cover_letter_sent', 'role_fit', 'culture_fit',
          'rejection_reason', 'next_action', 'next_action_date',
          'interview_stage', 'interview_notes', 'created_at', 'updated_at'
        ])
      ),
      '{}'::jsonb
    )
    order by elem.ord
  )
  into v_items
  from jsonb_array_elements(p_items) with ordinality as elem(val, ord);

  if octet_length(v_items::text) > 2097152 then
    raise exception 'archive_too_large';
  end if;

  v_created_at := least(coalesce(p_created_at, now()), now());

  insert into public.application_archives (user_id, name, items, item_count, created_at)
  values (v_uid, v_name, v_items, v_item_count, v_created_at)
  returning id, created_at
  into v_id, v_created_at;

  return jsonb_build_object(
    'id', v_id,
    'name', v_name,
    'item_count', v_item_count,
    'created_at', v_created_at
  );
end;
$$;

revoke execute on function public.import_application_archive(text, jsonb, timestamptz) from public, anon, authenticated;
grant execute on function public.import_application_archive(text, jsonb, timestamptz) to authenticated;

commit;

-- Rollback (manual):
-- drop function if exists public.import_application_archive(text, jsonb, timestamptz);
-- drop function if exists public.create_application_archive(text, uuid[]);
-- drop table if exists public.application_archives;
