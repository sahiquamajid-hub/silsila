# Migration re-run & ordering simulation — static (Worker 3)

Static proof only; live apply remains UNVERIFIED until activation.
Migrations: `20261230120000_create_silsila_mehfils.sql` (M1),
`20261230120100_seed_example_mehfil.sql` (M2).

## Apply once, in order (intended path)
- M1 creates schema, tables, helpers, 5 RPCs, grants. No dependency on
  pre-existing app objects beyond roles `anon`/`authenticated` existing
  (Gen 3 provides them — UNVERIFIED) and `gen_random_uuid`/`sha256`
  built-ins.
- M2 inserts example mehfil + 3 layers, self-heals status/version.
- Result: example complete and labelled, RPCs callable by anon only.

## Applied twice
- **M2 twice: safe by design.** Fixed example ID, unique
  (mehfil, role), fixed idempotency keys, `on conflict do nothing`,
  self-heal update idempotent. No duplicates, no error expected.
- **M1 twice: NOT safe, and not intended.** `create table` /
  `create function` without `if not exists` / `or replace` will error
  on second apply. That is the correct failure mode: migration runners
  track applied migrations and must never re-run M1. If a runner tries,
  it stops loudly instead of silently drifting schema. Do not "fix"
  this with `or replace` — it would mask real drift. Recovery from a
  partial M1 apply: inspect what exists, fix forward with a new
  migration; never hand-edit an applied file.
- Seed-as-seed.sql locally: same SQL is safe there too (idempotent).

## Applied out of order (M2 before M1)
- M2 fails immediately: `private.mehfils` / `private.layers` do not
  exist. No partial state created (single statement fails first),
  nothing to clean up. Apply M1, then M2. Timestamp ordering in the
  runner prevents this; dry-run script checks filename order.

## Rollback interaction
- Amplify rollback does not undo migrations. M1+M2 are additive, so
  older frontend code runs safely against this schema. Future
  migrations: expand first, contract later, backward-compatible only.
- Example seed in production: intended (labelled, undeletable,
  uneditable via RPCs). Removing it later needs a new migration and a
  Head decision — bundled `EXAMPLE_MEHFIL` fallback would then be the
  only example, and contract/audit must change together.

## What only a live database can prove (UNVERIFIED)
Runner ordering/checksum behaviour, role existence, private-schema
visibility to Data API, security-definer + RLS interaction, `db lint`,
partial-apply transactionality, seed idempotency against real data.
