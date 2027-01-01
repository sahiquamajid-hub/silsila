-- Silsila backend: mehfils + layers, RPC-only access for anon.
-- Worker 3. Design: silsila-worker3-backend-design.md (delivered to Head).
--
-- Access model (current official Amplify Gen 3 docs, checked 2026-12-30):
--   * Backend URL + publishable key are public; browser calls run as `anon`.
--     https://docs.aws.amazon.com/amplify/latest/userguide/backend-rls.html
--   * Data API serves only the `public` schema; functions are at /rest/rpc/<name>.
--     https://docs.aws.amazon.com/amplify/latest/userguide/backend-data-api.html
--   * security definer functions called by the app live in `public`, must set
--     search_path = '' and qualify every name; grant execute only to the role
--     that needs it.
--     https://docs.aws.amazon.com/amplify/latest/userguide/backend-data-api-rpc.html
-- So: tables in `private` with NO grants to anon/authenticated, RLS on, no
-- policies. The only anon surface is the six public RPCs below, each of which
-- validates everything and returns only what a link-holder may see.
--
-- Area labels: suggested list in src/data/constants.ts; reasonable
-- free-text labels also accepted (label only, never exact location).
-- Taali sound name: 'taali' (Head decision).
--
-- Rollback note: Amplify rollback does not undo migrations. Keep future
-- migrations backward-compatible (expand first, contract later).

create schema if not exists private;
revoke all on schema private from public;
revoke all on schema private from anon;
revoke all on schema private from authenticated;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table private.mehfils (
  id uuid primary key default gen_random_uuid(), -- also the unlisted link ID
  creator_token_hash bytea not null,             -- sha256(utf8(creator token))
  status text not null default 'collecting'
    check (status in ('collecting', 'complete', 'deleted')),
  version int not null default 1 check (version >= 1),
  is_example boolean not null default false,
  elder_audio bytea,                             -- only audio file in the system
  elder_content_type text,
  elder_duration_ms int,
  elder_bytes int,
  elder_idempotency_key uuid,
  create_idempotency_key uuid unique,           -- dedupes create retries
  failed_delete_attempts int not null default 0,
  last_failed_delete_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (elder_audio is null or octet_length(elder_audio) <= 524288), -- 512 KB
  check (elder_duration_ms is null or elder_duration_ms between 1 and 15000)
);

create table private.layers (
  id uuid primary key default gen_random_uuid(),
  mehfil_id uuid not null references private.mehfils (id) on delete cascade,
  position int not null check (position between 1 and 3),
  role text not null check (role in ('dholak', 'harmonium', 'taali')),
  player_token_hash bytea not null,              -- sha256(utf8(player secret))
  player_name text not null,
  area_label text not null,
  events jsonb not null,                         -- [{t_ms, role, sound, raw_offset_ms}]
  idempotency_key uuid not null,
  created_at timestamptz not null default now(),
  unique (mehfil_id, position),
  unique (mehfil_id, role),
  unique (mehfil_id, idempotency_key)
);

-- Global create circuit-breaker counter (Basic has no custom WAF rate limit;
-- see design report section 4). One row per UTC hour.
create table private.create_rate (
  hour timestamptz primary key,
  creates int not null default 0
);

alter table private.mehfils enable row level security;
alter table private.layers enable row level security;
alter table private.create_rate enable row level security;
revoke all on private.mehfils, private.layers, private.create_rate from public;
revoke all on private.mehfils, private.layers, private.create_rate from anon;
revoke all on private.mehfils, private.layers, private.create_rate from authenticated;

-- ---------------------------------------------------------------------------
-- Validation helpers (private schema: not served by the Data API)
-- Each returns an error code text, or null when valid.
-- ---------------------------------------------------------------------------

create function private.silsila_normalize_name(p_name text)
returns text
language sql
immutable
set search_path = ''
as $$
  select lower(regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g'))
$$;

create function private.silsila_validate_text(p_value text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_trimmed text := btrim(coalesce(p_value, ''));
  v_code int;
  i int;
begin
  if char_length(v_trimmed) < 1 or char_length(v_trimmed) > 40 then
    return 'VALIDATION';
  end if;
  for i in 1 .. char_length(v_trimmed) loop
    v_code := ascii(substr(v_trimmed, i, 1));
    -- control chars, DEL, bidi overrides/isolates
    if v_code < 32 or v_code = 127
       or v_code between 8234 and 8238
       or v_code between 8294 and 8297 then
      return 'VALIDATION';
    end if;
  end loop;
  return null;
end;
$$;

create function private.silsila_validate_layer(
  p_role text,
  p_player_name text,
  p_area_label text,
  p_events jsonb
)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_sounds text[];
  v_event jsonb;
  v_prev_t int := -1;
  v_t int;
  v_raw int;
  v_count int;
begin
  if p_role not in ('dholak', 'harmonium', 'taali') then
    return 'VALIDATION';
  end if;
  if private.silsila_validate_text(p_player_name) is not null then
    return 'VALIDATION';
  end if;
  -- Area is a label only, never exact location. Suggested Karachi labels
  -- live in src/data/constants.ts; reasonable free text is also accepted.
  if private.silsila_validate_text(p_area_label) is not null then
    return 'VALIDATION';
  end if;

  if p_events is null or jsonb_typeof(p_events) <> 'array' then
    return 'VALIDATION';
  end if;
  v_count := jsonb_array_length(p_events);
  if v_count < 1 or v_count > 64 then
    return 'VALIDATION';
  end if;
  if pg_column_size(p_events) > 16384 then
    return 'VALIDATION';
  end if;

  v_sounds := case p_role
    when 'dholak' then array['dha', 'ge', 'na']
    when 'harmonium' then array['sa', 're', 'ga', 'pa']
    when 'taali' then array['taali']
  end;

  for v_event in select value from jsonb_array_elements(p_events) loop
    if jsonb_typeof(v_event) <> 'object'
       or not (v_event ?& array['t_ms', 'role', 'sound', 'raw_offset_ms'])
       or (select count(*) from jsonb_object_keys(v_event)) <> 4 then
      return 'VALIDATION';
    end if;
    if v_event ->> 'role' is distinct from p_role
       or not (v_sounds @> array[v_event ->> 'sound']) then
      return 'VALIDATION';
    end if;
    -- Length-bounded so the ::int casts below can never overflow on
    -- hostile input (an overflow would raise instead of VALIDATION).
    if (v_event ->> 't_ms') !~ '^-?[0-9]{1,6}$'
       or (v_event ->> 'raw_offset_ms') !~ '^-?[0-9]{1,6}$' then
      return 'VALIDATION';
    end if;
    v_t := (v_event ->> 't_ms')::int;
    v_raw := (v_event ->> 'raw_offset_ms')::int;
    -- 90 BPM keherwa, 2 cycles = 10666.7 ms; half-matra grid = 333.3 ms.
    if v_t < 0 or v_t > 10666 or v_raw < -167 or v_raw > 167 then
      return 'VALIDATION';
    end if;
    if abs(v_t - round(v_t / 333.3333333) * 333.3333333) > 2 then
      return 'VALIDATION';
    end if;
    if v_t < v_prev_t then
      return 'VALIDATION';
    end if;
    v_prev_t := v_t;
  end loop;

  -- no duplicate (t_ms, sound)
  if exists (
    select 1
    from jsonb_array_elements(p_events) as e
    group by e ->> 't_ms', e ->> 'sound'
    having count(*) > 1
  ) then
    return 'VALIDATION';
  end if;

  return null;
end;
$$;

create function private.silsila_validate_elder(
  p_audio bytea,
  p_content_type text,
  p_duration_ms int
)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_type text := lower(btrim(split_part(coalesce(p_content_type, ''), ';', 1)));
begin
  if p_audio is null then
    if p_content_type is not null or p_duration_ms is not null then
      return 'VALIDATION';
    end if;
    return null;
  end if;
  if octet_length(p_audio) < 1 or octet_length(p_audio) > 524288 then
    return 'VALIDATION';
  end if;
  if p_duration_ms is null or p_duration_ms < 1 or p_duration_ms > 15000 then
    return 'VALIDATION';
  end if;
  -- Magic bytes must match the declared type. True duration cannot be
  -- verified in Postgres (UNVERIFIED); the byte cap is the enforceable bound.
  if v_type = 'audio/webm' then
    if substring(p_audio from 1 for 4) <> '\x1a45dfa3'::bytea then
      return 'VALIDATION';
    end if;
  elsif v_type = 'audio/ogg' then
    if substring(p_audio from 1 for 4) <> 'OggS'::bytea then
      return 'VALIDATION';
    end if;
  elsif v_type = 'audio/mp4' then
    if octet_length(p_audio) < 8
       or substring(p_audio from 5 for 4) <> 'ftyp'::bytea then
      return 'VALIDATION';
    end if;
  else
    return 'VALIDATION';
  end if;
  return null;
end;
$$;

create function private.silsila_missing_roles(p_mehfil_id uuid)
returns text[]
language sql
stable
set search_path = ''
as $$
  select coalesce(
    array_agg(r order by array_position(array['dholak','harmonium','taali'], r)),
    array[]::text[])
  from unnest(array['dholak', 'harmonium', 'taali']) as r
  where not exists (
    select 1 from private.layers l
    where l.mehfil_id = p_mehfil_id and l.role = r
  )
$$;

-- Elder audio is deliberately NOT in this payload: metadata only, so join /
-- playback-state responses stay small. Fetch audio via public.get_elder_audio.
create function private.silsila_mehfil_json(p_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'ok', true,
    'id', m.id,
    'status', m.status,
    'version', m.version,
    'isExample', m.is_example,
    'missingRoles', to_jsonb(private.silsila_missing_roles(m.id)),
    'elder', case when m.elder_audio is null then null else
      jsonb_build_object(
        'contentType', m.elder_content_type,
        'durationMs', m.elder_duration_ms,
        'bytes', m.elder_bytes
      ) end,
    'layers', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'position', l.position,
          'role', l.role,
          'playerName', l.player_name,
          'areaLabel', l.area_label,
          'events', l.events,
          'createdAt', l.created_at
        ) order by l.position
      )
      from private.layers l
      where l.mehfil_id = m.id
    ), '[]'::jsonb),
    'createdAt', m.created_at
  )
  from private.mehfils m
  where m.id = p_id
$$;

revoke all on function private.silsila_normalize_name(text) from public;
revoke all on function private.silsila_validate_text(text) from public;
revoke all on function private.silsila_validate_layer(text, text, text, jsonb) from public;
revoke all on function private.silsila_validate_elder(bytea, text, int) from public;
revoke all on function private.silsila_missing_roles(uuid) from public;
revoke all on function private.silsila_mehfil_json(uuid) from public;

-- ---------------------------------------------------------------------------
-- Public RPCs (the only anon surface). All return jsonb:
--   {ok: true, ...} or {ok: false, error: '<CODE>', ...}
-- Writing functions stay volatile (default) and are called with POST.
-- ---------------------------------------------------------------------------

create function public.create_mehfil(
  p_creator_token_hash text,       -- hex sha256(utf8(creator token)), 64 chars
  p_role text,
  p_player_name text,
  p_area_label text,
  p_events jsonb,
  p_player_secret text,            -- base64url, 43 chars (32 random bytes)
  p_idempotency_key uuid,
  p_elder_audio_base64 text default null,
  p_elder_content_type text default null,
  p_elder_duration_ms int default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_error text;
  v_elder bytea;
  v_mehfil private.mehfils;
  v_creates int;
begin
  if p_creator_token_hash is null or p_creator_token_hash !~ '^[0-9a-f]{64}$'
     or p_player_secret is null or p_player_secret !~ '^[A-Za-z0-9_-]{43}$'
     or p_idempotency_key is null then
    return jsonb_build_object('ok', false, 'error', 'VALIDATION');
  end if;

  v_error := private.silsila_validate_layer(p_role, p_player_name, p_area_label, p_events);
  if v_error is not null then
    return jsonb_build_object('ok', false, 'error', v_error);
  end if;

  if p_elder_audio_base64 is not null then
    if length(p_elder_audio_base64) > 700000 then -- >512 KB once decoded
      return jsonb_build_object('ok', false, 'error', 'VALIDATION');
    end if;
    begin
      v_elder := decode(p_elder_audio_base64, 'base64');
    exception when others then
      return jsonb_build_object('ok', false, 'error', 'VALIDATION');
    end;
  end if;
  v_error := private.silsila_validate_elder(v_elder, p_elder_content_type, p_elder_duration_ms);
  if v_error is not null then
    return jsonb_build_object('ok', false, 'error', v_error);
  end if;

  -- Idempotent create retry: same key + same creator token hash returns
  -- the existing mehfil (no twin, no create-budget burn). Same key with
  -- a different hash is rejected; keys are unguessable UUIDs.
  select * into v_mehfil from private.mehfils
  where create_idempotency_key = p_idempotency_key;
  if found then
    if v_mehfil.creator_token_hash = decode(p_creator_token_hash, 'hex')
       and v_mehfil.status <> 'deleted' then
      return private.silsila_mehfil_json(v_mehfil.id)
             || jsonb_build_object('duplicate', true);
    end if;
    return jsonb_build_object('ok', false, 'error', 'VALIDATION');
  end if;

  -- Create circuit-breaker: cap creates per UTC hour to protect plan
  -- allowances. Tune the cap with Head before launch.
  insert into private.create_rate (hour, creates)
  values (date_trunc('hour', now()), 1)
  on conflict (hour) do update
    set creates = private.create_rate.creates + 1
    where private.create_rate.creates < 200
  returning creates into v_creates;
  if v_creates is null then
    return jsonb_build_object('ok', false, 'error', 'TRY_LATER');
  end if;

  begin
    insert into private.mehfils (
      creator_token_hash, create_idempotency_key, elder_audio,
      elder_content_type, elder_duration_ms, elder_bytes
    ) values (
      decode(p_creator_token_hash, 'hex'), p_idempotency_key, v_elder,
      case when v_elder is null then null
           else lower(btrim(split_part(p_elder_content_type, ';', 1))) end,
      p_elder_duration_ms,
      case when v_elder is null then null else octet_length(v_elder) end
    )
    returning * into v_mehfil;
  exception when unique_violation then
    -- Concurrent same-key create won the race between check and insert.
    select * into v_mehfil from private.mehfils
    where create_idempotency_key = p_idempotency_key;
    if found
       and v_mehfil.creator_token_hash = decode(p_creator_token_hash, 'hex')
       and v_mehfil.status <> 'deleted' then
      return private.silsila_mehfil_json(v_mehfil.id)
             || jsonb_build_object('duplicate', true);
    end if;
    return jsonb_build_object('ok', false, 'error', 'VALIDATION');
  end;

  insert into private.layers (
    mehfil_id, position, role, player_token_hash,
    player_name, area_label, events, idempotency_key
  ) values (
    v_mehfil.id, 1, p_role,
    sha256(convert_to(p_player_secret, 'UTF8')),
    btrim(p_player_name), btrim(p_area_label), p_events, p_idempotency_key
  );

  return private.silsila_mehfil_json(v_mehfil.id);
end;
$$;

create function public.get_mehfil(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_mehfil private.mehfils;
begin
  if p_id is null then
    return jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  end if;
  select * into v_mehfil
  from private.mehfils
  where id = p_id and status <> 'deleted';
  if not found then
    -- Unknown and deleted IDs are indistinguishable.
    return jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  end if;
  return private.silsila_mehfil_json(v_mehfil.id);
end;
$$;

create function public.add_layer(
  p_id uuid,
  p_expected_version int,
  p_role text,
  p_player_name text,
  p_area_label text,
  p_events jsonb,
  p_player_secret text,
  p_idempotency_key uuid
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_error text;
  v_mehfil private.mehfils;
  v_latest private.layers;
  v_count int;
  v_player_hash bytea;
begin
  if p_id is null or p_expected_version is null
     or p_player_secret is null or p_player_secret !~ '^[A-Za-z0-9_-]{43}$'
     or p_idempotency_key is null then
    return jsonb_build_object('ok', false, 'error', 'VALIDATION');
  end if;
  v_error := private.silsila_validate_layer(p_role, p_player_name, p_area_label, p_events);
  if v_error is not null then
    return jsonb_build_object('ok', false, 'error', v_error);
  end if;
  v_player_hash := sha256(convert_to(p_player_secret, 'UTF8'));

  -- Row lock serialises concurrent adds: first committer wins.
  select * into v_mehfil from private.mehfils where id = p_id for update;
  if not found or v_mehfil.status = 'deleted' then
    return jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  end if;

  -- Idempotent retry of an already-accepted submit.
  if exists (
    select 1 from private.layers
    where mehfil_id = p_id and idempotency_key = p_idempotency_key
  ) then
    return private.silsila_mehfil_json(v_mehfil.id)
           || jsonb_build_object('duplicate', true);
  end if;

  if v_mehfil.status = 'complete' then
    return jsonb_build_object(
      'ok', false, 'error', 'LAYER_TAKEN',
      'version', v_mehfil.version,
      'missingRoles', to_jsonb(private.silsila_missing_roles(p_id))
    );
  end if;

  if exists (
    select 1 from private.layers where mehfil_id = p_id and role = p_role
  ) then
    return jsonb_build_object(
      'ok', false, 'error', 'LAYER_TAKEN',
      'version', v_mehfil.version,
      'missingRoles', to_jsonb(private.silsila_missing_roles(p_id))
    );
  end if;

  if p_expected_version <> v_mehfil.version then
    return jsonb_build_object(
      'ok', false, 'error', 'VERSION_CONFLICT',
      'version', v_mehfil.version,
      'missingRoles', to_jsonb(private.silsila_missing_roles(p_id))
    );
  end if;

  select * into v_latest
  from private.layers
  where mehfil_id = p_id
  order by position desc
  limit 1;
  if found and (
    v_latest.player_token_hash = v_player_hash
    or private.silsila_normalize_name(v_latest.player_name)
       = private.silsila_normalize_name(p_player_name)
  ) then
    return jsonb_build_object('ok', false, 'error', 'SAME_PLAYER');
  end if;

  select count(*) into v_count from private.layers where mehfil_id = p_id;

  insert into private.layers (
    mehfil_id, position, role, player_token_hash,
    player_name, area_label, events, idempotency_key
  ) values (
    p_id, v_count + 1, p_role, v_player_hash,
    btrim(p_player_name), btrim(p_area_label), p_events, p_idempotency_key
  );

  update private.mehfils
  set version = version + 1,
      status = case when v_count + 1 >= 3 then 'complete' else 'collecting' end,
      updated_at = now()
  where id = p_id
  returning * into v_mehfil;

  return private.silsila_mehfil_json(v_mehfil.id);
end;
$$;

create function public.delete_mehfil(
  p_id uuid,
  p_creator_token text             -- base64url, 43 chars (32 random bytes)
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_mehfil private.mehfils;
begin
  if p_id is null
     or p_creator_token is null or p_creator_token !~ '^[A-Za-z0-9_-]{43}$' then
    return jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  end if;

  select * into v_mehfil from private.mehfils where id = p_id for update;
  if not found or v_mehfil.status = 'deleted' or v_mehfil.is_example then
    -- Wrong token, unknown ID, deleted and example are indistinguishable.
    return jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  end if;

  if v_mehfil.failed_delete_attempts >= 5
     and v_mehfil.last_failed_delete_at > now() - interval '15 minutes' then
    return jsonb_build_object('ok', false, 'error', 'TRY_LATER');
  end if;
  if v_mehfil.failed_delete_attempts >= 5 then
    -- Window expired: reset, so repeated attacker failures cannot keep
    -- extending the lockout against the real creator indefinitely.
    update private.mehfils
    set failed_delete_attempts = 0, last_failed_delete_at = null
    where id = p_id;
  end if;

  if sha256(convert_to(p_creator_token, 'UTF8')) <> v_mehfil.creator_token_hash then
    update private.mehfils
    set failed_delete_attempts = failed_delete_attempts + 1,
        last_failed_delete_at = now()
    where id = p_id;
    return jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  end if;

  delete from private.layers where mehfil_id = p_id;
  update private.mehfils
  set status = 'deleted',
      elder_audio = null,
      elder_content_type = null,
      elder_duration_ms = null,
      elder_bytes = null,
      elder_idempotency_key = null,
      version = version + 1,
      updated_at = now(),
      deleted_at = now()
  where id = p_id;

  return jsonb_build_object('ok', true, 'id', p_id, 'status', 'deleted');
end;
$$;

create function public.get_elder_audio(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_mehfil private.mehfils;
begin
  if p_id is null then
    return jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  end if;
  select * into v_mehfil
  from private.mehfils
  where id = p_id and status <> 'deleted' and elder_audio is not null;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  end if;
  return jsonb_build_object(
    'ok', true,
    'id', v_mehfil.id,
    'contentType', v_mehfil.elder_content_type,
    'durationMs', v_mehfil.elder_duration_ms,
    'bytes', v_mehfil.elder_bytes,
    'audioBase64', encode(v_mehfil.elder_audio, 'base64')
  );
end;
$$;


-- Elder-after-create: creator attaches the elder line after the first
-- layer (UI records it then). Creator token required; generic NOT_FOUND
-- for unknown/deleted/example/wrong token. One elder per mehfil:
-- same idempotency key retry returns duplicate, second attach is
-- VALIDATION. Allowed while collecting or complete (garnish, never a
-- gate); version bumps so clients refresh elder metadata.
create function public.attach_elder(
  p_id uuid,
  p_creator_token text,
  p_elder_audio_base64 text,
  p_elder_content_type text,
  p_elder_duration_ms int,
  p_idempotency_key uuid
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_error text;
  v_elder bytea;
  v_mehfil private.mehfils;
begin
  if p_id is null or p_idempotency_key is null
     or p_creator_token is null
     or p_creator_token !~ '^[A-Za-z0-9_-]{43}$'
     or p_elder_audio_base64 is null
     or length(p_elder_audio_base64) > 700000 then
    return jsonb_build_object('ok', false, 'error', 'VALIDATION');
  end if;
  begin
    v_elder := decode(p_elder_audio_base64, 'base64');
  exception when others then
    return jsonb_build_object('ok', false, 'error', 'VALIDATION');
  end;
  v_error := private.silsila_validate_elder(
    v_elder, p_elder_content_type, p_elder_duration_ms);
  if v_error is not null then
    return jsonb_build_object('ok', false, 'error', v_error);
  end if;

  select * into v_mehfil from private.mehfils where id = p_id for update;
  if not found or v_mehfil.status = 'deleted' or v_mehfil.is_example
     or sha256(convert_to(p_creator_token, 'UTF8'))
        <> v_mehfil.creator_token_hash then
    return jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  end if;

  if v_mehfil.elder_audio is not null then
    if v_mehfil.elder_idempotency_key = p_idempotency_key then
      return private.silsila_mehfil_json(v_mehfil.id)
             || jsonb_build_object('duplicate', true);
    end if;
    return jsonb_build_object('ok', false, 'error', 'VALIDATION');
  end if;

  update private.mehfils
  set elder_audio = v_elder,
      elder_content_type =
        lower(btrim(split_part(p_elder_content_type, ';', 1))),
      elder_duration_ms = p_elder_duration_ms,
      elder_bytes = octet_length(v_elder),
      elder_idempotency_key = p_idempotency_key,
      version = version + 1,
      updated_at = now()
  where id = p_id;
  return private.silsila_mehfil_json(p_id);
end;
$$;

revoke all on function public.get_elder_audio(uuid) from public;
grant execute on function public.get_elder_audio(uuid) to anon;

revoke all on function public.create_mehfil(text, text, text, text, jsonb, text, uuid, text, text, int) from public;
revoke all on function public.get_mehfil(uuid) from public;
revoke all on function public.add_layer(uuid, int, text, text, text, jsonb, text, uuid) from public;
revoke all on function public.delete_mehfil(uuid, text) from public;

grant execute on function public.create_mehfil(text, text, text, text, jsonb, text, uuid, text, text, int) to anon;
grant execute on function public.get_mehfil(uuid) to anon;
grant execute on function public.add_layer(uuid, int, text, text, text, jsonb, text, uuid) to anon;
grant execute on function public.delete_mehfil(uuid, text) to anon;
revoke all on function public.attach_elder(uuid, text, text, text, int, uuid) from public;
grant execute on function public.attach_elder(uuid, text, text, text, int, uuid) to anon;
