-- Strict advisor selection: only email addresses the owner selects may
-- become advisors. Everyone else stays a normal student.
--
-- Owner usage (SQL editor, run as project owner):
--   insert into private.advisor_allowlist (email)
--   values ('guru@sekolah.sch.id')
--   on conflict (email) do nothing;
--
--   -- revoke:
--   delete from private.advisor_allowlist
--   where email = 'guru@sekolah.sch.id';

create table if not exists private.advisor_allowlist (
  email text primary key check (
    char_length(email) between 3 and 254
    and position('@' in email) > 1
    and email = pg_catalog.lower(pg_catalog.btrim(email))
  ),
  created_at timestamptz not null default now()
);

alter table private.advisor_allowlist enable row level security;

create or replace function private.advisor_allowlisted(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users u
    join private.advisor_allowlist a
      on a.email = pg_catalog.lower(coalesce(u.email, ''))
    where u.id = p_uid
  );
$$;

-- require_advisor now also demands the account be currently selected.
create or replace function private.require_advisor()
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_subject text;
begin
  v_uid := private.require_uid();

  select p.advisor_subject
  into v_subject
  from private.profiles p
  where p.user_id = v_uid and p.is_advisor = true;

  if v_subject is null or v_subject = '' then
    raise exception 'Hanya advisor dengan subject yang dapat melakukan ini.'
      using errcode = '42501';
  end if;

  if not private.advisor_allowlisted(v_uid) then
    raise exception 'Akun kamu belum terpilih menjadi advisor.'
      using errcode = '42501';
  end if;

  return v_subject;
end;
$$;

-- Turning advisor on requires a selection; turning it off never does.
create or replace function public.set_advisor_opt_in(
  p_enabled boolean,
  p_bio text,
  p_subject text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_bio text;
  v_subject text;
begin
  v_uid := private.require_uid();
  v_bio := pg_catalog.btrim(coalesce(p_bio, ''));
  v_subject := pg_catalog.btrim(coalesce(p_subject, ''));

  if char_length(v_bio) > 300 then
    raise exception 'Bio advisor maksimal 300 karakter.' using errcode = '22023';
  end if;

  if coalesce(p_enabled, false) then
    if v_subject = '' then
      raise exception 'Subject advisor wajib dipilih.' using errcode = '22023';
    end if;
    if char_length(v_subject) > 80 then
      raise exception 'Subject advisor maksimal 80 karakter.' using errcode = '22023';
    end if;
    if not private.advisor_allowlisted(v_uid) then
      raise exception 'Akun kamu belum terpilih menjadi advisor.'
        using errcode = '42501';
    end if;
  end if;

  update private.profiles
  set is_advisor = coalesce(p_enabled, false),
      advisor_bio = case when coalesce(p_enabled, false) then v_bio else '' end,
      advisor_subject = case when coalesce(p_enabled, false) then v_subject else '' end,
      updated_at = now()
  where user_id = v_uid;

  return private.state_json(v_uid);
end;
$$;

revoke all on function private.advisor_allowlisted(uuid) from public, anon, authenticated;
