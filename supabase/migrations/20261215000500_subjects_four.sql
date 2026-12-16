-- Students pick exactly 4 IB subjects: at least one from Group 3, one from
-- Group 4 and one from Group 5 (the fourth may come from any group).
-- Advisor matching now checks membership in the student's subject list,
-- while the legacy single `subject` column is kept in sync as the first pick.

alter table private.workspaces
  add column if not exists subjects text[] not null default '{}';

update private.workspaces
set subjects = array[subject]
where subjects = '{}' and subject <> 'Belum diatur';

create or replace function public.set_subjects(p_subjects text[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_subjects text[];
  v_group3 constant text[] := array['Business Management', 'History', 'Global Politics', 'Philosophy'];
  v_group4 constant text[] := array['Physics', 'Biology', 'Chemistry', 'Computer Science'];
  v_group5 constant text[] := array['Math AI', 'Math AA'];
begin
  v_uid := private.require_uid();

  if p_subjects is null or coalesce(array_length(p_subjects, 1), 0) <> 4 then
    raise exception 'Pilih tepat 4 subject.' using errcode = '22023';
  end if;

  select array_agg(pg_catalog.btrim(s)) into v_subjects from unnest(p_subjects) as s;

  if exists (select 1 from unnest(v_subjects) as s where s = '') then
    raise exception 'Subject wajib dipilih.' using errcode = '22023';
  end if;

  if (select count(distinct s) from unnest(v_subjects) as s) <> 4 then
    raise exception 'Subject tidak boleh sama.' using errcode = '22023';
  end if;

  if exists (
    select 1 from unnest(v_subjects) as s
    where s <> all (v_group3 || v_group4 || v_group5)
  ) then
    raise exception 'Subject tidak dikenal.' using errcode = '22023';
  end if;

  if not exists (select 1 from unnest(v_subjects) as s where s = any (v_group3)) then
    raise exception 'Wajib minimal 1 subject dari Group 3.' using errcode = '22023';
  end if;

  if not exists (select 1 from unnest(v_subjects) as s where s = any (v_group4)) then
    raise exception 'Wajib minimal 1 subject dari Group 4.' using errcode = '22023';
  end if;

  if not exists (select 1 from unnest(v_subjects) as s where s = any (v_group5)) then
    raise exception 'Wajib minimal 1 subject dari Group 5.' using errcode = '22023';
  end if;

  update private.workspaces
  set subjects = v_subjects,
      subject = v_subjects[1],
      updated_at = now()
  where owner_id = v_uid;

  if not found then
    raise exception 'Selesaikan pengisian nama terlebih dahulu.' using errcode = 'P0002';
  end if;

  return private.state_json(v_uid);
end;
$$;

drop function if exists public.set_subject(text);

-- state_json now also exposes the subject list.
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

-- Advisor scope now matches against any of the student's four subjects.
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
        where v_subject = any (w.subjects) and w.owner_id <> v_uid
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
  where w.owner_id = p_student_id and v_subject = any (w.subjects);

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
  where i.id = p_item_id and v_subject = any (w.subjects);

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
  where c.id = p_comment_id and v_subject = any (w.subjects);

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

revoke all on function public.set_subjects(text[]) from public, anon;
grant execute on function public.set_subjects(text[]) to authenticated;
