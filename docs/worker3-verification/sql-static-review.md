# SQL static review — hostile pass (Worker 3)

Both migrations read line by line. Fixes applied as files (migrations
not yet applied anywhere, so editing them is still safe; once applied,
changes become new migrations only). Audit checks guard the fixes.
What only a live database can prove stays UNVERIFIED.

## Findings fixed
1. **Integer-overflow crash on hostile events.** `t_ms` regex allowed
   unbounded digits; `9999999999::int` would raise instead of returning
   `VALIDATION` — error leak / 500 on attacker input. Fixed: digit
   length bounded to 6 before cast. Audit-checked.
2. **Missing-roles order drift.** SQL ordered alphabetically
   (dholak, harmonium, taali happens to match today, but by accident);
   now explicit canonical order via `array_position`, matching client
   `ROLES` and mock. Audit-checked.
3. **Delete lockout could be extended forever.** Failed-delete counter
   never reset, so an attacker failing every 14 minutes could keep the
   real creator locked out indefinitely. Fixed: counter resets once the
   15-minute window expires. Audit-checked.
4. **Stale comment** said four RPCs; there are five. Fixed.

## Checked and sound (statically)
- Privileges: private schema/tables revoked from public/anon/
  authenticated; RLS on, no policies; exactly 5 `grant execute … to
  anon`, none to authenticated; private helpers revoked from public.
  Audit-checked counts.
- Every public function: `security definer` + `set search_path = ''`,
  all names schema-qualified. Helpers immutable/stable correctly;
  writers volatile. Audit-checked.
- Constraints: status/role/position checks, unique (mehfil, role),
  (mehfil, position), (mehfil, idempotency_key), elder byte/duration
  caps, FK cascade on layers.
- Race: row lock in `add_layer`/`delete_mehfil`, version check,
  idempotency check inside the lock. Create circuit-breaker atomic
  upsert; refused creates do not increment.
- Example protection: delete refuses `is_example` before token compare;
  complete status makes add return `LAYER_TAKEN`; seed idempotent
  (`on conflict do nothing`, self-heal update), re-run creates no dupes.
- Generic errors: unknown/deleted/wrong-token/example indistinguishable
  in delete; unknown/deleted indistinguishable in get.
- Elder: magic bytes per type, type normalisation, base64 length
  pre-check before decode, decode failure → `VALIDATION`.

## Residual / accepted / decision for Head
- **Create is not idempotent.** Client mints a fresh creator token +
  idempotency key per `createMehfil` call, so a network-timeout retry
  can create a second (orphan) mehfil and burn create budget. Frontend
  rule added to contract: disable double-submit, keep the returned ID.
  Stronger fix (pending-create cache) is a Head decision — complexity
  vs a rate-capped orphan.
- `create_rate` rows accumulate 24/day, never cleaned. Negligible;
  optional cleanup in a later migration.
- Idempotency key in `add_layer` is bearer-like: anyone holding the
  UUID gets `duplicate:true` + state. Keys are unguessable UUIDs and
  state is link-visible anyway. Accepted.
- `pg_column_size` (SQL) vs UTF-8 bytes (client) for the 16 KB events
  cap can differ slightly at the boundary; server is authoritative.
  Accepted.
- Authenticated role has no execute grants by design (no login to
  play). If auth is ever enabled, grants must be revisited.

## UNVERIFIED until live database
Private-schema + security-definer behaviour on Gen 3, anon role name,
RLS/owner bypass interaction, `db lint`, migration apply order/checksums,
seed idempotency live, real-concurrency race, Data API error shapes.
