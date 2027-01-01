# Silsila — Import-Swap Readiness (Worker 4)

Status: preparation only. Head reports an integrated app with
Vitest 50/50 in Head's workspace; Worker 4 cannot see that app
from here, so that result is Head-reported, UNVERIFIED by Worker 4.
No module path below is invented: every real path/export is
PENDING until Head supplies it verbatim. Cloud rows remain
BLOCKED (cloud); a local pass is not cloud evidence.

## Suite today: 76 tests, 9 files, all against the reference double

| Test file | Tests | Swap target (real module needed) | Path/export status |
|---|---|---|---|
| tests/quantizer.test.ts | 13 | quantizer: COUNT_IN_MS, HALF_MATRA_MS, LAYER_MS, MATRA_MS, quantizeHit, quantizeLayerHit | PENDING path; D23/D24/D25 contract evidence also pending |
| tests/theka-tihai.test.ts | 7 | theka + tihai timing | PENDING path; D26/D31 pending |
| tests/layer-rules.test.ts | 12 | layer validation/rules | PENDING path; D29 server half pending |
| tests/privacy-claims.test.ts | 5 | payload/escaping helpers | PENDING path |
| tests/negative-security.test.ts | 13 | validation (elder 15s/512KB/webm-mp4-ogg, name/area 1-40) | PENDING path; backend enforcement pending |
| tests/fixtures.test.ts | 6 | fixtures themselves (synthetic, stays) + types they must satisfy | Types PENDING (D27 shared types v1) |
| tests/scheduler.test.ts | 6 | scheduler createScheduler(clock), scheduleTake/schedulePlayback/log | PENDING path; D33 interface pending |
| tests/fuzz-boundaries.test.ts | 8 | same validation module as negative-security | PENDING path |
| tests/property-invariants.test.ts | 6 | quantizer + scheduler | PENDING paths; D23/D25/D33 labels pending |

Total 13+7+12+5+13+6+6+8+6 = 76.

## What can run on real code first, once paths arrive

Order (integration-day-runbook.md): quantizer, theka-tihai,
layer-rules, privacy-claims, negative-security, fuzz-boundaries,
scheduler, property-invariants, fixtures last (types check).
Each file: swap import only, run that file, then full suite.
A failure is a bug citing its D number; assertions are not
weakened and tests are not skipped/deleted to go green.

## What stays on the double, and why

- Anything whose contract evidence is still pending
  (D23-D27, D29, D31, D33, D34): the double labels assumed
  behaviour; swapping before evidence would test a guess.
- Server halves L3/L5/L8/L11: need backend + cloud, BLOCKED
  (cloud) until AWS activation and deploy.
- Fixtures stay synthetic forever; they are never real data.

## Judge-first-60-seconds / proof-gap mapped to integrated flow

Reported flow: example mehfil Saddar -> Lyari -> taali -> tihai
-> capsule. Against judge-first-60-seconds-test.md and
proof-gap-closing-plan.md:

- Example mehfil labelled, three areas in order, taali role,
  tihai landing, capsule: consistent with the design IF the
  integrated build shows them; Worker 4 has not seen the build,
  so each is UNVERIFIED here until evidence (screenshots/run)
  reaches Worker 4.
- Judge pass bar still: first sound by 50s, loop described by
  60s, unaided, fresh phone. An integrated local flow does not
  prove this; it needs the judge test run with evidence.
- Proof gap: live link, one complete REAL chain, elder voice,
  non-musician unaided results all remain open. An example
  mehfil is not a real chain and must stay labelled example.
- Cloud rows BLOCKED (cloud). Local 50/50 (Head-reported) is
  not cloud evidence and not a claims-matrix verification;
  all 17 claims rows remain NOT YET VERIFIED.

## Needed from Head to start the swap

1. Real module paths + export names per row above (verbatim).
2. Shared types v1 (D27) and Worker 2/3 contract evidence for
   D23-D26, D29, D31, D33, D34.
3. How Worker 4 runs the suite against the app (repo access via
   Head, or files delivered here). Worker 4 does not push/merge.
