alter table private.profiles
  add column if not exists share_progress boolean not null default false,
  add column if not exists is_advisor boolean not null default false,
  add column if not exists advisor_bio text not null default '';

alter table private.workspaces
  add column if not exists draft_url text;

create table if not exists private.advisor_requests (
  id uuid primary key default gen_random_uuid(),
  mentee_id uuid not null references auth.users(id) on delete cascade,
  advisor_id uuid not null references auth.users(id) on delete cascade,
  message text not null check (char_length(message) between 1 and 1000),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint advisor_requests_not_self check (mentee_id <> advisor_id)
);

create table if not exists private.advisor_messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references private.advisor_requests(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists advisor_requests_mentee_idx on private.advisor_requests (mentee_id, created_at desc);
create index if not exists advisor_requests_advisor_idx on private.advisor_requests (advisor_id, created_at desc);
create index if not exists advisor_messages_request_idx on private.advisor_messages (request_id, created_at);

alter table private.advisor_requests enable row level security;
alter table private.advisor_messages enable row level security;

create or replace function private.workspace_progress(p_workspace_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_total integer;
  v_done integer;
  v_read integer;
  v_framework integer;
  v_sources integer;
  v_overall integer;
begin
  select
    count(*) filter (where is_required),
    count(*) filter (where is_required and status = 'done')
  into v_total, v_done
  from private.framework_items
  where workspace_id = p_workspace_id;

  select count(*) into v_read
  from private.sources
  where workspace_id = p_workspace_id and status = 'read';

  v_framework := round(100.0 * v_done / greatest(v_total, 1))::integer;
  v_sources := least(100, round(100.0 * least(v_read, 5) / 5)::integer);
  v_overall := round(0.7 * v_framework + 0.3 * v_sources)::integer;

  return jsonb_build_object(
    'overall', v_overall,
    'framework_percent', v_framework,
    'sources_percent', v_sources,
    'sources_read', v_read,
    'source_target', 5,
    'completed_required', v_done,
    'total_required', v_total
  );
end;
$$;

create or replace function public.set_research_question(p_value text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_workspace_id uuid;
  v_value text;
begin
  v_uid := private.require_uid();
  v_value := btrim(coalesce(p_value, ''));

  if char_length(v_value) > 6000 then
    raise exception 'Isian terlalu panjang. Maksimal 6000 karakter.' using errcode = '22023';
  end if;

  select id into v_workspace_id
  from private.workspaces
  where owner_id = v_uid;

  if v_workspace_id is null then
    raise exception 'Selesaikan pengisian nama terlebih dahulu.' using errcode = 'P0002';
  end if;

  update private.framework_items
  set content = v_value, updated_at = now()
  where workspace_id = v_workspace_id and item_key = 'research_question';

  update private.workspaces set updated_at = now() where id = v_workspace_id;

  perform private.add_event(v_workspace_id, v_uid, 'research_question_updated', 'Memperbarui research question');

  return private.state_json(v_uid);
end;
$$;

create or replace function public.set_draft_url(p_value text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_workspace_id uuid;
  v_value text;
begin
  v_uid := private.require_uid();
  v_value := nullif(btrim(coalesce(p_value, '')), '');

  if v_value is not null and char_length(v_value) > 500 then
    raise exception 'Link draft terlalu panjang.' using errcode = '22023';
  end if;

  select id into v_workspace_id
  from private.workspaces
  where owner_id = v_uid;

  if v_workspace_id is null then
    raise exception 'Selesaikan pengisian nama terlebih dahulu.' using errcode = 'P0002';
  end if;

  update private.workspaces
  set draft_url = v_value, updated_at = now()
  where id = v_workspace_id;

  return private.state_json(v_uid);
end;
$$;

create or replace function public.set_share_progress(p_enabled boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
begin
  v_uid := private.require_uid();
  update private.profiles
  set share_progress = coalesce(p_enabled, false), updated_at = now()
  where user_id = v_uid;
  return private.state_json(v_uid);
end;
$$;

create or replace function public.set_advisor_opt_in(p_enabled boolean, p_bio text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_bio text;
begin
  v_uid := private.require_uid();
  v_bio := btrim(coalesce(p_bio, ''));

  if char_length(v_bio) > 300 then
    raise exception 'Bio advisor maksimal 300 karakter.' using errcode = '22023';
  end if;

  update private.profiles
  set is_advisor = coalesce(p_enabled, false),
      advisor_bio = case when coalesce(p_enabled, false) then v_bio else '' end,
      updated_at = now()
  where user_id = v_uid;

  return private.state_json(v_uid);
end;
$$;

create or replace function public.get_leaderboard()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'display_name', p.display_name,
        'subject', w.subject,
        'overall', (private.workspace_progress(w.id) ->> 'overall')::integer,
        'completed_required', (private.workspace_progress(w.id) ->> 'completed_required')::integer,
        'total_required', (private.workspace_progress(w.id) ->> 'total_required')::integer,
        'updated_at', w.updated_at
      )
      order by (private.workspace_progress(w.id) ->> 'overall')::integer desc, w.updated_at desc
    ),
    '[]'::jsonb
  )
  from private.profiles p
  join private.workspaces w on w.owner_id = p.user_id
  where p.share_progress = true;
$$;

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
        'subject', w.subject,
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

create or replace function public.request_advisor(p_advisor_id uuid, p_message text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_message text;
  v_request_id uuid;
begin
  v_uid := private.require_uid();
  v_message := btrim(coalesce(p_message, ''));

  if v_message = '' then
    raise exception 'Pesan wajib diisi.' using errcode = '22023';
  end if;

  if char_length(v_message) > 1000 then
    raise exception 'Pesan maksimal 1000 karakter.' using errcode = '22023';
  end if;

  if not exists (
    select 1 from private.profiles where user_id = p_advisor_id and is_advisor = true
  ) then
    raise exception 'Advisor tidak ditemukan.' using errcode = 'P0002';
  end if;

  if p_advisor_id = v_uid then
    raise exception 'Tidak bisa meminta feedback ke diri sendiri.' using errcode = '22023';
  end if;

  insert into private.advisor_requests (mentee_id, advisor_id, message)
  values (v_uid, p_advisor_id, v_message)
  returning id into v_request_id;

  return jsonb_build_object('id', v_request_id);
end;
$$;

create or replace function public.get_my_advisor_requests()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', r.id,
        'advisor_id', r.advisor_id,
        'mentee_id', r.mentee_id,
        'advisor_name', coalesce(ap.display_name, ''),
        'mentee_name', coalesce(mp.display_name, ''),
        'message', r.message,
        'status', r.status,
        'created_at', r.created_at
      )
      order by r.created_at desc
    ),
    '[]'::jsonb
  )
  from private.advisor_requests r
  left join private.profiles ap on ap.user_id = r.advisor_id
  left join private.profiles mp on mp.user_id = r.mentee_id
  where r.mentee_id = auth.uid();
$$;

create or replace function public.get_advisor_inbox()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', r.id,
        'advisor_id', r.advisor_id,
        'mentee_id', r.mentee_id,
        'advisor_name', coalesce(ap.display_name, ''),
        'mentee_name', coalesce(mp.display_name, ''),
        'message', r.message,
        'status', r.status,
        'created_at', r.created_at
      )
      order by r.created_at desc
    ),
    '[]'::jsonb
  )
  from private.advisor_requests r
  left join private.profiles ap on ap.user_id = r.advisor_id
  left join private.profiles mp on mp.user_id = r.mentee_id
  where r.advisor_id = auth.uid();
$$;

create or replace function public.respond_advisor_request(p_request_id uuid, p_status text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
begin
  v_uid := private.require_uid();

  if p_status not in ('accepted', 'rejected') then
    raise exception 'Status permintaan tidak dikenal.' using errcode = '22023';
  end if;

  update private.advisor_requests
  set status = p_status, updated_at = now()
  where id = p_request_id and advisor_id = v_uid and status = 'pending';

  if not found then
    raise exception 'Permintaan tidak ditemukan.' using errcode = 'P0002';
  end if;

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.get_advisor_messages(p_request_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_request record;
begin
  v_uid := private.require_uid();

  select id, mentee_id, advisor_id, status
  into v_request
  from private.advisor_requests
  where id = p_request_id
    and (mentee_id = v_uid or advisor_id = v_uid);

  if not found then
    raise exception 'Permintaan tidak ditemukan.' using errcode = 'P0002';
  end if;

  if v_request.status <> 'accepted' then
    raise exception 'Chat hanya tersedia setelah permintaan diterima.' using errcode = '22023';
  end if;

  return coalesce(
    (
      select jsonb_agg(
        jsonb_build_object(
          'id', m.id,
          'sender_id', m.sender_id,
          'sender_name', coalesce(p.display_name, ''),
          'body', m.body,
          'created_at', m.created_at
        )
        order by m.created_at
      )
      from private.advisor_messages m
      left join private.profiles p on p.user_id = m.sender_id
      where m.request_id = p_request_id
    ),
    '[]'::jsonb
  );
end;
$$;

create or replace function public.send_advisor_message(p_request_id uuid, p_body text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_body text;
  v_request record;
begin
  v_uid := private.require_uid();
  v_body := btrim(coalesce(p_body, ''));

  if v_body = '' then
    raise exception 'Pesan wajib diisi.' using errcode = '22023';
  end if;

  if char_length(v_body) > 2000 then
    raise exception 'Pesan maksimal 2000 karakter.' using errcode = '22023';
  end if;

  select id, mentee_id, advisor_id, status
  into v_request
  from private.advisor_requests
  where id = p_request_id
    and (mentee_id = v_uid or advisor_id = v_uid);

  if not found then
    raise exception 'Permintaan tidak ditemukan.' using errcode = 'P0002';
  end if;

  if v_request.status <> 'accepted' then
    raise exception 'Chat hanya tersedia setelah permintaan diterima.' using errcode = '22023';
  end if;

  insert into private.advisor_messages (request_id, sender_id, body)
  values (p_request_id, v_uid, v_body);

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.set_research_question(text) from public, anon;
revoke all on function public.set_draft_url(text) from public, anon;
revoke all on function public.set_share_progress(boolean) from public, anon;
revoke all on function public.set_advisor_opt_in(boolean, text) from public, anon;
revoke all on function public.get_leaderboard() from public, anon;
revoke all on function public.get_advisors() from public, anon;
revoke all on function public.request_advisor(uuid, text) from public, anon;
revoke all on function public.get_my_advisor_requests() from public, anon;
revoke all on function public.get_advisor_inbox() from public, anon;
revoke all on function public.respond_advisor_request(uuid, text) from public, anon;
revoke all on function public.get_advisor_messages(uuid) from public, anon;
revoke all on function public.send_advisor_message(uuid, text) from public, anon;

grant execute on function public.set_research_question(text) to authenticated;
grant execute on function public.set_draft_url(text) to authenticated;
grant execute on function public.set_share_progress(boolean) to authenticated;
grant execute on function public.set_advisor_opt_in(boolean, text) to authenticated;
grant execute on function public.get_leaderboard() to authenticated;
grant execute on function public.get_advisors() to authenticated;
grant execute on function public.request_advisor(uuid, text) to authenticated;
grant execute on function public.get_my_advisor_requests() to authenticated;
grant execute on function public.get_advisor_inbox() to authenticated;
grant execute on function public.respond_advisor_request(uuid, text) to authenticated;
grant execute on function public.get_advisor_messages(uuid) to authenticated;
grant execute on function public.send_advisor_message(uuid, text) to authenticated;
