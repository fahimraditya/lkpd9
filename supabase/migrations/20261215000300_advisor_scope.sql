-- Advisor scope: an advisor only reviews students of the subject they handle.
-- Read + comment only; students keep ownership of their workspace.

alter table private.profiles
  add column if not exists advisor_subject text not null default '';

create table if not exists private.item_comments (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references private.framework_items(id) on delete cascade,
  workspace_id uuid not null references private.workspaces(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists item_comments_item_idx
  on private.item_comments (item_id, created_at);
create index if not exists item_comments_workspace_idx
  on private.item_comments (workspace_id, created_at desc);

alter table private.item_comments enable row level security;

create or replace function private.require_advisor()
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_subject text;
begin
  v_uid := private.require_uid();

  select p.advisor_subject
  into v_subject
  from private.profiles p
  where p.user_id = v_uid and p.is_advisor = true;

  if v_subject is null or v_subject = '' then
    raise exception 'Hanya advisor dengan subject yang dapat melakukan ini.'
      using errcode = '42501';
  end if;

  return v_subject;
end;
$$;

create or replace function private.workspace_comments_json(p_workspace_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', c.id,
        'item_id', c.item_id,
        'body', c.body,
        'author_name', coalesce(p.display_name, ''),
        'resolved', c.resolved_at is not null,
        'created_at', c.created_at
      )
      order by c.created_at
    ),
    '[]'::jsonb
  )
  from private.item_comments c
  left join private.profiles p on p.user_id = c.author_id
  where c.workspace_id = p_workspace_id;
$$;

-- state_json now carries advisor_subject so the UI can show the advisor's scope.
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
begin
  select u.raw_user_meta_data
  into v_meta
  from auth.users u
  where u.id = p_uid;

  if not found then
    raise exception 'Akun tidak ditemukan.' using errcode = 'P0002';
  end if;

  select p.display_name, p.onboarding_completed_at, p.share_progress, p.is_advisor,
         p.advisor_bio, p.advisor_subject
  into v_name, v_completed_at, v_share_progress, v_is_advisor, v_advisor_bio, v_advisor_subject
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
      'advisor_bio', coalesce(v_advisor_bio, ''),
      'advisor_subject', coalesce(v_advisor_subject, '')
    ),
    'workspace', case
      when v_completed_at is not null then
        private.workspace_json(p_uid) || jsonb_build_object(
          'draft_url', (select w.draft_url from private.workspaces w where w.owner_id = p_uid)
        )
      else null
    end
  );
end;
$$;

-- A student picks the subject their IA belongs to.
create or replace function public.set_subject(p_subject text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_subject text;
begin
  v_uid := private.require_uid();
  v_subject := pg_catalog.btrim(coalesce(p_subject, ''));

  if v_subject = '' then
    raise exception 'Subject wajib dipilih.' using errcode = '22023';
  end if;

  if char_length(v_subject) > 80 then
    raise exception 'Subject maksimal 80 karakter.' using errcode = '22023';
  end if;

  update private.workspaces
  set subject = v_subject, updated_at = now()
  where owner_id = v_uid;

  if not found then
    raise exception 'Selesaikan pengisian nama terlebih dahulu.' using errcode = 'P0002';
  end if;

  return private.state_json(v_uid);
end;
$$;

-- Replaces the two-argument version: enabling requires a subject.
drop function if exists public.set_advisor_opt_in(boolean, text);

create or replace function public.set_advisor_opt_in(
  p_enabled boolean,
  p_bio text,
  p_subject text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_bio text;
  v_subject text;
begin
  v_uid := private.require_uid();
  v_bio := pg_catalog.btrim(coalesce(p_bio, ''));
  v_subject := pg_catalog.btrim(coalesce(p_subject, ''));

  if char_length(v_bio) > 300 then
    raise exception 'Bio advisor maksimal 300 karakter.' using errcode = '22023';
  end if;

  if coalesce(p_enabled, false) then
    if v_subject = '' then
      raise exception 'Subject advisor wajib dipilih.' using errcode = '22023';
    end if;
    if char_length(v_subject) > 80 then
      raise exception 'Subject advisor maksimal 80 karakter.' using errcode = '22023';
    end if;
  end if;

  update private.profiles
  set is_advisor = coalesce(p_enabled, false),
      advisor_bio = case when coalesce(p_enabled, false) then v_bio else '' end,
      advisor_subject = case when coalesce(p_enabled, false) then v_subject else '' end,
      updated_at = now()
  where user_id = v_uid;

  return private.state_json(v_uid);
end;
$$;

create or replace function public.get_advisor_students()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_subject text;
begin
  v_subject := private.require_advisor();
  v_uid := private.require_uid();

  return coalesce(
    (
      select jsonb_agg(row_json order by sort_updated desc)
      from (
        select
          jsonb_build_object(
            'user_id', w.owner_id,
            'display_name', coalesce(p.display_name, ''),
            'subject', w.subject,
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
        where w.subject = v_subject and w.owner_id <> v_uid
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
  v_subject text;
  v_workspace_id uuid;
begin
  v_subject := private.require_advisor();

  select w.id into v_workspace_id
  from private.workspaces w
  where w.owner_id = p_student_id and w.subject = v_subject;

  if v_workspace_id is null then
    raise exception 'Siswa tidak ditemukan.' using errcode = 'P0002';
  end if;

  return private.state_json(p_student_id) || jsonb_build_object(
    'comments', private.workspace_comments_json(v_workspace_id)
  );
end;
$$;

create or replace function public.get_my_comments()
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
  where w.owner_id = v_uid;

  if v_workspace_id is null then
    return '[]'::jsonb;
  end if;

  return private.workspace_comments_json(v_workspace_id);
end;
$$;

create or replace function public.add_item_comment(p_item_id uuid, p_body text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_subject text;
  v_body text;
  v_workspace_id uuid;
begin
  v_subject := private.require_advisor();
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
  where i.id = p_item_id and w.subject = v_subject;

  if v_workspace_id is null then
    raise exception 'Bagian tidak ditemukan.' using errcode = 'P0002';
  end if;

  insert into private.item_comments (item_id, workspace_id, author_id, body)
  values (p_item_id, v_workspace_id, private.require_uid(), v_body);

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
  v_subject text;
  v_workspace_id uuid;
begin
  v_subject := private.require_advisor();

  select c.workspace_id into v_workspace_id
  from private.item_comments c
  join private.workspaces w on w.id = c.workspace_id
  where c.id = p_comment_id and w.subject = v_subject;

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

-- Advisor list now shows the subject the advisor handles, not their own IA subject.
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
        'subject', p.advisor_subject,
        'overall', (private.workspace_progress(w.id) ->> 'overall')::integer
      )
      order by (private.workspace_progress(w.id) ->> 'overall')::integer desc
    ),
    '[]'::jsonb
  )
  from private.profiles p
  join private.workspaces w on w.owner_id = p.user_id
  where p.is_advisor = true;
$$;

-- Permissions ----------------------------------------------------------------

revoke all on function private.require_advisor() from public, anon, authenticated;
revoke all on function private.workspace_comments_json(uuid) from public, anon, authenticated;

revoke all on function public.set_subject(text) from public, anon;
revoke all on function public.set_advisor_opt_in(boolean, text, text) from public, anon;
revoke all on function public.get_advisor_students() from public, anon;
revoke all on function public.get_student_workspace(uuid) from public, anon;
revoke all on function public.get_my_comments() from public, anon;
revoke all on function public.add_item_comment(uuid, text) from public, anon;
revoke all on function public.set_comment_resolved(uuid, boolean) from public, anon;

grant execute on function public.set_subject(text) to authenticated;
grant execute on function public.set_advisor_opt_in(boolean, text, text) to authenticated;
grant execute on function public.get_advisor_students() to authenticated;
grant execute on function public.get_student_workspace(uuid) to authenticated;
grant execute on function public.get_my_comments() to authenticated;
grant execute on function public.add_item_comment(uuid, text) to authenticated;
grant execute on function public.set_comment_resolved(uuid, boolean) to authenticated;
