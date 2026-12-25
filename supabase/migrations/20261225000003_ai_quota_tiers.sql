-- Daily AI usage grouped by tier (Asia/Jakarta day) so the Edge Function can
-- enforce a tighter per-model cap while keeping the total daily quota.

create or replace function public.get_ai_usage_by_tier()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'total', count(*)::integer,
    'breeze', (count(*) filter (where m.tier = 'breeze'))::integer,
    'gale', (count(*) filter (where m.tier = 'gale'))::integer,
    'tempest', (count(*) filter (where m.tier = 'tempest'))::integer
  )
  from private.ai_messages m
  where m.user_id = private.require_uid()
    and m.role = 'user'
    and m.created_at >= (
      date_trunc('day', now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta'
    );
$$;

revoke all on function public.get_ai_usage_by_tier() from public, anon;
grant execute on function public.get_ai_usage_by_tier() to authenticated;
