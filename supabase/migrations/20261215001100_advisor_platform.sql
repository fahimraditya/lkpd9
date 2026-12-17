-- Advisor platform v2: superadmin bypass, auto-activation, presence,
-- subject-wide consultations (reusing advisor_requests + advisor_messages),
-- advisor showcase publishing, and multi-subject advisor coverage.

-- ---------------------------------------------------------------------------
-- Columns / tables
-- ---------------------------------------------------------------------------

alter table private.profiles
  add column if not exists last_seen_at timestamptz;

create table if not exists private.advisor_subjects (
  user_id uuid not null references private.profiles(user_id) on delete cascade,
  subject text not null check (char_length(subject) between 1 and 100),
  showcase boolean not null default false,
  primary key (user_id, subject)
);

alter table private.advisor_requests
  add column if not exists subject text;

alter table private.advisor_requests
  alter column advisor_id drop not null;

alter table private.advisor_requests
  drop constraint if exists advisor_requests_status_check;

update private.advisor_requests r
set status = case r.status
      when 'pending' then 'open'
      when 'accepted' then 'answered'
      when 'rejected' then 'closed'
      else r.status
    end
where r.status in ('pending', 'accepted', 'rejected');

update private.advisor_requests r
set subject = coalesce(
  r.subject,
  (select p.advisor_subject from private.profiles p where p.user_id = r.advisor_id),
  ''
)
where r.subject is null;

-- shortcut: legacy statuses stay valid while the old request RPCs remain
-- in the database (unused by the UI); drop them with those RPCs later.
alter table private.advisor_requests
  add constraint advisor_requests_status_check
  check (status in ('open', 'answered', 'closed', 'pending', 'accepted', 'rejected'));

create index if not exists advisor_requests_subject_idx
  on private.advisor_requests (subject, status, updated_at desc);

insert into private.advisor_subjects (user_id, subject)
select user_id, advisor_subject
from private.profiles
where is_advisor = true
  and advisor_subject <> ''
on conflict (user_id, subject) do nothing;

-- Auto-activate every allowlisted profile that already exists.
update private.profiles p
set is_advisor = true
where p.is_advisor = false
  and exists (
    select 1
    from auth.users u
    join private.advisor_allowlist a
      on a.email = pg_catalog.lower(coalesce(u.email, ''))
    where u.id = p.user_id
  );

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function private.is_superadmin(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users u
    where u.id = p_uid
      and pg_catalog.lower(coalesce(u.email, '')) = 'fahimraditya99@gmail.com'
  );
$$;

create or replace function private.advisor_subject_list(p_uid uuid)
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select pg_catalog.array_agg(distinct s)
      from (
        select j.subject as s
        from private.advisor_subjects j
        where j.user_id = p_uid
        union
        select p.advisor_subject
        from private.profiles p
        where p.user_id = p_uid
          and p.is_advisor = true
          and p.advisor_subject <> ''
      ) subjects
    ),
    '{}'::text[]
  );
$$;

create or replace function private.advisor_covers_subject(p_uid uuid, p_subject text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_superadmin(p_uid)
    or (
      exists (
        select 1 from private.profiles p
        where p.user_id = p_uid
          and p.is_advisor = true
          and private.advisor_allowlisted(p_uid)
      )
      and p_subject = any (private.advisor_subject_list(p_uid))
    );
$$;

create or replace function private.advisor_covers_any(p_uid uuid, p_subjects text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_superadmin(p_uid)
    or exists (
      select 1
      from private.profiles p
      where p.user_id = p_uid
        and p.is_advisor = true
        and private.advisor_allowlisted(p_uid)
        and private.advisor_subject_list(p_uid) && coalesce(p_subjects, '{}'::text[])
    );
$$;

revoke all on function private.is_superadmin(uuid) from public, anon, authenticated;
revoke all on function private.advisor_subject_list(uuid) from public, anon, authenticated;
revoke all on function private.advisor_covers_subject(uuid, text) from public, anon, authenticated;
revoke all on function private.advisor_covers_any(uuid, text[]) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- State: auto-activation + superadmin flag + presence/showcase fields
-- ---------------------------------------------------------------------------

create or replace function public.get_my_state()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
begin
  v_uid := private.require_uid();

  if private.advisor_allowlisted(v_uid) then
    update private.profiles
    set is_advisor = true, updated_at = pg_catalog.now()
    where user_id = v_uid and is_advisor = false;
  end if;

  return private.state_json(v_uid);
end;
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
          select pg_catalog.array_agg(j.subject)
          from private.advisor_subjects j
          where j.user_id = p_uid and j.showcase = true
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

revoke all on function public.get_my_state() from public, anon;
grant execute on function public.get_my_state() to authenticated;

-- ---------------------------------------------------------------------------
-- Presence heartbeat
-- ---------------------------------------------------------------------------

create or replace function public.touch_presence()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_seen timestamptz := pg_catalog.now();
begin
  v_uid := private.require_uid();
  update private.profiles
  set last_seen_at = v_seen
  where user_id = v_uid;
  return pg_catalog.jsonb_build_object('last_seen_at', v_seen);
end;
$$;

revoke all on function public.touch_presence() from public, anon;
grant execute on function public.touch_presence() to authenticated;

-- ---------------------------------------------------------------------------
-- Advisor directory (live profiles, presence, showcase)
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
            select pg_catalog.array_agg(j.subject)
            from private.advisor_subjects j
            where j.user_id = p.user_id and j.showcase = true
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

revoke all on function public.get_advisors() from public, anon;
grant execute on function public.get_advisors() to authenticated;

-- ---------------------------------------------------------------------------
-- Advisor scope with superadmin bypass
-- ---------------------------------------------------------------------------

create or replace function public.get_advisor_students()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
begin
  v_uid := private.require_uid();
  if not private.is_superadmin(v_uid) then
    if not private.advisor_allowlisted(v_uid) then
      raise exception 'Akun kamu belum terpilih menjadi advisor.' using errcode = '42501';
    end if;
    if not exists (
      select 1 from private.profiles p
      where p.user_id = v_uid and p.is_advisor = true
    ) then
      raise exception 'Hanya advisor dengan subject yang dapat melakukan ini.' using errcode = '42501';
    end if;
  end if;

  return coalesce(
    (
      select jsonb_agg(row_json order by sort_updated desc)
      from (
        select
          jsonb_build_object(
            'user_id', w.owner_id,
            'display_name', coalesce(p.display_name, ''),
            'subject', w.subject,
            'subjects', w.subjects,
            'overall', (private.workspace_progress(w.id) ->> 'overall')::integer,
            'completed_required', (private.workspace_progress(w.id) ->> 'completed_required')::integer,
            'total_required', (private.workspace_progress(w.id) ->> 'total_required')::integer,
            'updated_at', w.updated_at,
            'open_comments', (
              select count(*)
              from private.item_comments c
              where c.workspace_id = w.id and c.resolved_at is null
            )
          ) as row_json,
          w.updated_at as sort_updated
        from private.workspaces w
        join private.profiles p on p.user_id = w.owner_id
        where w.owner_id <> v_uid
          and private.advisor_covers_any(v_uid, w.subjects)
      ) rows
    ),
    '[]'::jsonb
  );
end;
$$;

create or replace function public.get_student_workspace(p_student_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_workspace_id uuid;
begin
  v_uid := private.require_uid();

  select w.id into v_workspace_id
  from private.workspaces w
  where w.owner_id = p_student_id
    and private.advisor_covers_any(v_uid, w.subjects);

  if v_workspace_id is null then
    raise exception 'Siswa tidak ditemukan.' using errcode = 'P0002';
  end if;

  return private.state_json(p_student_id) || jsonb_build_object(
    'comments', private.workspace_comments_json(v_workspace_id)
  );
end;
$$;

create or replace function public.add_item_comment(p_item_id uuid, p_body text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_body text;
  v_workspace_id uuid;
begin
  v_uid := private.require_uid();
  if not private.is_superadmin(v_uid)
     and not exists (
       select 1 from private.profiles p
       where p.user_id = v_uid
         and p.is_advisor = true
         and private.advisor_allowlisted(v_uid)
     ) then
    raise exception 'Hanya advisor dengan subject yang dapat melakukan ini.' using errcode = '42501';
  end if;
  v_body := pg_catalog.btrim(coalesce(p_body, ''));

  if v_body = '' then
    raise exception 'Komentar wajib diisi.' using errcode = '22023';
  end if;

  if char_length(v_body) > 1000 then
    raise exception 'Komentar maksimal 1000 karakter.' using errcode = '22023';
  end if;

  select w.id into v_workspace_id
  from private.framework_items i
  join private.workspaces w on w.id = i.workspace_id
  where i.id = p_item_id
    and private.advisor_covers_any(v_uid, w.subjects);

  if v_workspace_id is null then
    raise exception 'Bagian tidak ditemukan.' using errcode = 'P0002';
  end if;

  insert into private.item_comments (item_id, workspace_id, author_id, body)
  values (p_item_id, v_workspace_id, v_uid, v_body);

  return private.workspace_comments_json(v_workspace_id);
end;
$$;

create or replace function public.set_comment_resolved(
  p_comment_id uuid,
  p_resolved boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_workspace_id uuid;
begin
  v_uid := private.require_uid();

  if not private.is_superadmin(v_uid)
     and not exists (
       select 1 from private.profiles p
       where p.user_id = v_uid
         and p.is_advisor = true
         and private.advisor_allowlisted(v_uid)
     ) then
    raise exception 'Hanya advisor dengan subject yang dapat melakukan ini.' using errcode = '42501';
  end if;

  select c.workspace_id into v_workspace_id
  from private.item_comments c
  join private.workspaces w on w.id = c.workspace_id
  where c.id = p_comment_id
    and private.advisor_covers_any(v_uid, w.subjects);

  if v_workspace_id is null then
    raise exception 'Komentar tidak ditemukan.' using errcode = 'P0002';
  end if;

  update private.item_comments
  set resolved_at = case
    when coalesce(p_resolved, false) then coalesce(resolved_at, now())
    else null
  end
  where id = p_comment_id;

  return private.workspace_comments_json(v_workspace_id);
end;
$$;

revoke all on function public.get_advisor_students() from public, anon;
revoke all on function public.get_student_workspace(uuid) from public, anon;
revoke all on function public.add_item_comment(uuid, text) from public, anon;
revoke all on function public.set_comment_resolved(uuid, boolean) from public, anon;
grant execute on function public.get_advisor_students() to authenticated;
grant execute on function public.get_student_workspace(uuid) to authenticated;
grant execute on function public.add_item_comment(uuid, text) to authenticated;
grant execute on function public.set_comment_resolved(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- Showcase: advisor publishes their own finished IA per subject
-- ---------------------------------------------------------------------------

create or replace function public.set_advisor_showcase(
  p_subject text,
  p_enabled boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_subject text := pg_catalog.btrim(coalesce(p_subject, ''));
begin
  v_uid := private.require_uid();
  if not private.advisor_covers_subject(v_uid, v_subject) then
    raise exception 'Subject tidak dalam lingkup advisor kamu.' using errcode = '42501';
  end if;

  insert into private.advisor_subjects (user_id, subject, showcase)
  values (v_uid, v_subject, coalesce(p_enabled, false))
  on conflict (user_id, subject)
  do update set showcase = excluded.showcase;

  return private.state_json(v_uid);
end;
$$;

create or replace function public.get_advisor_showcase(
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
  v_uid uuid;
  v_workspace_id uuid;
  v_allowed boolean;
begin
  v_uid := private.require_uid();

  select exists (
    select 1
    from private.advisor_subjects j
    where j.user_id = p_advisor_id and j.subject = p_subject and j.showcase = true
  ) into v_allowed;

  if not coalesce(v_allowed, false) and not private.is_superadmin(v_uid) then
    raise exception 'Hasil IA belum ditampilkan.' using errcode = 'P0002';
  end if;

  select w.id into v_workspace_id
  from private.workspaces w
  where w.owner_id = p_advisor_id and p_subject = any (w.subjects);

  if v_workspace_id is null then
    raise exception 'Hasil IA tidak ditemukan.' using errcode = 'P0002';
  end if;

  return private.state_json(p_advisor_id) || jsonb_build_object(
    'comments', private.workspace_comments_json(v_workspace_id)
  );
end;
$$;

revoke all on function public.set_advisor_showcase(text, boolean) from public, anon;
revoke all on function public.get_advisor_showcase(uuid, text) from public, anon;
grant execute on function public.set_advisor_showcase(text, boolean) to authenticated;
grant execute on function public.get_advisor_showcase(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Consultations: subject-wide threads on advisor_requests/messages
-- ---------------------------------------------------------------------------

create or replace function private.consultation_json(p_request_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', r.id,
    'advisor_id', r.advisor_id,
    'mentee_id', r.mentee_id,
    'mentee_name', coalesce(mp.display_name, ''),
    'advisor_name', coalesce(ap.display_name, ''),
    'subject', coalesce(r.subject, ''),
    'topic', r.topic,
    'message', r.message,
    'status', r.status,
    'created_at', r.created_at,
    'updated_at', r.updated_at,
    'reply_count', (
      select count(*) from private.advisor_messages m where m.request_id = r.id
    ),
    'replies', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', m.id,
            'sender_id', m.sender_id,
            'sender_name', coalesce(sp.display_name, ''),
            'body', m.body,
            'created_at', m.created_at
          ) order by m.created_at asc
        )
        from private.advisor_messages m
        left join private.profiles sp on sp.user_id = m.sender_id
        where m.request_id = r.id
      ),
      '[]'::jsonb
    )
  )
  from private.advisor_requests r
  left join private.profiles mp on mp.user_id = r.mentee_id
  left join private.profiles ap on ap.user_id = r.advisor_id
  where r.id = p_request_id;
$$;

create or replace function private.can_access_consultation(
  p_request_id uuid,
  p_uid uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.advisor_requests r
    where r.id = p_request_id
      and (
        r.mentee_id = p_uid
        or private.is_superadmin(p_uid)
        or private.advisor_covers_subject(p_uid, coalesce(r.subject, ''))
      )
  );
$$;

revoke all on function private.consultation_json(uuid) from public, anon, authenticated;
revoke all on function private.can_access_consultation(uuid, uuid) from public, anon, authenticated;

create or replace function public.create_consultation(
  p_subject text,
  p_topic text,
  p_message text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_subject text := pg_catalog.btrim(coalesce(p_subject, ''));
  v_topic text := pg_catalog.btrim(coalesce(p_topic, ''));
  v_message text := pg_catalog.btrim(coalesce(p_message, ''));
  v_subjects text[];
  v_id uuid;
begin
  v_uid := private.require_uid();

  if v_topic = '' or char_length(v_topic) > 200 then
    raise exception 'Topik wajib diisi (maksimal 200 karakter).' using errcode = '22023';
  end if;
  if v_message = '' then
    raise exception 'Pesan wajib diisi.' using errcode = '22023';
  end if;
  if char_length(v_message) > 1000 then
    raise exception 'Pesan maksimal 1000 karakter.' using errcode = '22023';
  end if;

  select w.subjects into v_subjects
  from private.workspaces w
  where w.owner_id = v_uid;

  if v_subjects is null or not (v_subject = any (v_subjects)) then
    raise exception 'Subject tidak ada di ruang IA kamu.' using errcode = '22023';
  end if;

  insert into private.advisor_requests (mentee_id, advisor_id, subject, topic, message, status)
  values (v_uid, null, v_subject, v_topic, v_message, 'open')
  returning id into v_id;

  return private.consultation_json(v_id);
end;
$$;

create or replace function public.list_my_consultations()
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
      select jsonb_agg(private.consultation_json(r.id) order by r.updated_at desc)
      from private.advisor_requests r
      where r.mentee_id = v_uid
    ),
    '[]'::jsonb
  );
end;
$$;

create or replace function public.list_advisor_consultations()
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
      select jsonb_agg(private.consultation_json(r.id) order by r.updated_at desc)
      from private.advisor_requests r
      where private.advisor_covers_subject(v_uid, coalesce(r.subject, ''))
    ),
    '[]'::jsonb
  );
end;
$$;

create or replace function public.get_consultation(p_request_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
begin
  if not private.can_access_consultation(p_request_id, v_uid) then
    raise exception 'Konsultasi tidak ditemukan.' using errcode = 'P0002';
  end if;
  return private.consultation_json(p_request_id);
end;
$$;

create or replace function public.reply_consultation(
  p_request_id uuid,
  p_body text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
  v_body text := pg_catalog.btrim(coalesce(p_body, ''));
  v_mentee uuid;
  v_status text;
begin
  if v_body = '' then
    raise exception 'Balasan wajib diisi.' using errcode = '22023';
  end if;
  if char_length(v_body) > 2000 then
    raise exception 'Balasan maksimal 2000 karakter.' using errcode = '22023';
  end if;
  if not private.can_access_consultation(p_request_id, v_uid) then
    raise exception 'Konsultasi tidak ditemukan.' using errcode = 'P0002';
  end if;

  select mentee_id, status into v_mentee, v_status
  from private.advisor_requests
  where id = p_request_id;

  if v_status = 'closed' then
    raise exception 'Konsultasi sudah ditutup.' using errcode = '22023';
  end if;

  insert into private.advisor_messages (request_id, sender_id, body)
  values (p_request_id, v_uid, v_body);

  update private.advisor_requests
  set status = case when v_uid = v_mentee then 'open' else 'answered' end,
      updated_at = pg_catalog.now()
  where id = p_request_id;

  return private.consultation_json(p_request_id);
end;
$$;

create or replace function public.close_consultation(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_uid();
begin
  if not exists (
    select 1 from private.advisor_requests r
    where r.id = p_request_id
      and (r.mentee_id = v_uid or private.is_superadmin(v_uid))
  ) then
    raise exception 'Konsultasi tidak ditemukan.' using errcode = 'P0002';
  end if;

  update private.advisor_requests
  set status = 'closed', updated_at = pg_catalog.now()
  where id = p_request_id;

  return private.consultation_json(p_request_id);
end;
$$;

revoke all on function public.create_consultation(text, text, text) from public, anon;
revoke all on function public.list_my_consultations() from public, anon;
revoke all on function public.list_advisor_consultations() from public, anon;
revoke all on function public.get_consultation(uuid) from public, anon;
revoke all on function public.reply_consultation(uuid, text) from public, anon;
revoke all on function public.close_consultation(uuid) from public, anon;
grant execute on function public.create_consultation(text, text, text) to authenticated;
grant execute on function public.list_my_consultations() to authenticated;
grant execute on function public.list_advisor_consultations() to authenticated;
grant execute on function public.get_consultation(uuid) to authenticated;
grant execute on function public.reply_consultation(uuid, text) to authenticated;
grant execute on function public.close_consultation(uuid) to authenticated;
