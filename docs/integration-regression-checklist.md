# Silsila — Integration-Day Regression Checklist (Worker 4)

Status: for Head (Pookie) on the day real modules replace the test
double. Until then, all automated passes are against the reference
double and **product code is UNVERIFIED**.

## 0. Before touching imports

- [ ] A6/A8/playback are corrected locked contracts (decision log
      D28/D30/D32). A1–A5, A7, T6, scheduler interface are
      UNVERIFIED pending Worker 2/3 contract cross-check (§1.5);
      do not report them as decided.
- [ ] Exact shared type definitions received; test fixtures updated to
      them (no invented fields; layer internal fields allowed).
- [ ] Vitest present in the repo (`tests/`, `*.test.ts`, unit tests use
      no network). Confirm the real command, expected:
      `npx vitest run tests/`.

## 1. Swap imports, one file at a time

Order matters — pure logic first, payload/privacy last:

1. [ ] `tests/quantizer.test.ts` → real quantizer module. Run it alone.
2. [ ] `tests/theka-tihai.test.ts` → real score/tihai modules. Run alone.
3. [ ] `tests/layer-rules.test.ts` → real layer/chain modules. Run alone.
4. [ ] `tests/privacy-claims.test.ts` → real payload/validation +
      a real stored-layer fixture. Run alone.
5. [ ] `tests/negative-security.test.ts` → real validation module. Run alone.
6. [ ] Full suite: `npx vitest run tests/`. Record pass/fail counts
      exactly as printed; attach output as evidence.

Each file has exactly one INTEGRATION POINT import line to replace.
If a real module's shape differs, adapt the test's import/fixture —
do not weaken an assertion to make it pass without Head's decision
recorded.

## 1.5 Decision map: D23–D34 → verifying test file → bug condition

Note (Head correction): D28/D30/D32 values below are the corrected
locked contracts. D23–D27, D29, D31, D33 rows are UNVERIFIED
pending Worker 2/3 contract cross-check — a test passing against
the reference double does not verify them.

On real-module swap, each decision below is verified by the named
file(s). If that file fails on the stated condition, file a bug
citing the D number — do not weaken the assertion.

| Decision | Verified by | Bug if, after swap… |
|---|---|---|
| D23 A1 t_ms quantized, raw_offset = raw − quantized | `tests/quantizer.test.ts`, `tests/fixtures.test.ts` | stored t_ms is raw time, or offset sign/value differs |
| D24 A2 tie → later grid point | `tests/quantizer.test.ts` (Q5) | quarter-matra tie snaps earlier |
| D25 A3 count-in/end hits rejected, not stored | `tests/quantizer.test.ts` (Q7/Q10/Q11), `tests/fixtures.test.ts` | count-in or past-end hit is stored, or snap-past-end kept |
| D26 A4 tihai spacing 1 matra, hit 9 on sam | `tests/theka-tihai.test.ts` (T1–T3) | spacing ≠ 1 matra or ninth hit off sam |
| D27 A5 test interface replaced by real shared types | all test files (import swap, §1) | tests still import the reference double, or shapes were invented to fit |
| D28 A6 name/area 1–40 chars, no control/bidi, verbatim + escape | `tests/negative-security.test.ts`, `tests/fixtures.test.ts` | blank/>40/control/bidi accepted, HTML stripped/executed instead of escaped |
| D29 ≤64 events, duplicate t_ms:sound rejected (same t_ms different sound allowed), unsorted rejected | `tests/events-validation.test.ts`, `tests/negative-security.test.ts` | 65 accepted, duplicate t_ms:sound accepted, or unsorted silently reordered |
| D30 A8 elder ≤15s, ≤512 KB, types webm/mp4/ogg only | `tests/negative-security.test.ts` (limits) + manual upload boundary rows | limits differ, or a type is claimed/accepted beyond backend support |
| D31 T6 off-grid tihai accepted quantized + retry/skip | manual QA tihai rows + `tests/theka-tihai.test.ts` (quantized schedule) | off-grid tihai hard-blocks completion or offers no retry/skip |
| D32 Playback grid + 0.5×raw_offset (factor 0.5 FINAL), raw kept as data | `tests/scheduler.test.ts` S6 + claims matrix | playback ignores raw_offset (factor 0) or uses full raw (factor 1), or raw_offset zeroed/dropped |
| D33 Scheduler injected clock + scheduled-hit log | `tests/scheduler.test.ts` (S4/S6/S7) | drift tests need real time/network, or scheduled hits cannot be logged |
| D34 (pending) Tihai storage shape UNVERIFIED - no field invented | confirm vs Worker 2/3 contracts + shared types v1 first | fixture/test asserts a tihai shape the real types/backend do not have |

D30/D31 have a manual half, and D33's file runs against an assumed
interface until Head supplies the final API: the automated files
prove the decided constants/schedule only. Their remaining
rows stay UNVERIFIED until the real upload/UX/scheduler is run —
a green suite must not be reported as covering them fully.

## 2. When a test fails against real code

File a bug to Head per test-plan §8, including:

```
Title: [area] one-line summary
Build/link: <commit/build or link tested>
Device/browser: automated test (Vitest, no network)
Steps: 1. npx vitest run tests/<file>  2. <failing test name>
Expected: <fixed rule / decided convention it asserts>
Actual: <exact failure output, trimmed to the assertion>
Evidence: full test output attached; decision ID (D23–D34)
Severity: blocks chain / blocks layer / cosmetic
Rule broken: <quote the fixed rule or Head decision>
```

- A failure against a Head decision is a product bug until Head
  changes the decision in the decision log; only then is the test
  corrected, in the same change.
- Never delete or skip a failing test to go green. `it.skip` needs
  Head's explicit say-so and a bug ID in a comment.

## 3. Before deleting the reference double

Verify all of these, in order:

- [ ] Every test file imports real modules; `grep -r
      reference-implementation tests/` returns nothing.
- [ ] Full suite passes against real code (evidence attached), or
      every failure has a filed bug ID and Head has accepted the state.
- [ ] Decisions D23–D34 are reflected in the real modules'
      docs/types (decision log stays the record).
- [ ] Coverage map (`docs/coverage-map.md`) updated: automated rows
      now mean real-code coverage; gaps list re-checked.
- [ ] Claims matrix rows touched by these tests (1, 2, 6, 9, 15)
      updated only where the evidence actually proves the claim —
      unit tests alone do not verify network/log/cloud halves.
- [ ] Only then delete `tests/support/reference-implementation.ts`
      (Head integrates/pushes; Worker 4 delivers files only).

## 4. Same-day manual smoke (build permitting)

- [ ] Manual QA A–B sections with evidence (landing/example, Tap,
      B8 single-role).
- [ ] E–G rows: on a local-only build, cloud-dependent rows are
      BLOCKED (cloud), never PASS.
- [ ] Report to Head in delivery format: files changed, how to run,
      tests actually run, what was not tested, known issues.

## Decision map counts (audit 2026-12-30)

12 rows for D23 to D34: decided 10, partial 2 (D27, D33).
4 bug rows for BUG-001 to BUG-004. Suite 22 files, 159
tests, per-file counts in the coverage map. No row carries
an old value. The reference double is deleted only when no
test imports it and the full suite is green on real code.

Re-audit 2026-12-30: 12 decision rows, decided 10,
partial 2, 4 bug rows, rows on old value 0. Suite 22
test files, 159 tests. Double deleted only when no
test imports it and full suite green on real code.

Re-audit 2026-12-30: 12 decision rows (decided 10,
partial 2), 4 bug rows, suite 22 files 159 tests.

Re-audit 2026-12-30: D rows 12, decided 10, partial 2, bug rows 4, suite 22 files 159 tests, double deleted only when no test imports it and full suite green on real code.
