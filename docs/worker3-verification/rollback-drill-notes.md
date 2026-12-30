# Rollback drill notes — Silsila Worker 3 (pre-activation)

Plan only; nothing here runs until AWS activation and Head's go-ahead.
Basic/no-spend: rollback itself is part of the plan, no paid service.

## What rollback does and does not do
- `aws amplifygen3 rollback --env preview` (then production only with
  Bjli's yes) moves the environment URL to the previous successful
  deployment, no rebuild, traffic shifts in seconds. Specific deployment:
  `aws amplifygen3 deployment list --env <env>` +
  `aws amplifygen3 deployment promote --id <id> --env <env>`.
  Amplify keeps the last 50 successful deployments per environment.
  Source: https://docs.aws.amazon.com/amplify/latest/userguide/instant-rollback.html
- Rollback does NOT undo migrations. Older code runs against the newest
  schema. Therefore every migration must be backward-compatible:
  expand first (add tables/columns/functions), contract in a later release
  only after the old code is gone. A bad migration is fixed by a new
  migration or a database restore, never by rollback alone.
- Our migrations so far are additive (new schema/tables/functions, seed
  inserts). The elder-audio split added `get_elder_audio` without removing
  anything, so a rolled-back frontend still works against the new schema;
  it would simply not fetch elder audio the new way. Verify at drill time.

## Drill script (preview only, activation day)
1. Deploy known-good preview. Capture: deployment ID, preview URL loading,
   example mehfil playable. (Proof screenshot)
2. Deploy a deliberately broken preview (e.g. visible banner text change,
   no migration). Capture deployment ID + broken URL.
3. `aws amplifygen3 rollback --env preview`. Time it. Capture command
   output + URL serving the known-good version again.
4. Promote the broken deployment back, then roll back again, to prove
   `deployment promote` works both ways. Capture both outputs.
5. Migration-compat check: with the older deployment serving, run the
   access matrix against preview. It must still pass, proving old code +
   new schema coexist. Capture matrix output.
6. Record: rollback duration, deployment IDs, any error codes, and who
   ran it. File with the proof pack.

## If rollback fails
- Gradual rollout in progress: rollback/promote fail with exit 251;
  stop the rollout with `aws amplifygen3 deployment abort --env <env>`.
  (Gradual deployments are a paid-plan feature; on Basic expect instant
  deploys, so this should not arise — note it anyway.)
- No older successful deployment: rollback fails and changes nothing;
  fix forward with a new deploy instead.
- Schema-caused breakage: do not keep rolling back code. Write a new
  backward-compatible migration or restore the database; on Basic there
  is no point-in-time recovery, so prevention (additive migrations,
  preview-first) is the protection. Flagged charge/plan risk: PITR is
  Pro/Pro Plus — under no-spend we accept its absence and rely on
  preview testing + additive migrations.

## Local rehearsal possible now (no AWS)
- Mock adapter chain tests cover create/add/complete/delete/example
  locally; they do not rehearse Amplify rollback. UNVERIFIED until the
  preview drill above is run and evidenced.
