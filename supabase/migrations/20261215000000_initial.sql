-- LKPD9: open Google accounts, real-name onboarding, private IA workspace.
-- Base tables live in the private schema. The browser can only call the
-- allowlisted functions at the end of this file.

create schema if not exists private;

create table private.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_length
    check (display_name is null or char_length(display_name) between 2 and 60)
);

create table private.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  title text not null default 'Rencana IA saya',
  subject text not null default 'Belum diatur',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table private.framework_sections (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references private.workspaces(id) on delete cascade,
  position integer not null,
  title text not null,
  description text not null default '',
  is_core boolean not null default true,
  unique (workspace_id, position)
);

create table private.framework_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references private.workspaces(id) on delete cascade,
  section_id uuid not null references private.framework_sections(id) on delete cascade,
  item_key text not null,
  position integer not null,
  title text not null,
  content text not null default '',
  status text not null default 'todo'
    check (status in ('todo', 'in_progress', 'done')),
  is_required boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (workspace_id, item_key),
  unique (section_id, position)
);

create table private.sources (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references private.workspaces(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  author text not null default '' check (char_length(author) <= 160),
  year integer check (year is null or year between 1000 and 2100),
  kind text not null default 'other'
    check (kind in ('book', 'article', 'journal', 'web', 'other')),
  status text not null default 'to_read'
    check (status in ('to_read', 'reading', 'read')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table private.milestones (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references private.workspaces(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  due_on date,
  status text not null default 'pending'
    check (status in ('pending', 'done')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table private.progress_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references private.workspaces(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  summary text not null check (char_length(summary) between 1 and 300),
  created_at timestamptz not null default now()
);

create index framework_sections_workspace_idx
  on private.framework_sections (workspace_id, position);
create index framework_items_workspace_idx
  on private.framework_items (workspace_id);
create index framework_items_section_idx
  on private.framework_items (section_id, position);
create index sources_workspace_idx
  on private.sources (workspace_id, created_at);
create index milestones_workspace_idx
  on private.milestones (workspace_id, status, due_on);
create index progress_events_workspace_idx
  on private.progress_events (workspace_id, created_at desc);

-- Second wall: no table policies exist, so every role is denied unless a
-- database owner function explicitly allows the action.
alter table private.profiles enable row level security;
alter table private.workspaces enable row level security;
alter table private.framework_sections enable row level security;
alter table private.framework_items enable row level security;
alter table private.sources enable row level security;
alter table private.milestones enable row level security;
alter table private.progress_events enable row level security;

-- Internal helpers -----------------------------------------------------------

create function private.require_uid()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;
  return v_uid;
end;
$$;

create function private.normalize_name(p_name text)
returns text
language sql
immutable
security definer
set search_path = ''
as $$
  select pg_catalog.regexp_replace(
    pg_catalog.btrim(coalesce(p_name, '')),
    '[[:space:]]+',
    ' ',
    'g'
  );
$$;

create function private.validate_display_name(p_name text)
returns text
language plpgsql
immutable
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  v_name := private.normalize_name(p_name);

  if v_name = '' then
    raise exception 'Nama asli wajib diisi.' using errcode = '22023';
  end if;

  if char_length(v_name) < 2 or char_length(v_name) > 60 then
    raise exception 'Nama asli harus 2 sampai 60 huruf.' using errcode = '22023';
  end if;

  if v_name !~ '^[A-Za-zÀ-ÖØ-öø-ÿĀ-ž.''’-]+( [A-Za-zÀ-ÖØ-öø-ÿĀ-ž.''’-]+)+$' then
    raise exception 'Gunakan nama asli minimal dua kata. Hanya huruf, spasi, titik, apostrof, atau tanda hubung.'
      using errcode = '22023';
  end if;

  return v_name;
end;
$$;

create function private.add_event(
  p_workspace_id uuid,
  p_actor_id uuid,
  p_event_type text,
  p_summary text
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into private.progress_events (workspace_id, actor_id, event_type, summary)
  values (p_workspace_id, p_actor_id, p_event_type, pg_catalog.left(p_summary, 300));
$$;

create function private.seed_workspace(p_workspace_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_section_id uuid;
begin
  -- 1. Research question
  insert into private.framework_sections (workspace_id, position, title, description)
  values (
    p_workspace_id,
    1,
    'Research question',
    'Pertanyaan utama yang ingin kamu jawab.'
  )
  returning id into v_section_id;

  insert into private.framework_items (workspace_id, section_id, item_key, position, title)
  values
    (p_workspace_id, v_section_id, 'research_question', 1, 'Research question'),
    (p_workspace_id, v_section_id, 'topic_reason', 2, 'Alasan memilih topik');

  -- 2. Kerangka argumen
  insert into private.framework_sections (workspace_id, position, title, description)
  values (
    p_workspace_id,
    2,
    'Kerangka argumen',
    'Susunan gagasan yang membangun jawabanmu.'
  )
  returning id into v_section_id;

  insert into private.framework_items (workspace_id, section_id, item_key, position, title)
  values
    (p_workspace_id, v_section_id, 'main_argument', 1, 'Argumen utama'),
    (p_workspace_id, v_section_id, 'supporting_evidence', 2, 'Bukti pendukung'),
    (p_workspace_id, v_section_id, 'counterpoint', 3, 'Sudut pandang lain');

  -- 3. Metodologi
  insert into private.framework_sections (workspace_id, position, title, description)
  values (
    p_workspace_id,
    3,
    'Metodologi',
    'Cara kamu mengumpulkan dan menganalisis data.'
  )
  returning id into v_section_id;

  insert into private.framework_items (workspace_id, section_id, item_key, position, title)
  values
    (p_workspace_id, v_section_id, 'data_collection', 1, 'Rancangan pengumpulan data'),
    (p_workspace_id, v_section_id, 'data_analysis', 2, 'Rencana analisis');

  -- 4. Batas dan etika
  insert into private.framework_sections (workspace_id, position, title, description)
  values (
    p_workspace_id,
    4,
    'Batas dan etika',
    'Hal yang perlu dijaga dan batas penelitianmu.'
  )
  returning id into v_section_id;

  insert into private.framework_items (workspace_id, section_id, item_key, position, title)
  values
    (p_workspace_id, v_section_id, 'ethics', 1, 'Pertimbangan etika'),
    (p_workspace_id, v_section_id, 'scope', 2, 'Batas penelitian');
end;
$$;

create function private.workspace_json(p_uid uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ws private.workspaces%rowtype;
  v_sections jsonb;
  v_sources jsonb;
  v_milestones jsonb;
  v_events jsonb;
  v_total integer;
  v_done integer;
  v_sources_read integer;
  v_source_target constant integer := 5;
  v_framework_percent integer;
  v_sources_percent integer;
  v_overall integer;
  v_stage text;
  v_stage_section_id uuid;
  v_research_question text;
  v_next jsonb;
  v_nearest jsonb;
  v_item record;
  v_milestone record;
begin
  select * into v_ws
  from private.workspaces
  where owner_id = p_uid;

  if not found then
    return null;
  end if;

  select
    count(*) filter (where is_required),
    count(*) filter (where is_required and status = 'done')
  into v_total, v_done
  from private.framework_items
  where workspace_id = v_ws.id;

  select count(*)
  into v_sources_read
  from private.sources
  where workspace_id = v_ws.id and status = 'read';

  v_framework_percent := pg_catalog.round(100.0 * v_done / greatest(v_total, 1))::integer;
  v_sources_percent := least(
    100,
    pg_catalog.round(100.0 * least(v_sources_read, v_source_target) / v_source_target)::integer
  );
  v_overall := pg_catalog.round(
    0.7 * v_framework_percent + 0.3 * v_sources_percent
  )::integer;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'position', s.position,
        'title', s.title,
        'description', s.description,
        'is_core', s.is_core,
        'items', coalesce(
          (
            select jsonb_agg(
              jsonb_build_object(
                'id', i.id,
                'section_id', i.section_id,
                'item_key', i.item_key,
                'position', i.position,
                'title', i.title,
                'content', i.content,
                'status', i.status,
                'is_required', i.is_required,
                'updated_at', i.updated_at
              )
              order by i.position
            )
            from private.framework_items i
            where i.section_id = s.id
          ),
          '[]'::jsonb
        )
      )
      order by s.position
    ),
    '[]'::jsonb
  )
  into v_sections
  from private.framework_sections s
  where s.workspace_id = v_ws.id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', src.id,
        'title', src.title,
        'author', src.author,
        'year', src.year,
        'kind', src.kind,
        'status', src.status,
        'created_at', src.created_at
      )
      order by src.created_at, src.id
    ),
    '[]'::jsonb
  )
  into v_sources
  from private.sources src
  where src.workspace_id = v_ws.id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', m.id,
        'title', m.title,
        'due_on', m.due_on,
        'status', m.status,
        'completed_at', m.completed_at,
        'created_at', m.created_at
      )
      order by (m.status = 'done'), m.due_on nulls last, m.created_at
    ),
    '[]'::jsonb
  )
  into v_milestones
  from private.milestones m
  where m.workspace_id = v_ws.id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', recent.id,
        'event_type', recent.event_type,
        'summary', recent.summary,
        'created_at', recent.created_at
      )
      order by recent.created_at desc
    ),
    '[]'::jsonb
  )
  into v_events
  from (
    select e.id, e.event_type, e.summary, e.created_at
    from private.progress_events e
    where e.workspace_id = v_ws.id
    order by e.created_at desc
    limit 20
  ) recent;

  select s.id, s.title
  into v_stage_section_id, v_stage
  from private.framework_sections s
  where s.workspace_id = v_ws.id
    and exists (
      select 1
      from private.framework_items i
      where i.section_id = s.id and i.is_required and i.status <> 'done'
    )
  order by s.position
  limit 1;

  if v_stage is null then
    v_stage := 'Semua bagian selesai';
  end if;

  select coalesce(
    (select content from private.framework_items
     where workspace_id = v_ws.id and item_key = 'research_question'),
    ''
  )
  into v_research_question;

  -- Next action: an in-progress item first, then the first unfinished item.
  select i.id, i.title, i.status, i.section_id, s.title as section_title
  into v_item
  from private.framework_items i
  join private.framework_sections s on s.id = i.section_id
  where i.workspace_id = v_ws.id
    and i.is_required
    and i.status in ('in_progress', 'todo')
  order by (i.status = 'todo'), s.position, i.position
  limit 1;

  if found then
    if v_item.status = 'in_progress' then
      v_next := jsonb_build_object(
        'kind', 'item',
        'title', 'Lanjutkan ' || lower(v_item.title) || '.',
        'copy', 'Bagian ini sedang kamu kerjakan. Simpan sampai selesai sebelum lanjut ke bagian berikutnya.',
        'cta_label', 'Buka kerangka',
        'href', '#/my-ia/kerangka/' || v_item.section_id::text
      );
    else
      v_next := jsonb_build_object(
        'kind', 'item',
        'title', case
          when v_done = 0 then 'Mulai dengan ' || lower(v_item.title) || '.'
          else 'Lanjutkan ke ' || lower(v_item.title) || '.'
        end,
        'copy', case
          when v_done = 0 and v_sources_read = 0 then
            'Kerangka dasar sudah siap. Mulai dari bagian pertama untuk membangun progresmu.'
          else
            'Bagian ini belum selesai. Lanjutkan setelah bagian sebelumnya beres.'
        end,
        'cta_label', 'Buka kerangka',
        'href', '#/my-ia/kerangka/' || v_item.section_id::text
      );
    end if;
  else
    select m.id, m.title, m.due_on
    into v_milestone
    from private.milestones m
    where m.workspace_id = v_ws.id and m.status = 'pending'
    order by m.due_on nulls last, m.created_at
    limit 1;

    if found then
      v_next := jsonb_build_object(
        'kind', 'milestone',
        'title', 'Siapkan ' || lower(v_milestone.title) || '.',
        'copy', 'Semua bagian kerangka sudah selesai. Berikutnya, selesaikan milestone ini.',
        'cta_label', 'Buka milestone',
        'href', '#/my-ia/milestone'
      );
    else
      v_next := jsonb_build_object(
        'kind', 'review',
        'title', 'Tinjau kembali IA kamu.',
        'copy', 'Semua bagian kerangka sudah selesai. Periksa kembali jawabanmu sebelum lanjut ke tahap berikutnya.',
        'cta_label', 'Buka ringkasan',
        'href', '#/my-ia/ringkasan'
      );
    end if;
  end if;

  select jsonb_build_object(
    'id', m.id,
    'title', m.title,
    'due_on', m.due_on
  )
  into v_nearest
  from private.milestones m
  where m.workspace_id = v_ws.id
    and m.status = 'pending'
    and m.due_on is not null
  order by m.due_on, m.created_at
  limit 1;

  return jsonb_build_object(
    'id', v_ws.id,
    'title', v_ws.title,
    'subject', v_ws.subject,
    'created_at', v_ws.created_at,
    'updated_at', v_ws.updated_at,
    'research_question', v_research_question,
    'stage', v_stage,
    'stage_section_id', v_stage_section_id,
    'progress', jsonb_build_object(
      'overall', v_overall,
      'framework_percent', v_framework_percent,
      'sources_percent', v_sources_percent,
      'sources_read', v_sources_read,
      'source_target', v_source_target,
      'completed_required', v_done,
      'total_required', v_total
    ),
    'next_action', v_next,
    'nearest_deadline', v_nearest,
    'sections', v_sections,
    'sources', v_sources,
    'milestones', v_milestones,
    'events', v_events
  );
end;
$$;

create function private.state_json(p_uid uuid)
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
begin
  select u.raw_user_meta_data
  into v_meta
  from auth.users u
  where u.id = p_uid;

  if not found then
    raise exception 'Akun tidak ditemukan.' using errcode = 'P0002';
  end if;

  select p.display_name, p.onboarding_completed_at
  into v_name, v_completed_at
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
      'onboarding_completed', v_completed_at is not null
    ),
    'workspace', case
      when v_completed_at is not null then private.workspace_json(p_uid)
      else null
    end
  );
end;
$$;

-- Public functions. These are the only entry points for the browser. ---------

create function public.get_my_state()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
begin
  v_uid := private.require_uid();
  return private.state_json(v_uid);
end;
$$;

create function public.complete_onboarding(p_display_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_name text;
  v_new_workspace_id uuid;
begin
  v_uid := private.require_uid();
  v_name := private.validate_display_name(p_display_name);

  -- Serialise first-time setup for one account.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_uid::text, 0)
  );

  insert into private.profiles (user_id, display_name, onboarding_completed_at)
  values (v_uid, v_name, now())
  on conflict (user_id) do update
    set display_name = excluded.display_name,
        onboarding_completed_at = coalesce(
          private.profiles.onboarding_completed_at,
          excluded.onboarding_completed_at
        ),
        updated_at = now();

  insert into private.workspaces (owner_id)
  values (v_uid)
  on conflict (owner_id) do nothing
  returning id into v_new_workspace_id;

  if v_new_workspace_id is not null then
    perform private.seed_workspace(v_new_workspace_id);
    perform private.add_event(
      v_new_workspace_id,
      v_uid,
      'workspace_created',
      'Ruang IA dibuat'
    );
  end if;

  return private.state_json(v_uid);
end;
$$;

create function public.update_item(
  p_item_id uuid,
  p_content text,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_item record;
  v_content text;
  v_summary text;
begin
  v_uid := private.require_uid();

  select i.id, i.title, i.status, i.content, i.workspace_id
  into v_item
  from private.framework_items i
  join private.workspaces w on w.id = i.workspace_id
  where i.id = p_item_id and w.owner_id = v_uid
  for update of i;

  if not found then
    raise exception 'Bagian ini tidak ditemukan.' using errcode = 'P0002';
  end if;

  if p_status is null or p_status not in ('todo', 'in_progress', 'done') then
    raise exception 'Status bagian tidak dikenal.' using errcode = '22023';
  end if;

  v_content := pg_catalog.btrim(coalesce(p_content, ''));

  if char_length(v_content) > 6000 then
    raise exception 'Isian terlalu panjang. Maksimal 6000 karakter.' using errcode = '22023';
  end if;

  if p_status in ('in_progress', 'done') and v_content = '' then
    raise exception 'Isi bagian ini sebelum mengubah statusnya.' using errcode = '22023';
  end if;

  if v_item.content is distinct from v_content or v_item.status is distinct from p_status then
    update private.framework_items
    set content = v_content,
        status = p_status,
        updated_at = now()
    where id = v_item.id;

    update private.workspaces
    set updated_at = now()
    where id = v_item.workspace_id;

    if v_item.status is distinct from p_status then
      v_summary := case p_status
        when 'done' then 'Menandai ' || v_item.title || ' selesai'
        when 'in_progress' then 'Mulai mengerjakan ' || v_item.title
        else 'Membuka kembali ' || v_item.title
      end;
    else
      v_summary := 'Memperbarui ' || v_item.title;
    end if;

    perform private.add_event(
      v_item.workspace_id,
      v_uid,
      'item_updated',
      v_summary
    );
  end if;

  return private.state_json(v_uid);
end;
$$;

create function public.add_source(
  p_title text,
  p_author text,
  p_year integer,
  p_kind text,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_workspace_id uuid;
  v_title text;
  v_author text;
begin
  v_uid := private.require_uid();

  select id into v_workspace_id
  from private.workspaces
  where owner_id = v_uid;

  if v_workspace_id is null then
    raise exception 'Selesaikan pengisian nama terlebih dahulu.' using errcode = 'P0002';
  end if;

  v_title := pg_catalog.btrim(coalesce(p_title, ''));
  v_author := pg_catalog.btrim(coalesce(p_author, ''));

  if v_title = '' then
    raise exception 'Judul sumber wajib diisi.' using errcode = '22023';
  end if;

  if char_length(v_title) > 200 then
    raise exception 'Judul sumber maksimal 200 karakter.' using errcode = '22023';
  end if;

  if char_length(v_author) > 160 then
    raise exception 'Nama penulis maksimal 160 karakter.' using errcode = '22023';
  end if;

  if p_year is not null and (p_year < 1000 or p_year > 2100) then
    raise exception 'Tahun harus antara 1000 dan 2100.' using errcode = '22023';
  end if;

  if p_kind is null or p_kind not in ('book', 'article', 'journal', 'web', 'other') then
    raise exception 'Jenis sumber tidak dikenal.' using errcode = '22023';
  end if;

  if p_status is null or p_status not in ('to_read', 'reading', 'read') then
    raise exception 'Status sumber tidak dikenal.' using errcode = '22023';
  end if;

  insert into private.sources (workspace_id, title, author, year, kind, status)
  values (v_workspace_id, v_title, v_author, p_year, p_kind, p_status);

  update private.workspaces
  set updated_at = now()
  where id = v_workspace_id;

  perform private.add_event(
    v_workspace_id,
    v_uid,
    'source_added',
    'Menambahkan sumber: ' || v_title
  );

  return private.state_json(v_uid);
end;
$$;

create function public.set_source_status(
  p_source_id uuid,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_source record;
  v_label text;
begin
  v_uid := private.require_uid();

  select s.id, s.title, s.status, s.workspace_id
  into v_source
  from private.sources s
  join private.workspaces w on w.id = s.workspace_id
  where s.id = p_source_id and w.owner_id = v_uid
  for update of s;

  if not found then
    raise exception 'Sumber tidak ditemukan.' using errcode = 'P0002';
  end if;

  if p_status is null or p_status not in ('to_read', 'reading', 'read') then
    raise exception 'Status sumber tidak dikenal.' using errcode = '22023';
  end if;

  if v_source.status is distinct from p_status then
    update private.sources
    set status = p_status,
        updated_at = now()
    where id = v_source.id;

    update private.workspaces
    set updated_at = now()
    where id = v_source.workspace_id;

    v_label := case p_status
      when 'read' then 'sudah dibaca'
      when 'reading' then 'sedang dibaca'
      else 'belum dibaca'
    end;

    perform private.add_event(
      v_source.workspace_id,
      v_uid,
      'source_updated',
      'Sumber ' || v_source.title || ' ditandai ' || v_label
    );
  end if;

  return private.state_json(v_uid);
end;
$$;

create function public.delete_source(p_source_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_source record;
begin
  v_uid := private.require_uid();

  select s.id, s.title, s.workspace_id
  into v_source
  from private.sources s
  join private.workspaces w on w.id = s.workspace_id
  where s.id = p_source_id and w.owner_id = v_uid
  for update of s;

  if not found then
    raise exception 'Sumber tidak ditemukan.' using errcode = 'P0002';
  end if;

  delete from private.sources where id = v_source.id;

  update private.workspaces
  set updated_at = now()
  where id = v_source.workspace_id;

  perform private.add_event(
    v_source.workspace_id,
    v_uid,
    'source_deleted',
    'Menghapus sumber: ' || v_source.title
  );

  return private.state_json(v_uid);
end;
$$;

create function public.add_milestone(
  p_title text,
  p_due_on date
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_workspace_id uuid;
  v_title text;
begin
  v_uid := private.require_uid();

  select id into v_workspace_id
  from private.workspaces
  where owner_id = v_uid;

  if v_workspace_id is null then
    raise exception 'Selesaikan pengisian nama terlebih dahulu.' using errcode = 'P0002';
  end if;

  v_title := pg_catalog.btrim(coalesce(p_title, ''));

  if v_title = '' then
    raise exception 'Judul milestone wajib diisi.' using errcode = '22023';
  end if;

  if char_length(v_title) > 160 then
    raise exception 'Judul milestone maksimal 160 karakter.' using errcode = '22023';
  end if;

  insert into private.milestones (workspace_id, title, due_on)
  values (v_workspace_id, v_title, p_due_on);

  update private.workspaces
  set updated_at = now()
  where id = v_workspace_id;

  perform private.add_event(
    v_workspace_id,
    v_uid,
    'milestone_added',
    'Menambahkan milestone: ' || v_title
  );

  return private.state_json(v_uid);
end;
$$;

create function public.set_milestone_done(
  p_milestone_id uuid,
  p_done boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_milestone record;
  v_new_status text;
begin
  v_uid := private.require_uid();

  select m.id, m.title, m.status, m.workspace_id
  into v_milestone
  from private.milestones m
  join private.workspaces w on w.id = m.workspace_id
  where m.id = p_milestone_id and w.owner_id = v_uid
  for update of m;

  if not found then
    raise exception 'Milestone tidak ditemukan.' using errcode = 'P0002';
  end if;

  v_new_status := case when coalesce(p_done, false) then 'done' else 'pending' end;

  if v_milestone.status is distinct from v_new_status then
    update private.milestones
    set status = v_new_status,
        completed_at = case when v_new_status = 'done' then now() else null end,
        updated_at = now()
    where id = v_milestone.id;

    update private.workspaces
    set updated_at = now()
    where id = v_milestone.workspace_id;

    perform private.add_event(
      v_milestone.workspace_id,
      v_uid,
      'milestone_updated',
      case
        when v_new_status = 'done'
          then 'Menandai milestone ' || v_milestone.title || ' selesai'
        else 'Membuka kembali milestone ' || v_milestone.title
      end
    );
  end if;

  return private.state_json(v_uid);
end;
$$;

create function public.delete_milestone(p_milestone_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_milestone record;
begin
  v_uid := private.require_uid();

  select m.id, m.title, m.workspace_id
  into v_milestone
  from private.milestones m
  join private.workspaces w on w.id = m.workspace_id
  where m.id = p_milestone_id and w.owner_id = v_uid
  for update of m;

  if not found then
    raise exception 'Milestone tidak ditemukan.' using errcode = 'P0002';
  end if;

  delete from private.milestones where id = v_milestone.id;

  update private.workspaces
  set updated_at = now()
  where id = v_milestone.workspace_id;

  perform private.add_event(
    v_milestone.workspace_id,
    v_uid,
    'milestone_deleted',
    'Menghapus milestone: ' || v_milestone.title
  );

  return private.state_json(v_uid);
end;
$$;

-- Permissions ----------------------------------------------------------------

revoke all on schema private from public, anon, authenticated;
revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;

revoke all on function public.get_my_state() from public, anon;
revoke all on function public.complete_onboarding(text) from public, anon;
revoke all on function public.update_item(uuid, text, text) from public, anon;
revoke all on function public.add_source(text, text, integer, text, text) from public, anon;
revoke all on function public.set_source_status(uuid, text) from public, anon;
revoke all on function public.delete_source(uuid) from public, anon;
revoke all on function public.add_milestone(text, date) from public, anon;
revoke all on function public.set_milestone_done(uuid, boolean) from public, anon;
revoke all on function public.delete_milestone(uuid) from public, anon;

grant execute on function public.get_my_state() to authenticated;
grant execute on function public.complete_onboarding(text) to authenticated;
grant execute on function public.update_item(uuid, text, text) to authenticated;
grant execute on function public.add_source(text, text, integer, text, text) to authenticated;
grant execute on function public.set_source_status(uuid, text) to authenticated;
grant execute on function public.delete_source(uuid) to authenticated;
grant execute on function public.add_milestone(text, date) to authenticated;
grant execute on function public.set_milestone_done(uuid, boolean) to authenticated;
grant execute on function public.delete_milestone(uuid) to authenticated;
