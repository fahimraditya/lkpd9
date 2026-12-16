-- Leaderboard rankings beyond raw progress:
--   Advisor terbaik  -> most distinct students helped (accepted requests)
--   Paling rajin     -> most progress events in the last 30 days
-- Both keep the existing privacy gates (selected advisors / opted-in sharing).

create or replace function public.get_top_advisors(p_subject text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_uid();

  return coalesce(
    (
      select jsonb_agg(row_json order by helped desc, overall desc, display_name)
      from (
        select
          jsonb_build_object(
            'display_name', coalesce(p.display_name, ''),
            'advisor_subject', p.advisor_subject,
            'subject', p.advisor_subject,
            'bio', p.advisor_bio,
            'overall', coalesce((private.workspace_progress(w.id) ->> 'overall')::integer, 0),
            'students_helped', (
              select count(distinct r.mentee_id)
              from private.advisor_requests r
              where r.advisor_id = p.user_id and r.status = 'accepted'
            )
          ) as row_json,
          (
            select count(distinct r.mentee_id)
            from private.advisor_requests r
            where r.advisor_id = p.user_id and r.status = 'accepted'
          ) as helped,
          coalesce((private.workspace_progress(w.id) ->> 'overall')::integer, 0) as overall,
          coalesce(p.display_name, '') as display_name
        from private.profiles p
        join auth.users u on u.id = p.user_id
        join private.advisor_allowlist al
          on al.email = pg_catalog.lower(coalesce(u.email, ''))
        left join private.workspaces w on w.owner_id = p.user_id
        where p.is_advisor = true
          and (p_subject is null or p_subject = '' or p.advisor_subject = p_subject)
      ) rows
    ),
    '[]'::jsonb
  );
end;
$$;

create or replace function public.get_active_users(p_subject text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_uid();

  return coalesce(
    (
      select jsonb_agg(row_json order by events_30d desc, overall desc, display_name)
      from (
        select
          jsonb_build_object(
            'display_name', coalesce(p.display_name, ''),
            'subject', w.subject,
            'subjects', w.subjects,
            'overall', (private.workspace_progress(w.id) ->> 'overall')::integer,
            'active_events_30d', (
              select count(*)
              from private.progress_events e
              where e.workspace_id = w.id
                and e.created_at >= now() - interval '30 days'
            ),
            'completed_required', (private.workspace_progress(w.id) ->> 'completed_required')::integer,
            'total_required', (private.workspace_progress(w.id) ->> 'total_required')::integer,
            'updated_at', w.updated_at
          ) as row_json,
          (
            select count(*)
            from private.progress_events e
            where e.workspace_id = w.id
              and e.created_at >= now() - interval '30 days'
          ) as events_30d,
          (private.workspace_progress(w.id) ->> 'overall')::integer as overall,
          coalesce(p.display_name, '') as display_name
        from private.profiles p
        join private.workspaces w on w.owner_id = p.user_id
        where p.share_progress = true
          and (
            p_subject is null or p_subject = ''
            or p_subject = any (w.subjects)
          )
      ) rows
    ),
    '[]'::jsonb
  );
end;
$$;

revoke all on function public.get_top_advisors(text) from public, anon;
revoke all on function public.get_active_users(text) from public, anon;
grant execute on function public.get_top_advisors(text) to authenticated;
grant execute on function public.get_active_users(text) to authenticated;
