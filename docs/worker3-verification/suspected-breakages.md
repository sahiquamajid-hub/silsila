# Suspected first-contact breakages — Worker 3, named in advance

Each item: what I suspect, why, and what evidence would confirm/refute it.
All UNVERIFIED until a real backend exists.

1. **Private-schema tables + security-definer RPCs.**
   Docs confirm migrations can create a `private` schema and that the Data
   API serves only `public`, but I have not run it. The migration also
   revokes from `anon`/`authenticated` roles whose exact names/permissions
   in Gen 3 I took from docs.
   Evidence: `aws amplifygen3 local migration apply` output, `db lint`
   output, and the direct-table section of the access matrix.

2. **Composite-type function argument.**
   `private.silsila_mehfil_json(private.mehfils)` takes a whole row type.
   Postgres allows it; Amplify's schema reload/lint may complain.
   Evidence: migration apply + lint; if it fails, rewrite to take `uuid`
   and re-select inside.

3. **RPC return shape through the SDK.**
   `createSilsilaClient` handles `data` being the jsonb object or a
   one-element array, because docs don't pin down the shape for a
   jsonb-returning function. If it's something else, calls return NETWORK.
   Evidence: log one real `backend.rpc('get_mehfil', ...)` response in preview.

4. **Request/response size and anon timeout.**
   Elder audio travels as base64 in JSON (≤512 KB -> ~683 KB). Docs I
   checked don't state a Data API body-size limit, and `anon` calls have a
   3-second statement timeout (PostgreSQL differences page). Encoding a
   512 KB bytea plus validation loops could approach it on a cold backend.
   Evidence: access-matrix elder tests with timing; a max-size clip
   create+get round trip on preview, including first call after idle.

5. **Built-ins assumed present.**
   `sha256()`, `gen_random_uuid()`, `pg_column_size()`, `ascii()` on
   multibyte text. All standard Postgres 17, but Amplify's managed
   Postgres has documented differences.
   Evidence: migration apply + a create with a non-ASCII player name.

6. **Auth-disabled config.**
   `backend.auth` with `emailAndPassword.enabled: false` should turn
   password sign-in off (auth block replaces defaults). The deploy-time
   config validator may still want other keys (appName is set; trusted
   origins rely on Amplify's own URLs being trusted).
   Evidence: first preview deploy config validation; confirm sign-up is
   refused and anon RPCs still work.

7. **amplify.jsonc build assumptions.**
   `npm ci`, `npm run build`, `output_directory: dist`, app name `silsila`
   are my assumptions about the repo Head integrates into. A missing
   lockfile or different output dir breaks the first deploy, and
   `local init`/`local backend add` will rewrite the file and drop
   `spa_fallback` (warned in-file).
   Evidence: Head's integration diff + first preview build log.

8. **Vite env inlining.**
   Browser code only gets `AMPLIFY_BACKEND_URL` /
   `AMPLIFY_BACKEND_PUBLISHABLE_KEY` if the framework inlines them
   (e.g. Vite `define`). If Head wires the client from env without that,
   the client gets undefined and every call fails.
   Evidence: preview page network tab / console; client constructed with
   explicit values is the safe path.

9. **Example mehfil has no creation path.**
   No RPC sets `is_example`, by design (anon must not). Seeding the
   labelled example needs Head via `seed.sql` (local only, per docs) or a
   direct db query on preview/production. If nobody owns this, first-time
   visitors get no example mehfil.
   Evidence: example row exists on preview, `isExample: true` via
   get_mehfil, delete returns generic NOT_FOUND (access matrix covers it
   when SILSILA_EXAMPLE_MEHFIL_ID is set).

10. **Migration ordering.**
    Filename `20261230120000_...` must sort after every migration already
    applied in the repo/environments, and an applied file must never be
    edited (checksum mismatch). If the repo already has later-timestamp
    migrations, rename before first apply.
    Evidence: `aws amplifygen3 migration list` on preview.

11. **Grid boundary rounding.**
    Client quantizes with `Math.round`, server allows ±2 ms around the
    half-matra grid, last slot t_ms=10666. A recorder producing 10667 or
    floating rounding at boundaries could be rejected VALIDATION.
    Evidence: real recorded layer from Worker 1/2 UI accepted end-to-end;
    phone/camera UNVERIFIED until Bjli tests.

12. **Elder container variants.**
    Magic-byte checks assume webm EBML, ogg `OggS`, mp4 `ftyp` at offset 4.
    Some browsers produce mp4 variants or webm with different first bytes;
    Safari recording support is UNVERIFIED.
    Evidence: record elder line on real Android + iPhone browsers, upload,
    play back. Ears UNVERIFIED until Bjli tests.

13. **Create circuit-breaker behaviour.**
    The hourly counter increments even for requests then refused with
    TRY_LATER, and the cap (200/hour) is a guess. A judging spike could
    hit it legitimately; a flood hits it first by design.
    Evidence: tune from preview/load expectations before launch; monitor
    `private.create_rate` after launch.

14. **Delete cooling-off as a delay attack.**
    Anyone with the link can trigger 5 failed deletes and delay the
    creator's legit delete by up to 15 minutes. Accepted trade-off, but
    UI copy should not promise instant delete.
    Evidence: access matrix wrong-token checks; product copy review.
