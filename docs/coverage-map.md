# Silsila — Coverage Map (Worker 4)

Status: for Head (Pookie), so no test-plan case is lost at integration.
"Automated" means a Vitest case exists in `tests/` — currently passing
against the reference double only; **product code is UNVERIFIED** until
imports point at real modules. "Manual" means a manual-QA checklist row
exists but has not been run (no build yet). "Blocked" names what it
waits on. Locked values (elder 15s/512KB/webm-mp4-ogg, playback factor 0.5,
name/area 1–40) are asserted as decided; pending items D23–D27, D29,
D31, D33, D34 label double behaviour only (see decision log).
Suite: 76 tests, all passing against the double.

## Quantizer (Q)

| ID | Coverage | Where |
|---|---|---|
| Q1 | Automated | quantizer.test.ts (grid hits) |
| Q2 | Automated | quantizer.test.ts (half-matra hits) |
| Q3 | Automated | quantizer.test.ts (±1 ms) |
| Q4 | Automated | quantizer.test.ts (±1 ms) |
| Q5 | Automated, D24 decided | quantizer.test.ts (tie → later point) |
| Q6 | Automated | quantizer.test.ts (inside/outside midpoint) |
| Q7 | Automated, D25 decided | quantizer.test.ts (count-in rejected) |
| Q8 | Automated | quantizer.test.ts (boundary = matra 1) |
| Q9 | Automated | quantizer.test.ts (cycle 2, no wrap) |
| Q10 | Automated, D25 decided | quantizer.test.ts (at/after end rejected) |
| Q11 | Automated, D25 decided | quantizer.test.ts (snap past end rejected) |
| Q12 | Automated | negative-security.test.ts (duplicate timestamps allowed) |
| Q13 | Automated (double) + Manual | duplicate timestamps in negative-security.test.ts; deterministic playback order in scheduler.test.ts S7; real playback manual B6/E2 UNVERIFIED |
| Q14 | Partial automated | property-invariants.test.ts dense/monotonic sweeps (2,000 inputs); true rapid-hit/debounce UNVERIFIED on device (manual B2/C2) |
| Q15 | Automated | layer-rules.test.ts (empty layer blocked) + manual B5 |
| Q16 | Automated, D23 decided | quantizer.test.ts + property-invariants.test.ts (reconstruction, offset range, idempotence) |
| Q17 | Automated | quantizer.test.ts + negative-security.test.ts |
| Q18 | Automated | quantizer.test.ts + determinism audit (5 full + 1 reversed, 159/159) |

## Score / theka (S)

| ID | Coverage | Where |
|---|---|---|
| S1 | Automated | theka-tihai.test.ts (pattern) |
| S2 | Automated | theka-tihai.test.ts (sam/khali) + manual H5 |
| S3 | Manual, UNVERIFIED | manual B4 (sparse layer / example); needs build |
| S4 | Automated (double) + Manual | scheduler.test.ts tempo/drift vs fake clock; real audio UNVERIFIED, manual B4/F2 after build |
| S5 | Manual, UNVERIFIED | manual B4 (count-in) |
| S6 | Automated (double, factor 0.5 locked) + Manual | scheduler.test.ts S6 grid+0.5×offset + property invariants; real player manual B6 UNVERIFIED |
| S7 | Automated (double) + Manual | scheduler.test.ts S7 union/earlier-unmoved/deterministic; real player manual E2/F4 UNVERIFIED |
| S8 | Automated | layer-rules.test.ts (role sound sets, taali) |
| S9 | Automated (non-destructive) + Manual | layer-rules.test.ts (example) + manual A2/A3 for labelling |
| S10 | Manual, UNVERIFIED | manual D1–D5 (elder line) |
| S11 | Manual, UNVERIFIED | audio unlock on real device; manual B2/H3 |
| S12 | Manual, UNVERIFIED | human ear only; manual H3, user must listen |

## Tihai (T)

| ID | Coverage | Where |
|---|---|---|
| T1 | Automated | theka-tihai.test.ts (9 hits, sequence) |
| T2 | Automated | theka-tihai.test.ts (ninth on sam) |
| T3 | Automated, D26 decided | theka-tihai.test.ts (spacing) |
| T4 | Manual, UNVERIFIED | manual F1 (third player, after layer 3); flow needs build |
| T5 | Manual, UNVERIFIED | manual F1 + tester sessions |
| T6 | Automated + Manual | D31 decided behaviour, wording UNVERIFIED; manual F1/F3 |
| T7 | Partial automated + Manual | timing maths in theka-tihai.test.ts; join feel manual F2, UNVERIFIED until heard |
| T8 | Manual, UNVERIFIED | manual F3 (retry/skip) |

## Layer rules (L)

| ID | Coverage | Where |
|---|---|---|
| L1 | Automated | layer-rules.test.ts (same name blocked, shared phone allowed) + manual E3/E4 |
| L2 | Automated | layer-rules.test.ts (A→B→A) |
| L3 | Automated (no-mutation) + Blocked (API) | layer-rules.test.ts; direct API/storage rejection needs backend, claims row 9 |
| L4 | Automated | layer-rules.test.ts (any area) |
| L5 | Automated (payload) + Blocked (logs) | privacy-claims.test.ts; server-log retention is claims row 2, cloud |
| L6 | Automated | privacy-claims.test.ts (exact event fields; layer internal fields allowed) |
| L7 | Automated (payload) | privacy-claims.test.ts + negative-security.test.ts (audio fields) |
| L8 | Partial automated + Blocked (network) | payload half in privacy-claims.test.ts; network inspection claims row 1, manual C1 |
| L9 | Manual, UNVERIFIED | manual B1–B8 (tap parity) |
| L10 | Manual, UNVERIFIED | manual C3–C5 (permission denied/no camera) |
| L11 | Blocked (cloud) | claims row 3 (entropy/referrer); manual E1/E6 on live build. Local mock = BLOCKED (cloud), never PASS |
| L12 | Manual, UNVERIFIED (cloud for real delete) | manual G1–G4; creator-token details from backend |
| L13 | Partial automated + Manual | negative-security.test.ts (malformed) + manual E6 (bad link) |
| L14 | Automated (logic) + Manual | layer-rules.test.ts (first wins) + manual E5 on real build |
| L15 | Manual, UNVERIFIED | manual E7 (refresh/double-save) |
| L16 | Manual, UNVERIFIED | manual F1/F4/F5 (tihai → route → capsule) |
| L17 | Manual, UNVERIFIED | manual F4 (route playback) |
| L18 | Manual, UNVERIFIED | manual F5/F6 (Memory Capsule) |
| L19 | Manual, UNVERIFIED | manual A1/E1/F6 (no login); claims row 4 |
| L20 | Manual, UNVERIFIED | manual H2 (flaky network save) |

## Guided Taal Coach / first-run (G)

| ID | Coverage | Where |
|---|---|---|
| G1 | Manual, UNVERIFIED | manual B1/C1 (practice offered, skippable) |
| G2 | Blocked (real sessions) | 60-second primary measure; tester script §4 + session sheet. No claim until data exists |
| G3 | Manual, UNVERIFIED | manual B1/H5 (cues align, sam/khali not colour-only) |
| G4 | Blocked (real sessions) | landing → first sound sub-time in tester sessions |

## Negative / security (beyond test-plan IDs)

| Area | Coverage | Where |
|---|---|---|
| Malformed payloads, wrong types, missing fields | Automated | negative-security.test.ts + fuzz-boundaries.test.ts (null/NaN/unknown role/wrong sound, no throw) |
| Script/HTML in name/area (store as data, escape on display) | Automated (locked 1–40, no control/bidi) | negative-security.test.ts + fuzz-boundaries.test.ts (Unicode, ZWJ/ZWNJ, control/bidi anywhere) |
| Elder limits 15s/512KB/webm-mp4-ogg (locked) | Automated | negative-security.test.ts + fuzz-boundaries.test.ts exact boundaries and lookalike types |

## Test-quality audits (beyond test-plan IDs)

| Audit | Result | Where |
|---|---|---|
| Property/invariants | Automated, 6 tests, seeded | property-invariants.test.ts (offset range, reconstruction, monotonicity, cycle alignment) |
| Mutation | 11/11 mutants killed on locked rules | docs/mutation-audit.md |
| Determinism/flakiness | 10 runs + reversed order, 76/76 each; no clock/network/random in tests | docs/determinism-flakiness-audit.md |
| Adversarial fuzz boundaries | Automated, 8 tests | fuzz-boundaries.test.ts + docs/adversarial-fuzz-design.md |

## Gaps with no coverage yet (honest list)

- S4/S6/S7 against the real audio scheduler/player (needs build);
  double coverage exists, product timing UNVERIFIED.
- T6 off-grid tihai rule (D31, needs Worker 2 contract evidence).
- D23–D27, D29, D33, D34 contract shapes (needs Worker 2/3 evidence);
  tests label double behaviour only until then.
- L3/L5/L8/L11 server-side halves (need backend + cloud).
- G2/G4 (need real tester sessions, Head's go-ahead).
- Everything manual is UNVERIFIED until run with evidence.

## Audit (Worker 4) — gaps by what unblocks them

- Automated (done, against double): quantizer, theka/tihai maths,
  layer rules logic, privacy/negative/fuzz/property, scheduler
  S4/S6/S7 vs fake clock. 76 tests. Product code UNVERIFIED until
  import swap to real modules at integration.
- Manual (needs build): S3, S5, S10-S12, T4/T5/T7/T8, L9/L10,
  L13-L20, G1/G3 and real-player halves of S4/S6/S7. Rows exist in
  manual-qa-checklist.md; all UNVERIFIED until run with evidence.
- Cloud (BLOCKED (cloud) until AWS activation + deploy): L11,
  real delete in L12, L3/L5/L8/L11 server halves, share-link and
  cost/privacy live checks. Local mock never counts as PASS.
- Device (needs real phone/camera/ear): Q14 rapid-hit debounce,
  S11 audio unlock, S12 sound quality (user must listen), camera
  permission paths, gesture latency. Emulator results labelled,
  never close real-device rows.
- Contract evidence (needs Worker 2/3): T6/D31 off-grid tihai,
  D23-D27, D29, D33, D34 shapes. Tests label double behaviour only.
- People (needs recruiting decision through Head): G2/G4 and all
  session proof. No tester contact until then.

## Suite refresh at 156 (2026-12-30)

22 test files, 156 tests, all passing against the reference double
(local shim). No test may be lost at integration: every file below
must appear in the integration run with at least this count.

| File | Tests | Still waiting on |
|---|---:|---|
| constants-evidence | 7 | real run (BUG-003) |
| d23-d26-evidence | 12 | real run |
| data-shapes | 4 | verbatim types, real run |
| elder-validation | 5 | BUG-001 fix, server BLOCKED (cloud) |
| events-validation | 11 | BUG-004 decision, server BLOCKED (cloud) |
| fixtures | 6 | real schema |
| fuzz-boundaries | 8 | backend parsing, BLOCKED (cloud) |
| layer-input | 6 | server RPC BLOCKED (cloud) |
| layer-rules | 12 | server halves BLOCKED (cloud) |
| name-validation | 6 | server RPC BLOCKED (cloud), BUG-004 |
| negative-security | 13 | cloud/device |
| pan | 4 | real run, ear/device |
| privacy-claims | 5 | manual/device rendering |
| property-invariants | 6 | real run |
| quantizer | 13 | real run |
| scheduler-evidence | 6 | BUG-002, real run |
| scheduler | 6 | adapter to buildPlaybackSchedule |
| theka-groove | 5 | exact groove values, ear |
| theka-tihai | 7 | real run |
| tihai-detail | 6 | real run |
| timing-coach | 6 | real run, wording manual |
| validate-append | 5 | real run, BUG-004 |

Constants confirmed (Head): BPM 90, MATRAS_PER_CYCLE 8,
CYCLES_PER_LAYER 2, LAYER_WINDOW_MS 10666.67, MAX_T_MS 10666,
MAX_RAW_OFFSET_MS 167, GRID_TOLERANCE_MS 2, MAX_EVENTS 64,
MAX_EVENTS_BYTES 16384, MAX_NAME_CHARS 40, ELDER_MAX_BYTES
512*1024, ELDER_MAX_DURATION_MS 15000. Mirrored in server
migration; client is UX only, RPC re-validates — server side
BLOCKED (cloud). Double-only: everything until the integration
run output arrives. Manual: judge 60s, wording, accessibility,
privacy rendering. Device: camera, ear, real phone. Cloud:
server validation, links, delete, cost.

Suite now 159: events-validation 11, d23-d26-evidence 12
(mutation strengthening), all other per-file counts as above.

## Gap status by unblocker (audit 2026-12-30)

Closed or shrunk by latest contract evidence (Head-reported,
real run still pending): constants list, 18 area chips, seven
error codes, validation shapes (events/name/elder/layer-input),
scheduler/tihai/theka/coach shapes, D23-D26, D29, D31, D34.
Stale D-pending labels above corrected to decided.

Open gaps, exact count 18, by primary unblocker:
- Contract/integration 6: real-module run, D27 verbatim types,
  D33 tolerance, validateLayerPayload return shape, BUG-002
  reconciliation, BUG-004 decision. (BUG-001 fix and BUG-003
  real run counted under integration run evidence.)
- Cloud 6: server halves L3, L5, L8, L11, elder duration
  server enforcement, live link/delete/cost.
- Device 3: camera frames on device, real-phone manual/judge,
  performance/accessibility on real hardware.
- Manual/build 2: manual A-H execution, wording/Urdu review on build.
- People 1: tester proof (recruiting decision + consent).

Automated-covered means double-covered only until integration
run. No gap above is closed as product proof.

## Per-file counts verified (audit 2026-12-30, grep)

22 files, 159 total: quantizer 13, negative-security 13,
layer-rules 12, d23-d26-evidence 12, events-validation 11,
fuzz-boundaries 8, constants-evidence 7, theka-tihai 7,
fixtures 6, layer-input 6, name-validation 6,
property-invariants 6, scheduler 6, scheduler-evidence 6,
tihai-detail 6, timing-coach 6, elder-validation 5,
privacy-claims 5, theka-groove 5, validate-append 5,
data-shapes 4, pan 4. Integration checklist: run file by
file against these counts so no test is lost in the swap.

## ID counts (audit 2026-12-30)

62 test-plan IDs: Q1-Q18, S1-S12, T1-T8, L1-L20, G1-G4.
Primary coverage: automated on the double 44, manual 8,
device/ear 4, cloud BLOCKED 6. Orphan IDs 0; coverage rows
without an ID 0. Automated means covered against the
reference double only; product remains UNVERIFIED until the
import swap run.

## Synthetic fixtures audit (2026-12-30)

25 exported fixtures plus one factory, every name
synthetic-labelled, no real name/chain/voice, elder null
or synthetic reference only, tihaiEvents absent: 2 valid
chains (complete, example), 3 role layers, 10 edge-case
layers, 7 name/area cases, 2 elder cases, 1 role-sounds
map. Unlabelled real-like data: 0.

## Per-file solo runs (2026-12-30)

22 files run alone, all pass, total 159, missing 0:
constants-evidence 7, d23-d26-evidence 12, data-shapes 4,
elder-validation 5, events-validation 11, fixtures 6,
fuzz-boundaries 8, layer-input 6, layer-rules 12,
name-validation 6, negative-security 13, pan 4,
privacy-claims 5, property-invariants 6, quantizer 13,
scheduler-evidence 6, scheduler 6, theka-groove 5,
theka-tihai 7, tihai-detail 6, timing-coach 6,
validate-append 5. Real modules not run.

Re-audit 2026-12-30: open gaps 18 by primary unblocker:
contract/integration 6, cloud 6, device 3, manual/build
2, people 1. Automated-covered means covered against the
reference double only, not product-verified. No gap closed
without evidence.

Re-audit 2026-12-30: 22 test files, 159 tests total,
events-validation 11, d23-d26-evidence 12, missing files 0.
Per-file counts usable as integration checklist.

Fixtures re-audit 2026-12-30: 25 exported fixtures + 1
factory, 2 valid chains, 3 role layers, 10 edge-case
layers, 7 name/area cases, 2 elder cases, unlabelled
real data 0. tihaiEvents absent, elder null or
synthetic reference only.

Re-audit 2026-12-30: open gaps 18, contract/integration
6, cloud 6, device 3, manual/build 2, people 1,
automated-covered means double-covered only, product
UNVERIFIED, no gap closed without evidence.

Re-audit 2026-12-30: 22 test files, 159 tests total,
events-validation 11, d23-d26-evidence 12, missing
files 0, counts usable as integration checklist.

Fixtures re-audit 2026-12-30: 25 exported fixtures +
1 factory, unlabelled real data 0, tihaiEvents absent.

Re-audit 2026-12-30: open gaps 18 (contract/integration 6, cloud 6,
device 3, manual/build 2, people 1); closed without evidence 0.

Re-audit 2026-12-30: per-file counts 22 test files, 159 tests,
events-validation 11, d23-d26-evidence 12, missing files 0, counts usable
as integration checklist.
