-- AI Assistant sessions: each conversation owns its messages so the sidebar
-- can switch between chats and the assistant only sees the active session.
-- Existing single-stream history is backfilled into one conversation per user.

create table if not exists private.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ai_conversations_user_updated_idx
  on private.ai_conversations (user_id, updated_at desc);

alter table private.ai_messages
  add column if not exists conversation_id uuid references private.ai_conversations(id) on delete cascade;

do $$
declare
  v_user uuid;
  v_title text;
  v_conversation uuid;
begin
  for v_user in
    select distinct user_id from private.ai_messages where conversation_id is null
  loop
    select nullif(left(pg_catalog.btrim(content), 64), '')
    into v_title
    from private.ai_messages
    where user_id = v_user and role = 'user'
    order by created_at asc, id asc
    limit 1;

    v_title := coalesce(v_title, 'Percakapan sebelumnya');

    insert into private.ai_conversations (user_id, title, created_at, updated_at)
    values (
      v_user,
      v_title,
      (select coalesce(min(created_at), now()) from private.ai_messages where user_id = v_user and conversation_id is null),
      (select coalesce(max(created_at), now()) from private.ai_messages where user_id = v_user and conversation_id is null)
    )
    returning id into v_conversation;

    update private.ai_messages
      set conversation_id = v_conversation
      where user_id = v_user and conversation_id is null;
  end loop;
end
$$;

alter table private.ai_messages alter column conversation_id set not null;

create index if not exists ai_messages_conversation_created_idx
  on private.ai_messages (conversation_id, created_at);

drop function if exists public.get_ai_messages(int);
drop function if exists public.record_ai_exchange(text, text, text, text, text);

create or replace function public.list_ai_conversations()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(row_to_json(c) order by c.updated_at desc), '[]'::jsonb)
  from (
    select
      c.id,
      c.title,
      c.created_at,
      c.updated_at,
      (select count(*)::integer from private.ai_messages m where m.conversation_id = c.id) as message_count
    from private.ai_conversations c
    where c.user_id = private.require_uid()
    order by c.updated_at desc
    limit 100
  ) c;
$$;

create or replace function public.get_ai_messages(
  p_conversation_id uuid,
  p_limit int default 50
)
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

  if not exists (
    select 1 from private.ai_conversations c
    where c.id = p_conversation_id and c.user_id = v_uid
  ) then
    raise exception 'Percakapan tidak ditemukan.' using errcode = 'P0002';
  end if;

  return (
    select coalesce(
      jsonb_agg(row_to_json(m) order by m.created_at, m.role desc),
      '[]'::jsonb
    )
    from (
      select m.id, m.conversation_id, m.role, m.content, m.created_at, m.tier, m.model, m.provider
      from private.ai_messages m
      where m.conversation_id = p_conversation_id and m.user_id = v_uid
      order by m.created_at desc, m.role desc
      limit least(greatest(coalesce(p_limit, 50), 1), 100)
    ) m
  );
end;
$$;

create or replace function public.record_ai_exchange(
  p_user_content text,
  p_assistant_content text,
  p_tier text default null,
  p_model text default null,
  p_provider text default null,
  p_conversation_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_user text;
  v_assistant text;
  v_tier text;
  v_model text;
  v_provider text;
  v_conversation uuid;
  v_title text;
  v_now timestamptz := clock_timestamp();
begin
  v_uid := private.require_uid();
  v_user := pg_catalog.btrim(coalesce(p_user_content, ''));
  v_assistant := pg_catalog.btrim(coalesce(p_assistant_content, ''));
  v_tier := nullif(pg_catalog.btrim(coalesce(p_tier, '')), '');
  v_model := nullif(pg_catalog.btrim(coalesce(p_model, '')), '');
  v_provider := nullif(pg_catalog.btrim(coalesce(p_provider, '')), '');

  if v_user = '' or char_length(v_user) > 2000 then
    raise exception 'Pesan harus 1 sampai 2000 karakter.' using errcode = '22023';
  end if;

  if v_assistant = '' or char_length(v_assistant) > 8000 then
    raise exception 'Balasan AI harus 1 sampai 8000 karakter.' using errcode = '22023';
  end if;

  if v_tier is not null and v_tier not in ('breeze', 'gale', 'tempest') then
    raise exception 'Tingkat AI tidak dikenal.' using errcode = '22023';
  end if;

  if v_provider is not null and v_provider not in ('google', 'cloudflare') then
    raise exception 'Provider AI tidak dikenal.' using errcode = '22023';
  end if;

  if v_model is not null and char_length(v_model) > 100 then
    raise exception 'Nama model AI terlalu panjang.' using errcode = '22023';
  end if;

  if p_conversation_id is null then
    v_title := left(v_user, 64);
    if char_length(v_user) > 64 then
      v_title := v_title || '…';
    end if;

    insert into private.ai_conversations (user_id, title, created_at, updated_at)
    values (v_uid, v_title, v_now, v_now)
    returning id into v_conversation;
  else
    select c.id, c.title
    into v_conversation, v_title
    from private.ai_conversations c
    where c.id = p_conversation_id and c.user_id = v_uid;

    if v_conversation is null then
      raise exception 'Percakapan tidak ditemukan.' using errcode = 'P0002';
    end if;
  end if;

  insert into private.ai_messages (
    user_id, conversation_id, role, content, created_at, tier, model, provider
  )
  values
    (v_uid, v_conversation, 'user', v_user, v_now, v_tier, v_model, v_provider),
    (v_uid, v_conversation, 'assistant', v_assistant, v_now + interval '1 millisecond', v_tier, v_model, v_provider);

  update private.ai_conversations
    set updated_at = v_now + interval '1 millisecond'
    where id = v_conversation;

  return jsonb_build_object(
    'ok', true,
    'conversation_id', v_conversation,
    'title', v_title
  );
end;
$$;

create or replace function public.rename_ai_conversation(p_id uuid, p_title text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_title text;
  v_row private.ai_conversations;
begin
  v_uid := private.require_uid();
  v_title := pg_catalog.btrim(regexp_replace(coalesce(p_title, ''), '\s+', ' ', 'g'));

  if v_title = '' or char_length(v_title) > 120 then
    raise exception 'Judul percakapan harus 1 sampai 120 karakter.' using errcode = '22023';
  end if;

  update private.ai_conversations
    set title = v_title
    where id = p_id and user_id = v_uid
    returning * into v_row;

  if not found then
    raise exception 'Percakapan tidak ditemukan.' using errcode = 'P0002';
  end if;

  return jsonb_build_object(
    'id', v_row.id,
    'title', v_row.title,
    'created_at', v_row.created_at,
    'updated_at', v_row.updated_at
  );
end;
$$;

create or replace function public.delete_ai_conversation(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_deleted uuid;
begin
  v_uid := private.require_uid();
  delete from private.ai_conversations
    where id = p_id and user_id = v_uid
    returning id into v_deleted;

  if v_deleted is null then
    raise exception 'Percakapan tidak ditemukan.' using errcode = 'P0002';
  end if;

  return true;
end;
$$;

create or replace function public.clear_ai_messages()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_deleted integer;
begin
  v_uid := private.require_uid();
  with removed as (
    delete from private.ai_messages where user_id = v_uid returning 1
  )
  select count(*)::integer into v_deleted from removed;
  delete from private.ai_conversations where user_id = v_uid;
  return v_deleted;
end;
$$;

revoke all on function public.list_ai_conversations() from public, anon;
revoke all on function public.get_ai_messages(uuid, int) from public, anon;
revoke all on function public.record_ai_exchange(text, text, text, text, text, uuid) from public, anon;
revoke all on function public.rename_ai_conversation(uuid, text) from public, anon;
revoke all on function public.delete_ai_conversation(uuid) from public, anon;
revoke all on function public.clear_ai_messages() from public, anon;

grant execute on function public.list_ai_conversations() to authenticated;
grant execute on function public.get_ai_messages(uuid, int) to authenticated;
grant execute on function public.record_ai_exchange(text, text, text, text, text, uuid) to authenticated;
grant execute on function public.rename_ai_conversation(uuid, text) to authenticated;
grant execute on function public.delete_ai_conversation(uuid) to authenticated;
grant execute on function public.clear_ai_messages() to authenticated;
