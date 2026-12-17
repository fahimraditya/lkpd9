-- Client applications: a student applies to an advisor with the topic/RQ
-- they want guidance on, stored alongside the existing request message.

alter table private.advisor_requests
  add column if not exists topic text check (
    topic is null or char_length(pg_catalog.btrim(topic)) between 1 and 200
  );

drop function if exists public.request_advisor(uuid, text);

create function public.request_advisor(
  p_advisor_id uuid,
  p_message text,
  p_topic text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_message text;
  v_topic text;
  v_request_id uuid;
begin
  v_uid := private.require_uid();
  v_message := pg_catalog.btrim(coalesce(p_message, ''));
  v_topic := nullif(pg_catalog.btrim(coalesce(p_topic, '')), '');

  if v_message = '' then
    raise exception 'Pesan wajib diisi.' using errcode = '22023';
  end if;

  if char_length(v_message) > 1000 then
    raise exception 'Pesan maksimal 1000 karakter.' using errcode = '22023';
  end if;

  if v_topic is not null and char_length(v_topic) > 200 then
    raise exception 'Topik maksimal 200 karakter.' using errcode = '22023';
  end if;

  if not exists (
    select 1 from private.profiles where user_id = p_advisor_id and is_advisor = true
  ) then
    raise exception 'Advisor tidak ditemukan.' using errcode = 'P0002';
  end if;

  if p_advisor_id = v_uid then
    raise exception 'Tidak bisa meminta feedback ke diri sendiri.' using errcode = '22023';
  end if;

  insert into private.advisor_requests (mentee_id, advisor_id, message, topic)
  values (v_uid, p_advisor_id, v_message, v_topic)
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
        'topic', r.topic,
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
        'topic', r.topic,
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

revoke all on function public.request_advisor(uuid, text, text) from public, anon;
grant execute on function public.request_advisor(uuid, text, text) to authenticated;
