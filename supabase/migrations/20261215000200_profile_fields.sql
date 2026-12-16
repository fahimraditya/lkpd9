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
begin
  select u.raw_user_meta_data
  into v_meta
  from auth.users u
  where u.id = p_uid;

  if not found then
    raise exception 'Akun tidak ditemukan.' using errcode = 'P0002';
  end if;

  select p.display_name, p.onboarding_completed_at, p.share_progress, p.is_advisor, p.advisor_bio
  into v_name, v_completed_at, v_share_progress, v_is_advisor, v_advisor_bio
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
      'advisor_bio', coalesce(v_advisor_bio, '')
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
