-- AI Assistant tiers: record which level, model, and provider answered each
-- exchange so the UI can label replies and future quotas can be set per tier.

alter table private.ai_messages
  add column if not exists tier text,
  add column if not exists model text,
  add column if not exists provider text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'private.ai_messages'::regclass
      and conname = 'ai_messages_tier_check'
  ) then
    alter table private.ai_messages
      add constraint ai_messages_tier_check
      check (tier is null or tier in ('breeze', 'gale', 'tempest'));
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'private.ai_messages'::regclass
      and conname = 'ai_messages_provider_check'
  ) then
    alter table private.ai_messages
      add constraint ai_messages_provider_check
      check (provider is null or provider in ('google', 'cloudflare'));
  end if;
end
$$;

create or replace function public.get_ai_messages(p_limit int default 50)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(row_to_json(m) order by m.created_at), '[]'::jsonb)
  from (
    select m.id, m.role, m.content, m.created_at, m.tier, m.model, m.provider
    from private.ai_messages m
    where m.user_id = private.require_uid()
    order by m.created_at desc
    limit least(greatest(coalesce(p_limit, 50), 1), 100)
  ) m;
$$;

drop function if exists public.record_ai_exchange(text, text);

create or replace function public.record_ai_exchange(
  p_user_content text,
  p_assistant_content text,
  p_tier text default null,
  p_model text default null,
  p_provider text default null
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

  insert into private.ai_messages (user_id, role, content, tier, model, provider)
  values
    (v_uid, 'user', v_user, v_tier, v_model, v_provider),
    (v_uid, 'assistant', v_assistant, v_tier, v_model, v_provider);

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.record_ai_exchange(text, text, text, text, text) from public, anon;
grant execute on function public.record_ai_exchange(text, text, text, text, text) to authenticated;
