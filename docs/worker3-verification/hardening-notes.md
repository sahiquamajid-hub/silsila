# Hardening revision + example seed — Worker 3

Supersedes the earlier implementation zip. Same rules: files only, no
GitHub/push/installs/logins/secrets. Placeholders unchanged.

## Example mehfil seeding (new)
- `migrations/20261230120100_seed_example_mehfil.sql` — a migration rather
  than only `seed.sql`, because docs describe `seed.sql` as local-backend
  sample data, while a migration runs in every environment/branch, so
  preview and production each get one example. The same SQL is safe in
  `seed.sql` locally: every insert is idempotent.
- Fixed public ID `00000000-0000-4000-8000-000000000001`, complete with
  dholak (12 events), harmonium (8), taali (4, placeholder sound), labelled
  "Misaal — … (Example)", placeholder area. Playable through tihai/route
  playback from stored events like any complete mehfil.
- Undeletable/uneditable via public RPCs: delete refuses `is_example` with
  generic NOT_FOUND; status complete so add returns LAYER_TAKEN; no update
  path exists. Creator-token hash is of a non-token string, and the
  is_example check runs before any hash comparison.
- Idempotent: fixed ID + `on conflict do nothing` on mehfil and on
  (mehfil_id, role), fixed idempotency keys, plus a self-heal update.
  Running twice creates no duplicates.
- Frontend: `src/data/example.ts` exports `EXAMPLE_MEHFIL_ID` /
  `isExampleMehfil`. It is a public link ID, not a secret.
- Access matrix now defaults `SILSILA_EXAMPLE_MEHFIL_ID` to the seeded ID
  and checks example delete = generic NOT_FOUND, example still readable.

## Suspects split

### (a) Reduced in code now, with tests
2. Composite-type argument — `silsila_mehfil_json` now takes `uuid` and
   re-selects; no row-type argument anywhere.
3. SDK jsonb return shape — `parseRpcResult` accepts object / one-element
   array / JSON string / `{function_name: …}` wrappings; unit-tested.
4. Elder base64 size — elder audio removed from create/get payloads
   (metadata only); new `get_elder_audio` RPC + client method fetches it
   separately, so join/state responses stay small and the large payload is
   isolated. Create still uploads base64 (bytea design); size pre-checked
   client-side and length-checked server-side before decode.
8. Vite env inlining — `createSilsilaClientFromEnv` fails loudly with a
   clear message if build-time env values are missing.
11. Grid-boundary rounding — `quantizeToHalfMatra` clamps to the window
    (10667 -> 10666, within server ±2 ms tolerance); new `buildEvent`
    helper produces quantized t_ms + clamped raw_offset; unit-tested,
    including validation of the end-of-window event.
12. Elder container variants (partial) — content types are normalised
    (`audio/webm;codecs=opus` -> `audio/webm`) in client and SQL, stored
    normalised; unit-tested. Real-device recording still UNVERIFIED.
13. Circuit-breaker — refused creates no longer increment the counter
    (`... where creates < 200`, null return means TRY_LATER).
9. Example creation path — seeded above.

### (b) Only confirmable on a real backend (unchanged, UNVERIFIED)
1. Private-schema tables + security-definer RPCs, anon/authenticated roles.
5. Built-ins (`sha256`, `gen_random_uuid`, `pg_column_size`, `ascii`).
6. Auth-disabled `amplify.jsonc` config validation at deploy.
7. `amplify.jsonc` build assumptions vs the actual repo (Head integration).
10. Migration filename ordering vs already-applied migrations.
4/12 remainders: Data API body-size limits, anon 3-second timeout with a
   max-size elder clip, Safari/Android recording containers and playback.
14. Delete cooling-off delay attack — accepted trade-off; UI copy point.

## Tests actually run
- Node 24 test runner: 9/9 pass (previous 5 + grid boundary/buildEvent,
  content-type normalisation, RPC result shapes, example ID). Throwaway
  copy with `.js`->`.ts` import rewrites and an SDK stub for `client.ts`
  (SDK not installed here); delivered files unchanged by the harness.
- Seed events parsed out of the SQL and validated in Python: 3 blocks,
  role/sound allowlists, t_ms window, half-matra grid, sorted — all OK.
- `node --check` on the updated access matrix; secret scan clean;
  SQL paren/$$ balance checks.

## Not tested / UNVERIFIED
- SQL on real Postgres/Amplify, seed idempotency against a live DB,
  example playback/tihai in the real UI, elder round trip at max size,
  TypeScript against real SDK types, phone/camera/ears.
- If the first migration was already applied anywhere, these revisions
  must go in as a NEW migration, not edits (checksum rule). Worker 3 has
  no evidence it has been applied; Head to confirm at integration.
