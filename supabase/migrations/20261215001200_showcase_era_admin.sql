-- Advisor showcase v3: per-slot published IA exemplars (PDF + manual
-- summaries), a private PDF storage bucket, global era configuration,
-- and superadmin profile management.

-- ---------------------------------------------------------------------------
-- Era configuration (single row, school-timeline driven, superadmin-set)
-- ---------------------------------------------------------------------------

create table if not exists private.app_era (
  id int primary key check (id = 1),
  era text not null default 'drafting'
    check (era in ('drafting', 'supervisor', 'golden')),
  ends_at date,
  updated_by uuid,
  updated_at timestamptz not null default now()
);

insert into private.app_era (id, era, ends_at)
values (1, 'drafting', date '2026-07-02')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Showcase slots: one row per advisor x subject x RQ slot
-- ---------------------------------------------------------------------------

create table if not exists private.advisor_showcases (
  id uuid primary key default gen_random_uuid(),
  advisor_id uuid not null references auth.users(id) on delete cascade,
  subject text not null check (char_length(subject) between 1 and 100),
  slot text not null check (slot in ('utama', 'backup1', 'backup2')),
  rq_title text not null default '' check (char_length(rq_title) <= 200),
  intro_summary text check (intro_summary is null or char_length(intro_summary) <= 600),
  theory_summary text check (theory_summary is null or char_length(theory_summary) <= 600),
  formula_summary text check (formula_summary is null or char_length(formula_summary) <= 300),
  methods_summary text check (methods_summary is null or char_length(methods_summary) <= 800),
  sources_summary text check (sources_summary is null or char_length(sources_summary) <= 600),
  appendix_summary text check (appendix_summary is null or char_length(appendix_summary) <= 400),
  storage_path text,
  file_name text,
  file_size bigint check (file_size is null or file_size between 0 and 10485760),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (advisor_id, subject, slot)
);

create index if not exists advisor_showcases_subject_idx
  on private.advisor_showcases (subject, published);

-- ---------------------------------------------------------------------------
-- Private PDF bucket (skipped in the PGlite test harness, which has no
-- storage schema)
-- ---------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('advisor-pdfs', 'advisor-pdfs', false, 10485760, array['application/pdf'])
    on conflict (id) do update
      set file_size_limit = excluded.file_size_limit,
          allowed_mime_types = excluded.allowed_mime_types;

    execute $pol$
      drop policy if exists "advisor_pdfs_select" on storage.objects
    $pol$;
    execute $pol$
      create policy "advisor_pdfs_select" on storage.objects
      for select to authenticated
      using (
        bucket_id = 'advisor-pdfs'
        and (
          (storage.foldername(name))[1] = auth.uid()::text
          or exists (
            select 1 from private.advisor_showcases s
            where s.storage_path = name and s.published = true
          )
          or private.is_superadmin(auth.uid())
        )
      )
    $pol$;
    execute $pol$
      drop policy if exists "advisor_pdfs_insert" on storage.objects
    $pol$;
    execute $pol$
      create policy "advisor_pdfs_insert" on storage.objects
      for insert to authenticated
      with check (
        bucket_id = 'advisor-pdfs'
        and (storage.foldername(name))[1] = auth.uid()::text
      )
    $pol$;
    execute $pol$
      drop policy if exists "advisor_pdfs_update" on storage.objects
    $pol$;
    execute $pol$
      create policy "advisor_pdfs_update" on storage.objects
      for update to authenticated
      using (
        bucket_id = 'advisor-pdfs'
        and (storage.foldername(name))[1] = auth.uid()::text
      )
      with check (
        bucket_id = 'advisor-pdfs'
        and (storage.foldername(name))[1] = auth.uid()::text
      )
    $pol$;
    execute $pol$
      drop policy if exists "advisor_pdfs_delete" on storage.objects
    $pol$;
    execute $pol$
      create policy "advisor_pdfs_delete" on storage.objects
      for delete to authenticated
      using (
        bucket_id = 'advisor-pdfs'
        and (
          (storage.foldername(name))[1] = auth.uid()::text
          or private.is_superadmin(auth.uid())
        )
      )
    $pol$;
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- Showcase helpers and RPCs
-- ---------------------------------------------------------------------------

create or replace function private.showcase_json(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', s.id,
    'advisor_id', s.advisor_id,
    'advisor_name', coalesce(p.display_name, ''),
    'subject', s.subject,
    'slot', s.slot,
    'rq_title', s.rq_title,
    'intro_summary', s.intro_summary,
    'theory_summary', s.theory_summary,
    'formula_summary', s.formula_summary,
    'methods_summary', s.methods_summary,
    'sources_summary', s.sources_summary,
    'appendix_summary', s.appendix_summary,
    'storage_path', s.storage_path,
    'file_name', s.file_name,
    'file_size', s.file_size,
    'published', s.published,
    'updated_at', s.updated_at
  )
  from private.advisor_showcases s
  left join private.profiles p on p.user_id = s.advisor_id
  where s.id = p_id;
$$;

create or replace function private.showcase_path(
  p_uid uuid,
  p_subject text,
  p_slot text
)
returns text
language sql
immutable
set search_path = ''
as $$
  select p_uid::text || '/'
    || pg_catalog.btrim(
         pg_catalog.regexp_replace(pg_catalog.lower(p_subject), '[^a-z0-9]+', '-', 'g'),
         '-'
       )
    || '__' || p_slot || '.pdf';
$$;

revoke all on function private.showcase_json(uuid) from public, anon, authenticated;
revoke all on function private.showcase_path(uuid, text, text) from public, anon, authenticated;

create or replace function public.register_showcase_file(
  p_subject text,
  p_slot text,
  p_file_name text,
  p_file_size bigint
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
  v_subject text := pg_catalog.btrim(coalesce(p_subject, ''));
  v_name text := pg_catalog.btrim(coalesce(p_file_name, ''));
  v_id uuid;
begin
  if p_slot not in ('utama', 'backup1', 'backup2') then
    raise exception 'Slot tidak dikenal.' using errcode = '22023';
  end if;
  if v_name = '' or pg_catalog.lower(v_name) not like '%.pdf' then
    raise exception 'File wajib berformat PDF.' using errcode = '22023';
  end if;
  if p_file_size is null or p_file_size < 0 or p_file_size > 10485760 then
    raise exception 'Ukuran PDF maksimal 10 MB.' using errcode = '22023';
  end if;
  if not private.advisor_covers_subject(v_uid, v_subject) then
    raise exception 'Subject tidak dalam lingkup advisor kamu.' using errcode = '42501';
  end if;

  insert into private.advisor_showcases
    (advisor_id, subject, slot, storage_path, file_name, file_size)
  values (
    v_uid, v_subject, p_slot,
    private.showcase_path(v_uid, v_subject, p_slot),
    v_name, p_file_size
  )
  on conflict (advisor_id, subject, slot) do update
    set storage_path = excluded.storage_path,
        file_name = excluded.file_name,
        file_size = excluded.file_size,
        updated_at = pg_catalog.now()
  returning id into v_id;

  return private.showcase_json(v_id);
end;
$$;

create or replace function public.save_showcase_summary(
  p_subject text,
  p_slot text,
  p_rq_title text,
  p_intro text,
  p_theory text,
  p_formula text,
  p_methods text,
  p_sources text,
  p_appendix text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
  v_subject text := pg_catalog.btrim(coalesce(p_subject, ''));
  v_id uuid;
begin
  if p_slot not in ('utama', 'backup1', 'backup2') then
    raise exception 'Slot tidak dikenal.' using errcode = '22023';
  end if;
  if not private.advisor_covers_subject(v_uid, v_subject) then
    raise exception 'Subject tidak dalam lingkup advisor kamu.' using errcode = '42501';
  end if;

  insert into private.advisor_showcases (
    advisor_id, subject, slot, rq_title, intro_summary, theory_summary,
    formula_summary, methods_summary, sources_summary, appendix_summary
  )
  values (
    v_uid, v_subject, p_slot,
    pg_catalog.btrim(coalesce(p_rq_title, '')),
    nullif(pg_catalog.btrim(coalesce(p_intro, '')), ''),
    nullif(pg_catalog.btrim(coalesce(p_theory, '')), ''),
    nullif(pg_catalog.btrim(coalesce(p_formula, '')), ''),
    nullif(pg_catalog.btrim(coalesce(p_methods, '')), ''),
    nullif(pg_catalog.btrim(coalesce(p_sources, '')), ''),
    nullif(pg_catalog.btrim(coalesce(p_appendix, '')), '')
  )
  on conflict (advisor_id, subject, slot) do update
    set rq_title = excluded.rq_title,
        intro_summary = excluded.intro_summary,
        theory_summary = excluded.theory_summary,
        formula_summary = excluded.formula_summary,
        methods_summary = excluded.methods_summary,
        sources_summary = excluded.sources_summary,
        appendix_summary = excluded.appendix_summary,
        updated_at = pg_catalog.now()
  returning id into v_id;

  return private.showcase_json(v_id);
end;
$$;

create or replace function public.set_showcase_published(
  p_subject text,
  p_slot text,
  p_enabled boolean,
  p_advisor_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
  v_subject text := pg_catalog.btrim(coalesce(p_subject, ''));
  v_owner uuid := coalesce(p_advisor_id, v_uid);
  v_id uuid;
begin
  if not private.is_superadmin(v_uid) and v_owner <> v_uid then
    raise exception 'Hanya pemilik slot atau superadmin yang dapat menerbitkan.' using errcode = '42501';
  end if;
  if not private.is_superadmin(v_uid)
     and not private.advisor_covers_subject(v_uid, v_subject) then
    raise exception 'Subject tidak dalam lingkup advisor kamu.' using errcode = '42501';
  end if;

  select id into v_id
  from private.advisor_showcases
  where advisor_id = v_owner and subject = v_subject and slot = p_slot;

  if v_id is null then
    raise exception 'Slot tidak ditemukan.' using errcode = 'P0002';
  end if;

  if coalesce(p_enabled, false) then
    if not exists (
      select 1 from private.advisor_showcases s
      where s.id = v_id and s.storage_path is not null and pg_catalog.btrim(s.rq_title) <> ''
    ) then
      raise exception 'Unggah PDF dan isi judul RQ sebelum menerbitkan.' using errcode = '22023';
    end if;
  end if;

  update private.advisor_showcases
  set published = coalesce(p_enabled, false), updated_at = pg_catalog.now()
  where id = v_id;

  return private.showcase_json(v_id);
end;
$$;

create or replace function public.clear_showcase_file(
  p_subject text,
  p_slot text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
  v_id uuid;
begin
  select id into v_id
  from private.advisor_showcases
  where advisor_id = v_uid and subject = p_subject and slot = p_slot;

  if v_id is null then
    raise exception 'Slot tidak ditemukan.' using errcode = 'P0002';
  end if;

  update private.advisor_showcases
  set storage_path = null, file_name = null, file_size = null,
      published = false, updated_at = pg_catalog.now()
  where id = v_id;

  return private.showcase_json(v_id);
end;
$$;

create or replace function public.list_my_showcases()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
begin
  return coalesce(
    (
      select jsonb_agg(private.showcase_json(s.id) order by s.subject, s.slot)
      from private.advisor_showcases s
      where s.advisor_id = v_uid
    ),
    '[]'::jsonb
  );
end;
$$;

create or replace function public.list_advisor_showcases(
  p_advisor_id uuid,
  p_subject text
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
begin
  return coalesce(
    (
      select jsonb_agg(private.showcase_json(s.id) order by s.slot)
      from private.advisor_showcases s
      where s.advisor_id = p_advisor_id
        and s.subject = p_subject
        and (
          s.published = true
          or s.advisor_id = v_uid
          or private.is_superadmin(v_uid)
        )
    ),
    '[]'::jsonb
  );
end;
$$;

create or replace function public.list_all_showcases_admin()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
begin
  if not private.is_superadmin(v_uid) then
    raise exception 'Hanya superadmin yang dapat melakukan ini.' using errcode = '42501';
  end if;

  return coalesce(
    (
      select jsonb_agg(private.showcase_json(s.id) order by s.updated_at desc)
      from private.advisor_showcases s
    ),
    '[]'::jsonb
  );
end;
$$;

create or replace function public.get_advisor_showcase(
  p_advisor_id uuid,
  p_subject text,
  p_slot text
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
  v_workspace_id uuid;
  v_row_id uuid;
begin
  select s.id into v_row_id
  from private.advisor_showcases s
  where s.advisor_id = p_advisor_id
    and s.subject = p_subject
    and s.slot = p_slot
    and (
      s.published = true
      or s.advisor_id = v_uid
      or private.is_superadmin(v_uid)
    );

  if v_row_id is null then
    raise exception 'Hasil IA belum ditampilkan.' using errcode = 'P0002';
  end if;

  select w.id into v_workspace_id
  from private.workspaces w
  where w.owner_id = p_advisor_id and p_subject = any (w.subjects);

  if v_workspace_id is null then
    raise exception 'Hasil IA tidak ditemukan.' using errcode = 'P0002';
  end if;

  return private.state_json(p_advisor_id)
    || jsonb_build_object(
         'comments', private.workspace_comments_json(v_workspace_id),
         'showcase', private.showcase_json(v_row_id)
       );
end;
$$;

drop function if exists public.set_advisor_showcase(text, boolean);
drop function if exists public.get_advisor_showcase(uuid, text);

revoke all on function public.register_showcase_file(text, text, text, bigint) from public, anon;
revoke all on function public.save_showcase_summary(text, text, text, text, text, text, text, text, text) from public, anon;
revoke all on function public.set_showcase_published(text, text, boolean, uuid) from public, anon;
revoke all on function public.clear_showcase_file(text, text) from public, anon;
revoke all on function public.list_my_showcases() from public, anon;
revoke all on function public.list_advisor_showcases(uuid, text) from public, anon;
revoke all on function public.list_all_showcases_admin() from public, anon;
revoke all on function public.get_advisor_showcase(uuid, text, text) from public, anon;
grant execute on function public.register_showcase_file(text, text, text, bigint) to authenticated;
grant execute on function public.save_showcase_summary(text, text, text, text, text, text, text, text, text) to authenticated;
grant execute on function public.set_showcase_published(text, text, boolean, uuid) to authenticated;
grant execute on function public.clear_showcase_file(text, text) to authenticated;
grant execute on function public.list_my_showcases() to authenticated;
grant execute on function public.list_advisor_showcases(uuid, text) to authenticated;
grant execute on function public.list_all_showcases_admin() to authenticated;
grant execute on function public.get_advisor_showcase(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Era configuration RPCs
-- ---------------------------------------------------------------------------

create or replace function public.get_app_era()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
begin
  return coalesce(
    (
      select jsonb_build_object(
        'era', e.era,
        'era_ends_at', e.ends_at,
        'updated_at', e.updated_at
      )
      from private.app_era e
      where e.id = 1
    ),
    jsonb_build_object('era', 'drafting', 'era_ends_at', null, 'updated_at', null)
  );
end;
$$;

create or replace function public.set_app_era(p_era text, p_ends_on date)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
begin
  if not private.is_superadmin(v_uid) then
    raise exception 'Hanya superadmin yang dapat mengganti era.' using errcode = '42501';
  end if;
  if p_era not in ('drafting', 'supervisor', 'golden') then
    raise exception 'Era tidak dikenal.' using errcode = '22023';
  end if;

  insert into private.app_era (id, era, ends_at, updated_by, updated_at)
  values (1, p_era, p_ends_on, v_uid, pg_catalog.now())
  on conflict (id) do update
    set era = excluded.era,
        ends_at = excluded.ends_at,
        updated_by = excluded.updated_by,
        updated_at = pg_catalog.now();

  return public.get_app_era();
end;
$$;

revoke all on function public.get_app_era() from public, anon;
revoke all on function public.set_app_era(text, date) from public, anon;
grant execute on function public.get_app_era() to authenticated;
grant execute on function public.set_app_era(text, date) to authenticated;

-- ---------------------------------------------------------------------------
-- Superadmin profile management
-- ---------------------------------------------------------------------------

create or replace function public.list_profiles_admin()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
begin
  if not private.is_superadmin(v_uid) then
    raise exception 'Hanya superadmin yang dapat melakukan ini.' using errcode = '42501';
  end if;

  return coalesce(
    (
      select jsonb_agg(row_json order by sort_name)
      from (
        select
          jsonb_build_object(
            'user_id', p.user_id,
            'display_name', coalesce(p.display_name, ''),
            'email', coalesce(u.email, ''),
            'is_advisor', p.is_advisor
              or private.advisor_allowlisted(p.user_id),
            'is_superadmin', private.is_superadmin(p.user_id),
            'subjects', private.advisor_subject_list(p.user_id),
            'last_seen_at', p.last_seen_at,
            'online', p.last_seen_at is not null
              and p.last_seen_at > pg_catalog.now() - interval '90 seconds',
            'published_count', (
              select count(*) from private.advisor_showcases s
              where s.advisor_id = p.user_id and s.published = true
            )
          ) as row_json,
          coalesce(p.display_name, '') as sort_name
        from private.profiles p
        join auth.users u on u.id = p.user_id
      ) rows
    ),
    '[]'::jsonb
  );
end;
$$;

create or replace function public.set_advisor_subjects_admin(
  p_user_id uuid,
  p_subjects text[]
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
begin
  if not private.is_superadmin(v_uid) then
    raise exception 'Hanya superadmin yang dapat melakukan ini.' using errcode = '42501';
  end if;
  if not exists (select 1 from private.profiles p where p.user_id = p_user_id) then
    raise exception 'Akun tidak ditemukan.' using errcode = 'P0002';
  end if;
  if coalesce(pg_catalog.array_length(p_subjects, 1), 0) > 10 then
    raise exception 'Subject advisor maksimal 10.' using errcode = '22023';
  end if;
  if exists (
    select 1 from pg_catalog.unnest(coalesce(p_subjects, '{}'::text[])) s
    where char_length(pg_catalog.btrim(s)) not between 1 and 100
  ) then
    raise exception 'Nama subject tidak valid.' using errcode = '22023';
  end if;

  delete from private.advisor_subjects where user_id = p_user_id;

  insert into private.advisor_subjects (user_id, subject)
  select p_user_id, pg_catalog.btrim(s)
  from pg_catalog.unnest(coalesce(p_subjects, '{}'::text[])) s
  on conflict (user_id, subject) do nothing;

  update private.profiles
  set advisor_subject = coalesce(
        (select pg_catalog.btrim(s) from pg_catalog.unnest(coalesce(p_subjects, '{}'::text[])) s limit 1),
        ''
      ),
      is_advisor = coalesce(pg_catalog.array_length(p_subjects, 1), 0) > 0,
      updated_at = pg_catalog.now()
  where user_id = p_user_id;

  return public.list_profiles_admin();
end;
$$;

revoke all on function public.list_profiles_admin() from public, anon;
revoke all on function public.set_advisor_subjects_admin(uuid, text[]) from public, anon;
grant execute on function public.list_profiles_admin() to authenticated;
grant execute on function public.set_advisor_subjects_admin(uuid, text[]) to authenticated;

-- ---------------------------------------------------------------------------
-- Showcase subjects now derive from published slots, not the legacy flag
-- ---------------------------------------------------------------------------

create or replace function public.get_advisors()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'user_id', p.user_id,
        'display_name', p.display_name,
        'bio', p.advisor_bio,
        'subject', coalesce(nullif(p.advisor_subject, ''), ''),
        'subjects', private.advisor_subject_list(p.user_id),
        'showcase_subjects', coalesce(
          (
            select pg_catalog.array_agg(distinct s.subject)
            from private.advisor_showcases s
            where s.advisor_id = p.user_id and s.published = true
          ),
          '{}'::text[]
        ),
        'last_seen_at', p.last_seen_at,
        'online', p.last_seen_at is not null
          and p.last_seen_at > pg_catalog.now() - interval '90 seconds',
        'overall', coalesce((private.workspace_progress(w.id) ->> 'overall')::integer, 0)
      )
      order by coalesce((private.workspace_progress(w.id) ->> 'overall')::integer, 0) desc
    ),
    '[]'::jsonb
  )
  from private.profiles p
  left join private.workspaces w on w.owner_id = p.user_id
  where p.is_advisor = true or private.advisor_allowlisted(p.user_id);
$$;

create or replace function private.state_json(p_uid uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_completed_at timestamptz;
  v_meta jsonb;
  v_share_progress boolean;
  v_is_advisor boolean;
  v_advisor_bio text;
  v_advisor_subject text;
  v_last_seen timestamptz;
begin
  select u.raw_user_meta_data
  into v_meta
  from auth.users u
  where u.id = p_uid;

  if not found then
    raise exception 'Akun tidak ditemukan.' using errcode = 'P0002';
  end if;

  select p.display_name, p.onboarding_completed_at, p.share_progress, p.is_advisor,
         p.advisor_bio, p.advisor_subject, p.last_seen_at
  into v_name, v_completed_at, v_share_progress, v_is_advisor, v_advisor_bio,
       v_advisor_subject, v_last_seen
  from private.profiles p
  where p.user_id = p_uid;

  return jsonb_build_object(
    'profile', jsonb_build_object(
      'display_name', coalesce(v_name, ''),
      'suggested_name', coalesce(
        nullif(pg_catalog.btrim(coalesce(v_meta ->> 'full_name', '')), ''),
        nullif(pg_catalog.btrim(coalesce(v_meta ->> 'name', '')), ''),
        ''
      ),
      'onboarding_completed', v_completed_at is not null,
      'share_progress', coalesce(v_share_progress, false),
      'is_advisor', coalesce(v_is_advisor, false),
      'is_superadmin', private.is_superadmin(p_uid),
      'advisor_bio', coalesce(v_advisor_bio, ''),
      'advisor_subject', coalesce(v_advisor_subject, ''),
      'advisor_subjects', private.advisor_subject_list(p_uid),
      'last_seen_at', v_last_seen,
      'showcase_subjects', coalesce(
        (
          select pg_catalog.array_agg(distinct s.subject)
          from private.advisor_showcases s
          where s.advisor_id = p_uid and s.published = true
        ),
        '{}'::text[]
      )
    ),
    'workspace', case
      when v_completed_at is not null then
        private.workspace_json(p_uid) || jsonb_build_object(
          'draft_url', (select w.draft_url from private.workspaces w where w.owner_id = p_uid),
          'subjects', coalesce(
            (select w.subjects from private.workspaces w where w.owner_id = p_uid),
            '{}'::text[]
          )
        )
      else null
    end
  );
end;
$$;
