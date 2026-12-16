-- Lets the UI tell selected-but-not-yet-active advisor accounts apart from
-- ordinary students, so the Client area can explain itself instead of
-- silently looking like the student view.

create or replace function public.get_my_advisor_eligibility()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_is_advisor boolean;
  v_subject text;
begin
  v_uid := private.require_uid();

  select p.is_advisor, p.advisor_subject
  into v_is_advisor, v_subject
  from private.profiles p
  where p.user_id = v_uid;

  return jsonb_build_object(
    'allowlisted', private.advisor_allowlisted(v_uid),
    'is_advisor', coalesce(v_is_advisor, false),
    'advisor_subject', coalesce(v_subject, '')
  );
end;
$$;

revoke all on function public.get_my_advisor_eligibility() from public, anon;
grant execute on function public.get_my_advisor_eligibility() to authenticated;
