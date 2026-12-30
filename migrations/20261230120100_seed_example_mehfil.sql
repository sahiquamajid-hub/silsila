-- Silsila example mehfil seed — Worker 3.
--
-- Why a migration, not only seed.sql: docs describe seed.sql as sample data
-- for the local backend. A migration runs on every environment/branch, so
-- preview and production each get exactly one labelled example mehfil.
-- https://docs.aws.amazon.com/amplify/latest/userguide/backend-local-workflow.html
-- If Head prefers seed.sql locally, this same SQL is safe to run there too:
-- every insert is idempotent (on conflict do nothing).
--
-- The example ID is a fixed, public, non-secret UUID. The frontend hard-codes
-- it (src/data/example.ts) to link first-time visitors to the example.
-- It is not a credential: get_mehfil is public-by-link by design, delete
-- refuses is_example rows with the generic NOT_FOUND, and the mehfil is
-- complete (3 layers) so add_layer returns LAYER_TAKEN. Earlier layers have
-- no update path at all. So it is undeletable and uneditable via public RPCs.
--
-- Idempotent: running this twice creates no duplicates (fixed ID, unique
-- mehfil+role, fixed idempotency keys, on conflict do nothing).
--
-- Example route: Saddar -> Lyari -> North Nazimabad, in layer order.
-- Taali sound 'taali' is Head's final value.

insert into private.mehfils (
  id, creator_token_hash, status, version, is_example
) values (
  '00000000-0000-4000-8000-000000000001',
  -- Not a usable token: delete_mehfil refuses is_example before comparing,
  -- and this string does not match the 43-char token format anyway.
  sha256(convert_to('silsila-example-not-a-token', 'UTF8')),
  'complete', 3, true
)
on conflict (id) do nothing;

-- Dholak: keherwa-flavoured pattern over 2 cycles, half-matra grid,
-- using only the allowed dholak sounds (dha/ge/na).
insert into private.layers (
  mehfil_id, position, role, player_token_hash,
  player_name, area_label, events, idempotency_key
) values (
  '00000000-0000-4000-8000-000000000001', 1, 'dholak',
  sha256(convert_to('silsila-example-player-dholak', 'UTF8')),
  'Misaal — Dholak (Example)', 'Saddar',
  '[
    {"t_ms":0,"role":"dholak","sound":"dha","raw_offset_ms":0},
    {"t_ms":667,"role":"dholak","sound":"ge","raw_offset_ms":0},
    {"t_ms":1333,"role":"dholak","sound":"na","raw_offset_ms":0},
    {"t_ms":2667,"role":"dholak","sound":"na","raw_offset_ms":0},
    {"t_ms":3333,"role":"dholak","sound":"dha","raw_offset_ms":0},
    {"t_ms":4000,"role":"dholak","sound":"ge","raw_offset_ms":0},
    {"t_ms":5333,"role":"dholak","sound":"dha","raw_offset_ms":0},
    {"t_ms":6000,"role":"dholak","sound":"ge","raw_offset_ms":0},
    {"t_ms":6667,"role":"dholak","sound":"na","raw_offset_ms":0},
    {"t_ms":8000,"role":"dholak","sound":"na","raw_offset_ms":0},
    {"t_ms":8667,"role":"dholak","sound":"dha","raw_offset_ms":0},
    {"t_ms":9333,"role":"dholak","sound":"ge","raw_offset_ms":0}
  ]'::jsonb,
  '00000000-0000-4000-8000-000000000101'
)
on conflict (mehfil_id, role) do nothing;

-- Harmonium: Sa Re Ga Pa answer, sparse so the taal stays clear.
insert into private.layers (
  mehfil_id, position, role, player_token_hash,
  player_name, area_label, events, idempotency_key
) values (
  '00000000-0000-4000-8000-000000000001', 2, 'harmonium',
  sha256(convert_to('silsila-example-player-harmonium', 'UTF8')),
  'Misaal — Harmonium (Example)', 'Lyari',
  '[
    {"t_ms":0,"role":"harmonium","sound":"sa","raw_offset_ms":0},
    {"t_ms":1333,"role":"harmonium","sound":"re","raw_offset_ms":0},
    {"t_ms":2667,"role":"harmonium","sound":"ga","raw_offset_ms":0},
    {"t_ms":4000,"role":"harmonium","sound":"pa","raw_offset_ms":0},
    {"t_ms":5333,"role":"harmonium","sound":"sa","raw_offset_ms":0},
    {"t_ms":6667,"role":"harmonium","sound":"re","raw_offset_ms":0},
    {"t_ms":8000,"role":"harmonium","sound":"ga","raw_offset_ms":0},
    {"t_ms":9333,"role":"harmonium","sound":"pa","raw_offset_ms":0}
  ]'::jsonb,
  '00000000-0000-4000-8000-000000000102'
)
on conflict (mehfil_id, role) do nothing;

-- Taali: sam and khali of each cycle.
insert into private.layers (
  mehfil_id, position, role, player_token_hash,
  player_name, area_label, events, idempotency_key
) values (
  '00000000-0000-4000-8000-000000000001', 3, 'taali',
  sha256(convert_to('silsila-example-player-taali', 'UTF8')),
  'Misaal — Taali (Example)', 'North Nazimabad',
  '[
    {"t_ms":0,"role":"taali","sound":"taali","raw_offset_ms":0},
    {"t_ms":2667,"role":"taali","sound":"taali","raw_offset_ms":0},
    {"t_ms":5333,"role":"taali","sound":"taali","raw_offset_ms":0},
    {"t_ms":8000,"role":"taali","sound":"taali","raw_offset_ms":0}
  ]'::jsonb,
  '00000000-0000-4000-8000-000000000103'
)
on conflict (mehfil_id, role) do nothing;

-- Self-heal status/version if a previous partial run left it collecting.
update private.mehfils
set status = 'complete', version = greatest(version, 3), updated_at = now()
where id = '00000000-0000-4000-8000-000000000001'
  and is_example
  and (select count(*) from private.layers
       where mehfil_id = '00000000-0000-4000-8000-000000000001') >= 3;
