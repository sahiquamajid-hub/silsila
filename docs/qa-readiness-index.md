# Silsila — QA / Research / Story Readiness Index (Worker 4)

Latest state for Head (Pookie). **All cloud / live-URL tests stay
UNVERIFIED until AWS activation (expected around 2027-01-03 to
2027-01-04) and a real build/link.** Nothing here is a product
test result; automated passes are against the reference double.

## Automated suite

- 76 tests in 9 files + synthetic fixtures + reference double,
  all passing against the double (local shim; repo command
  `npx vitest run tests/`). Product code UNVERIFIED.
- Locked values asserted as decided: elder 15s / 512 KB /
  audio/webm+mp4+ogg, playback factor 0.5 FINAL, name/area
  1–40 no control/bidi, taali sound exactly "taali", 90 BPM.
- Audits done: adversarial fuzz boundaries (8 tests), property
  invariants (6 tests, seeded), mutation 11/11 killed on locked
  rules, determinism 10 runs + reversed order all 76/76.
- Coverage map: all 62 test-plan IDs mapped; gaps listed honestly.

## Docs ready

Test plan, manual QA checklist (A–H), claims matrix (17 rows, all
NOT YET VERIFIED), tester script/consent + one-page consent,
session data sheet, article draft (title decided, MIT, VERIFY
tags), demo script/captions, README/CREDITS drafts, placeholder
tracker, decision log, pending-decisions evidence list,
integration checklist + integration-day runbook, manual QA
priority 20, evidence log (46 rows + priority-20 blank rows),
bug log template, long regression plan, judge first-60s test,
performance/wording/accessibility/privacy/cost/compatibility/
share-link/error-state/friction/return-visit/backward-compat/
deploy-smoke/incident/user-final-check designs, server-half
design (L3/L5/L8/L11), proof-gap closing plan.

## Blocked, and on what

| Work | Blocked on | Until then |
|---|---|---|
| Pending D23–D27, D29, D31, D33, D34 | Worker 2/3 contract evidence + shared types v1 from Head | Tests label double behaviour only; no invented shapes |
| Import swap to real modules | Module paths + contracts | Suite stays on double; runbook ready |
| Manual QA execution | Build/link from Head | Priority-20 rows blank, UNVERIFIED |
| Cloud/live-URL tests | AWS activation + deployed build | BLOCKED (cloud), never PASS; claims NOT YET VERIFIED |
| Tester recruiting/sessions | User decision through Head | No tester contact |
| Consent final wording | Retention/contact placeholders + claims verification | Draft only |
| Article/video final | Real sessions/quotes/numbers/cost, user lessons | Placeholders + VERIFY tags only |

## First hour when contracts/build arrive

Follow `docs/integration-day-runbook.md`: intake + baseline,
import swap one file at a time in runbook order, full suite ×3,
mutation spot-checks, then judge 60s + manual priority 20 into
the evidence log. Blockers to Head immediately with bug reports;
no assertion weakened, no test skipped/deleted to go green.

## Standing limits (unchanged)

- Work only on Silsila, under Head; deliver as files/report.
- No direct push/merge; no GitHub connection for this project.
- No tester contact, no invented quotes/numbers/shapes.
- Licence MIT (Head decision); article title decided.

## Latest state (2026-12-30, suite 159)

Ready (preparation side, all against the reference double):
- Suite 159 tests, 22 test files, 159/159 passing (local shim).
  Real modules UNVERIFIED by Worker 4; integration run output
  has not arrived.
- Mutation audit at 159: 12/12 mutants killed; the three weak
  kills (MAX_EVENTS, closing-sam, tihai tolerance) strengthened,
  each mutant now fails 2 tests.
- Determinism at 159: 5 full runs + 1 reversed order, 159/159
  each, no flaky test, no wall-clock/random/network/timers in
  tests, fixed seeds.
- 53 docs: test plan, manual QA, claims matrix, article/demo/
  README/CREDITS drafts, consent, checklists, runbooks, designs.
- Locked rules applied: elder 15s/512KB/webm-mp4-ogg, human
  factor 0.5, name/area 1-40 code points, MAX_EVENTS 64,
  closing-sam stored 10666, tihai tolerance 166.67ms.
- Decision log D23-D26, D29, D31, D34 decided on Head evidence;
  D27/D33 partial. Placeholders: 39 total, 3 filled, 36 open.
- Claims matrix: 17 rows, all NOT YET VERIFIED.

Blocked, and on what:
- Integration: real-module run, adapter import swap, reference
  double deletion, D27 verbatim types, D33 tolerance.
- Cloud: server validation/RPC, links, delete, elder duration
  server-side, cost, live URL. BLOCKED (cloud) until AWS
  activation (expected 2027-01-03/04) and deployment.
- Device: camera/gesture, ear checks, real-phone manual QA,
  judge first-60-seconds, privacy rendering on device.
- Session: tester proof (3 chains, 12-20 participants, 8+
  non-musicians), quotes, elder voice. Recruiting undecided.
- User/Head: opening/lessons/closing words, consent retention/
  contact, competition name from official page, asset sources.

Open bugs (fixes Head-side):
- BUG-001 blocker-class: elderVoice 20s/5MB vs locked
  15s/512KB; enforcement UNVERIFIED.
- BUG-002: closing-sam audio 10666.67 vs data clamp 10666;
  onBoundarySam false on stored shape.
- BUG-003 downgraded: stored lowercase vs tihai capitalised;
  adapter mapping evidenced, real run UNVERIFIED.
- BUG-004 decision pending: audio validator fixture vs data
  validation divergence; data tests unchanged until Head decides.

Nothing above is product proof: no live link, no real chain,
no tester results yet.

## Final state counts (audit 2026-12-30)

Ready: suite 159/159 against the reference double,
mutation 12/12 killed, determinism 6 runs, 53 docs,
decided 10, partial 2. Blocked: integration (real-module
run, D27/D33 remainder, BUG-001 to BUG-004), cloud
(server halves, live link, delete, cost), device (camera,
ear, real phone), session (recruiting, consent), user/Head
(consent retention/contact, running cost, competition
name). Placeholders 36 open, claims 17 NOT YET VERIFIED,
proof 0 of 5, open gaps 18. None of this is product proof.

## Consolidated report (2026-12-30)

Suite 159/159 against the reference double, mutation
12/12 killed, determinism 6 runs, 53 docs, decided 10,
partial 2, BUG-001 to BUG-004 open Head-side,
placeholders 36 open, claims 17 NOT YET VERIFIED, proof
0 of 5, open gaps 18. Blockers separate: integration,
cloud, device, session. No new claim; none of this is
product proof.

## Hourly report snapshot (2026-12-30)

Suite 159/159 against the reference double, 53 docs,
decided 10, partial 2, BUG-001 to BUG-004 open Head-side,
placeholders 36 open, claims 17 NOT YET VERIFIED, proof
0 of 5, 5 day-one plans prepared (integration, cloud,
session, final week, device). Blockers separate. No new
claim.

Re-audit 2026-12-30: suite 159/159 vs double, mutation
12/12 killed, determinism 6 runs 159/159, docs 53,
placeholders 39 total 3 filled 36 open, claims 17
NOT YET VERIFIED, proof 0 of 5, blockers integration/
cloud/device/session/user-Head. None of this is
product proof: no live link, real chain, or tester
results yet.

Re-audit 2026-12-30: suite 159, docs 53, placeholders
39 total/3 filled/36 open, claims 17 NOT YET VERIFIED,
proof 0 of 5.
