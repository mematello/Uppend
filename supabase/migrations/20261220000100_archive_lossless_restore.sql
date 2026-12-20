-- Migration: Lossless archive snapshots (raw_jd), 50-archive / 8 MB / 25 MB limits, atomic remove, and restore (Issue #43 A2)
-- Note: Do NOT execute directly from agent tooling; the owner applies this manually in the Supabase SQL editor.
-- Both snapshot key lists (create_application_archive and import_application_archive) must equal ARCHIVE_FIELDS in lib/types.ts.
-- Exclusions: user_id, extraction_confidence, reminder_enabled, next_action_reminder_sent.
-- Table RLS policies and grants on public.application_archives are unchanged (authenticated keeps select and delete only).

begin;

alter table public.application_archives
  add column size_bytes integer not null default 0;

update public.application_archives
set size_bytes = octet_length(items::text);

do $$
declare
  v_constraint_name text;
begin
  select conname
  into v_constraint_name
  from pg_constraint
  where conrelid = 'public.application_archives'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) ilike '%octet_length%';

  if v_constraint_name is not null then
    execute format('alter table public.application_archives drop constraint %I', v_constraint_name);
  end if;
end;
$$;

alter table public.application_archives
  add constraint application_archives_size_check
  check (size_bytes between 0 and 8388608 and octet_length(items::text) <= 8388608);

drop function public.create_application_archive(text, uuid[]);

create or replace function public.create_application_archive(
  p_name text,
  p_ids uuid[] default null,
  p_remove boolean default false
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
  v_total_bytes bigint;
  v_size_bytes int;
  v_items jsonb;
  v_item_count int;
  v_id uuid;
  v_created_at timestamptz;
  v_remove boolean := coalesce(p_remove, false);
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  v_name := trim(
    regexp_replace(
      regexp_replace(
        coalesce(p_name, ''),
        '[\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]',
        '',
        'g'
      ),
      '[\s[:cntrl:]]+',
      ' ',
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

  select count(*), coalesce(sum(size_bytes), 0)
  into v_archive_count, v_total_bytes
  from public.application_archives
  where user_id = v_uid;

  if v_archive_count >= 50 then
    raise exception 'archive_limit';
  end if;

  if v_remove then
    with d as (
      delete from public.applications a
      where a.user_id = v_uid
        and (p_ids is null or a.id = any(p_ids))
      returning a.*
    )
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
          'raw_jd', a.raw_jd,
          'created_at', a.created_at,
          'updated_at', a.updated_at
        )
        order by a.created_at
      ),
      count(*)
    into v_items, v_item_count
    from d a;
  else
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
          'raw_jd', a.raw_jd,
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
  end if;

  if v_item_count = 0 or v_items is null then
    raise exception 'empty_archive';
  end if;

  if v_item_count > 1000 then
    raise exception 'item_limit';
  end if;

  v_size_bytes := octet_length(v_items::text);
  if v_size_bytes > 8388608 then
    raise exception 'archive_too_large';
  end if;

  if v_total_bytes + v_size_bytes > 26214400 then
    raise exception 'storage_limit';
  end if;

  insert into public.application_archives (user_id, name, items, item_count, size_bytes)
  values (v_uid, v_name, v_items, v_item_count, v_size_bytes)
  returning id, created_at
  into v_id, v_created_at;

  return jsonb_build_object(
    'id', v_id,
    'name', v_name,
    'item_count', v_item_count,
    'created_at', v_created_at,
    'removed', v_remove
  );
end;
$$;

revoke execute on function public.create_application_archive(text, uuid[], boolean) from public, anon, authenticated;
grant execute on function public.create_application_archive(text, uuid[], boolean) to authenticated;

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
  v_total_bytes bigint;
  v_size_bytes int;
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
        coalesce(p_name, ''),
        '[\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]',
        '',
        'g'
      ),
      '[\s[:cntrl:]]+',
      ' ',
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
       or coalesce(jsonb_typeof(elem->'company_name'), '') <> 'string'
       or coalesce(jsonb_typeof(elem->'role'), '') <> 'string'
       or coalesce(char_length(trim(elem->>'company_name')), 0) = 0
       or coalesce(char_length(trim(elem->>'role')), 0) = 0
  ) then
    raise exception 'invalid_items';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 0));

  select count(*), coalesce(sum(size_bytes), 0)
  into v_archive_count, v_total_bytes
  from public.application_archives
  where user_id = v_uid;

  if v_archive_count >= 50 then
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
          'interview_stage', 'interview_notes', 'raw_jd', 'created_at', 'updated_at'
        ])
      ),
      '{}'::jsonb
    )
    order by elem.ord
  )
  into v_items
  from jsonb_array_elements(p_items) with ordinality as elem(val, ord);

  v_size_bytes := octet_length(v_items::text);
  if v_size_bytes > 8388608 then
    raise exception 'archive_too_large';
  end if;

  if v_total_bytes + v_size_bytes > 26214400 then
    raise exception 'storage_limit';
  end if;

  v_created_at := least(coalesce(p_created_at, now()), now());

  insert into public.application_archives (user_id, name, items, item_count, size_bytes, created_at)
  values (v_uid, v_name, v_items, v_item_count, v_size_bytes, v_created_at)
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

create or replace function public.restore_application_archive(
  p_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_items jsonb;
  v_item jsonb;
  v_inserted int := 0;
  v_skipped int := 0;
  v_company_name text;
  v_role text;
  v_tech_stack text[];
  v_date_applied date;
  v_status public.application_status;
  v_status_text text;
  v_job_link text;
  v_location text;
  v_salary_range text;
  v_currency text;
  v_source text;
  v_recruiter_name text;
  v_contact_info text;
  v_next_action text;
  v_next_action_date date;
  v_priority public.application_priority;
  v_priority_text text;
  v_resume_version text;
  v_cover_letter_sent boolean;
  v_role_fit_num numeric;
  v_culture_fit_num numeric;
  v_role_fit smallint;
  v_culture_fit smallint;
  v_rejection_reason text;
  v_notes text;
  v_raw_jd text;
  v_interview_stage text;
  v_interview_notes text;
  v_created_at timestamptz;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  select items
  into v_items
  from public.application_archives
  where id = p_id
    and user_id = v_uid;

  if not found then
    raise exception 'archive_not_found';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 0));

  for v_item in
    select elem.val
    from jsonb_array_elements(v_items) with ordinality as elem(val, ord)
    order by elem.ord
  loop
    begin
      if jsonb_typeof(v_item) <> 'object'
         or coalesce(jsonb_typeof(v_item->'company_name'), '') <> 'string'
         or coalesce(jsonb_typeof(v_item->'role'), '') <> 'string'
         or coalesce(char_length(trim(v_item->>'company_name')), 0) = 0
         or coalesce(char_length(trim(v_item->>'role')), 0) = 0 then
        v_skipped := v_skipped + 1;
        continue;
      end if;

      v_company_name := trim(v_item->>'company_name');
      v_role := trim(v_item->>'role');

      if jsonb_typeof(v_item->'tech_stack') = 'array' then
        select coalesce(array_agg(t.val), '{}'::text[])
        into v_tech_stack
        from jsonb_array_elements_text(v_item->'tech_stack') as t(val);
      else
        v_tech_stack := '{}'::text[];
      end if;

      if jsonb_typeof(v_item->'date_applied') = 'string'
         and (v_item->>'date_applied') ~ '^\d{4}-\d{2}-\d{2}' then
        begin
          v_date_applied := substring(v_item->>'date_applied' from 1 for 10)::date;
        exception
          when others then
            v_date_applied := null;
        end;
      else
        v_date_applied := null;
      end if;

      if exists (
        select 1
        from public.applications a
        where a.user_id = v_uid
          and lower(a.company_name) = lower(v_company_name)
          and lower(a.role) = lower(v_role)
          and a.date_applied is not distinct from v_date_applied
      ) then
        v_skipped := v_skipped + 1;
        continue;
      end if;

      v_status_text := case
        when jsonb_typeof(v_item->'status') = 'string' then lower(trim(v_item->>'status'))
        else ''
      end;
      if v_status_text in ('draft', 'applied', 'screening', 'interview', 'offer', 'rejected', 'withdrawn', 'ghosted') then
        v_status := v_status_text::public.application_status;
      else
        v_status := 'draft'::public.application_status;
      end if;

      v_priority_text := case
        when jsonb_typeof(v_item->'priority') = 'string' then lower(trim(v_item->>'priority'))
        else ''
      end;
      if v_priority_text in ('low', 'medium', 'high') then
        v_priority := v_priority_text::public.application_priority;
      else
        v_priority := null;
      end if;

      v_role_fit_num := case
        when jsonb_typeof(v_item->'role_fit') = 'number' then (v_item->>'role_fit')::numeric
        else null
      end;
      v_role_fit := case
        when v_role_fit_num between 1 and 5 then round(v_role_fit_num)::smallint
        else null
      end;

      v_culture_fit_num := case
        when jsonb_typeof(v_item->'culture_fit') = 'number' then (v_item->>'culture_fit')::numeric
        else null
      end;
      v_culture_fit := case
        when v_culture_fit_num between 1 and 5 then round(v_culture_fit_num)::smallint
        else null
      end;

      if jsonb_typeof(v_item->'cover_letter_sent') = 'boolean' then
        v_cover_letter_sent := (v_item->>'cover_letter_sent')::boolean;
      else
        v_cover_letter_sent := false;
      end if;

      if jsonb_typeof(v_item->'currency') = 'string'
         and char_length(trim(v_item->>'currency')) > 0 then
        v_currency := trim(v_item->>'currency');
      else
        v_currency := 'PHP';
      end if;

      if jsonb_typeof(v_item->'next_action_date') = 'string'
         and (v_item->>'next_action_date') ~ '^\d{4}-\d{2}-\d{2}' then
        begin
          v_next_action_date := substring(v_item->>'next_action_date' from 1 for 10)::date;
        exception
          when others then
            v_next_action_date := null;
        end;
      else
        v_next_action_date := null;
      end if;

      if jsonb_typeof(v_item->'created_at') = 'string'
         and char_length(trim(v_item->>'created_at')) > 0 then
        begin
          v_created_at := least((v_item->>'created_at')::timestamptz, now());
        exception
          when others then
            v_created_at := now();
        end;
      else
        v_created_at := now();
      end if;

      v_job_link := case when jsonb_typeof(v_item->'job_link') = 'string' then v_item->>'job_link' else null end;
      v_location := case when jsonb_typeof(v_item->'location') = 'string' then v_item->>'location' else null end;
      v_salary_range := case when jsonb_typeof(v_item->'salary_range') = 'string' then v_item->>'salary_range' else null end;
      v_source := case when jsonb_typeof(v_item->'source') = 'string' then v_item->>'source' else null end;
      v_recruiter_name := case when jsonb_typeof(v_item->'recruiter_name') = 'string' then v_item->>'recruiter_name' else null end;
      v_contact_info := case when jsonb_typeof(v_item->'contact_info') = 'string' then v_item->>'contact_info' else null end;
      v_next_action := case when jsonb_typeof(v_item->'next_action') = 'string' then v_item->>'next_action' else null end;
      v_resume_version := case when jsonb_typeof(v_item->'resume_version') = 'string' then v_item->>'resume_version' else null end;
      v_rejection_reason := case when jsonb_typeof(v_item->'rejection_reason') = 'string' then v_item->>'rejection_reason' else null end;
      v_notes := case when jsonb_typeof(v_item->'notes') = 'string' then v_item->>'notes' else null end;
      v_raw_jd := case when jsonb_typeof(v_item->'raw_jd') = 'string' then v_item->>'raw_jd' else null end;
      v_interview_stage := case when jsonb_typeof(v_item->'interview_stage') = 'string' then v_item->>'interview_stage' else null end;
      v_interview_notes := case when jsonb_typeof(v_item->'interview_notes') = 'string' then v_item->>'interview_notes' else null end;

      insert into public.applications (
        user_id,
        company_name,
        role,
        tech_stack,
        date_applied,
        status,
        job_link,
        location,
        salary_range,
        currency,
        source,
        recruiter_name,
        contact_info,
        next_action,
        next_action_date,
        priority,
        resume_version,
        cover_letter_sent,
        role_fit,
        culture_fit,
        rejection_reason,
        notes,
        raw_jd,
        interview_stage,
        interview_notes,
        reminder_enabled,
        next_action_reminder_sent,
        created_at,
        updated_at
      )
      values (
        v_uid,
        v_company_name,
        v_role,
        v_tech_stack,
        v_date_applied,
        v_status,
        v_job_link,
        v_location,
        v_salary_range,
        v_currency,
        v_source,
        v_recruiter_name,
        v_contact_info,
        v_next_action,
        v_next_action_date,
        v_priority,
        v_resume_version,
        v_cover_letter_sent,
        v_role_fit,
        v_culture_fit,
        v_rejection_reason,
        v_notes,
        v_raw_jd,
        v_interview_stage,
        v_interview_notes,
        false,
        false,
        v_created_at,
        now()
      );

      v_inserted := v_inserted + 1;
    exception
      when invalid_text_representation
        or datetime_field_overflow
        or invalid_datetime_format
        or numeric_value_out_of_range
        or check_violation
        or not_null_violation then
        v_skipped := v_skipped + 1;
    end;
  end loop;

  return jsonb_build_object(
    'inserted', v_inserted,
    'skipped', v_skipped
  );
end;
$$;

revoke execute on function public.restore_application_archive(uuid) from public, anon, authenticated;
grant execute on function public.restore_application_archive(uuid) to authenticated;

commit;

-- Rollback (manual):
-- begin;
-- drop function if exists public.restore_application_archive(uuid);
-- drop function if exists public.create_application_archive(text, uuid[], boolean);
-- -- Re-create the previous 2-argument create_application_archive(text, uuid[]) and 2 MB import_application_archive from 20261220000000_application_archives.sql
-- alter table public.application_archives drop constraint if exists application_archives_size_check;
-- alter table public.application_archives drop column if exists size_bytes;
-- alter table public.application_archives add check (octet_length(items::text) <= 2097152);
-- commit;
