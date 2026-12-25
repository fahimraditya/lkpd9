-- AI Assistant: per-user chat history, daily quota backing counts, and the
-- RPCs used by the ai-chat Edge Function and the web client. Every RPC is
-- scoped to auth.uid(), so users only ever read or clear their own messages.

create table if not exists private.ai_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 8000),
  created_at timestamptz not null default now()
);

create index if not exists ai_messages_user_created_idx
  on private.ai_messages (user_id, created_at desc);

create or replace function public.get_ai_messages(p_limit int default 50)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(row_to_json(m) order by m.created_at), '[]'::jsonb)
  from (
    select m.id, m.role, m.content, m.created_at
    from private.ai_messages m
    where m.user_id = private.require_uid()
    order by m.created_at desc
    limit least(greatest(coalesce(p_limit, 50), 1), 100)
  ) m;
$$;

create or replace function public.get_ai_usage_today()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from private.ai_messages m
  where m.user_id = private.require_uid()
    and m.role = 'user'
    and m.created_at >= (
      date_trunc('day', now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta'
    );
$$;

create or replace function public.record_ai_exchange(
  p_user_content text,
  p_assistant_content text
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
begin
  v_uid := private.require_uid();
  v_user := pg_catalog.btrim(coalesce(p_user_content, ''));
  v_assistant := pg_catalog.btrim(coalesce(p_assistant_content, ''));

  if v_user = '' or char_length(v_user) > 2000 then
    raise exception 'Pesan harus 1 sampai 2000 karakter.' using errcode = '22023';
  end if;

  if v_assistant = '' or char_length(v_assistant) > 8000 then
    raise exception 'Balasan AI harus 1 sampai 8000 karakter.' using errcode = '22023';
  end if;

  insert into private.ai_messages (user_id, role, content)
  values (v_uid, 'user', v_user), (v_uid, 'assistant', v_assistant);

  return jsonb_build_object('ok', true);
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
  delete from private.ai_messages where user_id = v_uid;
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.get_ai_messages(int) from public, anon;
revoke all on function public.get_ai_usage_today() from public, anon;
revoke all on function public.record_ai_exchange(text, text) from public, anon;
revoke all on function public.clear_ai_messages() from public, anon;
grant execute on function public.get_ai_messages(int) to authenticated;
grant execute on function public.get_ai_usage_today() to authenticated;
grant execute on function public.record_ai_exchange(text, text) to authenticated;
grant execute on function public.clear_ai_messages() to authenticated;
