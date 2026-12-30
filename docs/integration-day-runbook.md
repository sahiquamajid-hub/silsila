# Silsila — Integration-Day Runbook Rehearsal (Worker 4)

Exact sequence for the first hour after contracts/build arrive.
Nothing here runs until Head supplies: shared types v1 + Worker 2/3
contract evidence (D23–D27, D29, D31, D33, D34), real module paths,
and a build (local or deployed URL). No shape is invented in
advance; each step names its input and its stop condition.

## Minute 0–10 — Intake and baseline

1. Record exactly what arrived: contract files/lines per pending
   D-number, module paths, build identifier/URL, date-time.
2. Check each pending item against
   `docs/pending-decisions-evidence-list.md`. Missing evidence
   stays pending — do not fill from memory or guess.
3. Baseline: run the untouched 76-test suite against the double
   once; confirm 76/76 so later reds are attributable to the swap.

## Minute 10–35 — Import swap, one file at a time

Order (least contract-dependent first):
1. `tests/theka-tihai.test.ts` (score/tihai maths)
2. `tests/quantizer.test.ts` (D23/D24/D25 evidence applied here)
3. `tests/scheduler.test.ts` + `tests/property-invariants.test.ts`
   (D33 interface + tolerance; factor 0.5 locked)
4. `tests/layer-rules.test.ts`, `tests/privacy-claims.test.ts`
5. `tests/negative-security.test.ts` + `tests/fuzz-boundaries.test.ts`
   (locked elder/name values; D29 cap/order evidence here)
6. `tests/fixtures.test.ts` (real schema fixtures, D27/D34)

Per file: swap only the INTEGRATION POINT import, run that file,
record pass/fail counts verbatim. Never weaken an assertion,
skip, or delete a failing test to go green. If evidence
contradicts a double assumption, the test changes to the real
contract and the correction is noted in the decision log.

## Minute 35–50 — Full suite and audits

1. Full suite `npx vitest run tests/` three times; all three must
   agree (determinism). Record counts each run.
2. Re-run the mutation spot-checks on locked rules against real
   modules where constants are reachable (factor, elder caps,
   name cap, bidi, taali).
3. Update coverage map + claims matrix only where evidence proves
   a claim; everything else stays NOT YET VERIFIED / UNVERIFIED.
4. Delete the reference double only after every file runs green
   against real modules (integration checklist §1) — otherwise it
   stays and the blocker is reported.

## Minute 50–60 — Build smoke (if build/URL supplied)

1. Judge first-60-seconds run on a fresh profile (pass bar:
   first sound by 50s, loop described by 60s, unaided).
2. Manual QA sections A–B smoke; cloud rows on a local-only build
   are BLOCKED (cloud), never PASS.
3. Report to Head: swap results per file, suite counts ×3,
   mutation results, smoke outcome, open blockers with D-numbers.

## If anything fails — bug report, immediately

Per failure, file in the bug log and report to Head in the same
message as the run results (no waiting for the hour to end):
test ID/file, D-number or locked rule, expected vs actual verbatim,
input that reproduces, module/build identifier, whether the
contract evidence or the implementation disagrees, severity guess,
and whether it blocks the next swap step. A blocker stops that
file's swap; independent files continue. Head decides fixes;
Worker 4 does not patch product code or push anything.

## 22-file order (audit 2026-12-30)

Steps: (1) adapter import prefix adjustment first; (2) swap
22 test files one by one in coverage-map order, each file run
alone against its exact count (suite 159: quantizer 13,
negative-security 13, layer-rules 12, d23-d26-evidence 12,
events-validation 11, rest per coverage map); (3) full suite
3 times on real modules; (4) mutation spot-checks; (5)
judge/manual smoke. Failure report format: test ID,
D-number/locked rule verbatim, expected vs actual verbatim,
reproducing input exact values, blocker status. Reference
double deleted only when no test imports it and the full
suite is green on real code. Counts: 5 steps, 22 files,
full suite 3 times.

## Day-one order (audit 2026-12-30)

5 stages: (1) adapter prefix, 1 file, 9 lines; (2)
file-by-file swap, 22 files, each alone against its
coverage-map count, suite 159; (3) full suite 3 times on
real modules; (4) manual first-20 checks; (5) judge
first-60-seconds. Failure report: test ID, D-number and
locked rule verbatim, expected vs actual verbatim,
reproducing input exact values, blocker status. No test
is weakened, skipped or deleted to go green.

Re-audit 2026-12-30: 5 steps, 22 test files, full suite
3 runs on real modules at integration. Failure report:
test ID, D-number/locked rule verbatim, expected vs actual
verbatim, reproducing input exact values, blocker status.
Double deleted only when no test imports it and full suite
green on real code. No test weakened, skipped, or deleted
to go green.

Re-audit 2026-12-30: 5 steps, 22 files, full suite
3 times, reference double deleted only when no test
imports it and full suite green on real code.

Re-audit 2026-12-30: steps 5, test files 22, full suite runs 3, fail format
ke saath, double-deletion conditions waisi hi.
