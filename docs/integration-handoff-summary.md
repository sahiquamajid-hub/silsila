# Integration handoff summary (one page)

Worker 4 QA pack for Head integration. No new claim:
product UNVERIFIED until the real-module run.

## Suite

- 22 test files, 159 tests, 159/159 against the reference
  double (local shim; npm/Vitest unavailable here).
- Per-file counts: docs/coverage-map.md.
- Run at integration: adapter imports, then
  `npx vitest run tests/`, full suite 3 times.

## Adapter

- 1 file, 9 prefix-sensitive import lines, 8 real modules.
- Prefix change touches that 1 file only.
- validateEvents role argument and isSam/isKhali index
  bridge recorded in docs/import-swap-mapping.md.

## Decisions and bugs

- D23-D34: decided 10, partial 2 (D27, D33), pending 0.
- BUG-001 elderVoice 20s/5MB vs locked 15s/512KB,
  blocker-class, Head-side fix.
- BUG-002 closing sam 10666.67 vs stored 10666,
  onBoundarySam false on stored shape.
- BUG-003 stored lowercase vs tihai capitalised, mapping
  evidenced, real-run UNVERIFIED.
- BUG-004 audio validator fixture vs data validation,
  decision pending; do not bend data tests.

## Double removal

Delete the reference double only when no test imports it
and the full suite is green on real code. Failing tests
are bugs citing their D number; never weaken assertions
or skip/delete tests to go green.

Re-audit 2026-12-30: suite 22 files/159 tests 159/159
vs double, adapter 1 file/9 prefix lines/8 modules,
decided 10 partial 2, BUG-001 to BUG-004 open,
double removed only when no test imports it and full
suite green on real code, no new claim, product
UNVERIFIED.

Re-audit 2026-12-30: suite 22 files/159 tests 159/159
vs double, decided 10, partial 2, product UNVERIFIED.
