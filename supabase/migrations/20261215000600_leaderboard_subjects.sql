-- Leaderboard rows now carry the student's chosen subjects.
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
        'subjects', w.subjects,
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
