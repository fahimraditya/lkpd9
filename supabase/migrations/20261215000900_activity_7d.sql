-- Own-workspace activity for the last 7 days (Asia/Jakarta calendar days),
-- zero-filled so the dashboard chart always has seven bars.

create or replace function public.get_activity_7d()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_workspace_id uuid;
  v_today date;
begin
  v_uid := private.require_uid();

  select w.id into v_workspace_id
  from private.workspaces w
  where w.owner_id = v_uid;

  if v_workspace_id is null then
    return '[]'::jsonb;
  end if;

  v_today := (now() at time zone 'Asia/Jakarta')::date;

  return coalesce(
    (
      select jsonb_agg(
        jsonb_build_object(
          'date', day_value::text,
          'count', day_count
        )
        order by day_value
      )
      from (
        select
          series.day::date as day_value,
          count(e.id)::integer as day_count
        from generate_series(
          v_today - 6,
          v_today,
          interval '1 day'
        ) as series(day)
        left join private.progress_events e
          on (e.created_at at time zone 'Asia/Jakarta')::date = series.day::date
          and e.workspace_id = v_workspace_id
        group by series.day
      ) days
    ),
    '[]'::jsonb
  );
end;
$$;

revoke all on function public.get_activity_7d() from public, anon;
grant execute on function public.get_activity_7d() to authenticated;
