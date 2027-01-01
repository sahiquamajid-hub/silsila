# Silsila — Determinism / Flakiness Audit (Worker 4)

Scope: the 76-test suite against the reference double. The real
implementation is UNVERIFIED; this audit proves the tests
themselves carry no flakiness source, so a future red run after
integration means behaviour changed, not luck.

## Evidence

- Full suite run 10 times consecutively: 76 tests, 76 pass,
  0 fail on every run — identical result each time.
- One extra run with test files in reverse order: 76/76 pass
  (no order dependence or shared mutable state between files).
- Runs used the local Vitest-API shim over `node:test` (Node
  type-stripping), same as previous deliveries; the shim is not
  in the pack. Repo command remains `npx vitest run tests/`.

## Risk scan (grep over tests/)

No matches for: `Date.now`, `new Date()`, `Math.random`,
`fetch(`, `setTimeout`, `setInterval`, `performance.now`,
`process.env`. So: no wall clock, no network, no timers, no
environment dependence in any test or fixture.

- Randomness: only the property tests generate inputs, through a
  seeded LCG with fixed seeds (0x511511a, 42, 7) — same inputs
  every run, on every machine.
- Time: scheduler tests inject a fixed clock (`nowMs`); no test
  reads real time. Fixture `createdAt` values are fixed strings.
- Floats: comparisons use exact values where the arithmetic is
  exact (factor 0.5) and `toBeCloseTo`/epsilon bounds elsewhere;
  no assertion depends on platform float formatting.
- Shared state: each test builds its own payloads/chains; the
  double holds no module-level mutable state that tests mutate.

## Residual risks (integration-time, not test flaws)

- Real scheduler timing tolerance (±1 ms proposed, D33 pending):
  when imports swap to real modules, any test asserting exact
  scheduled times must use the contract tolerance, or real-clock
  jitter becomes the flakiness source. Flagged in the integration
  checklist §1.5.
- Vitest parallel workers: files are independent, so parallel
  execution should stay deterministic; verify once in the repo
  (first integration run) rather than assuming.
- Property generator ranges follow the double's grid/window
  assumptions; when Worker 2 contract evidence lands, ranges are
  re-pinned to the real contract in the same change.

## Re-audit at suite 159 (2026-12-30)

5 full runs: 159 pass / 0 fail each. 1 reversed-file-order run:
159 pass / 0 fail. No flaky test found. Grep over tests/ finds
no Date.now, new Date, Math.random, fetch(, setTimeout,
setInterval, performance.now or process.env. Property seeds are
fixed literals: 0x511511a, 42, 7 (deterministic LCG). Residual
risk stays at integration: real modules may add timing, network
or environment dependence the double does not have.

## Property and negative design audit (2026-12-30)

Property tests 6, negative-security tests 13, seeds 3
fixed literals (0x511511a, 42, 7), no Date.now,
Math.random or fetch in either file. Every invariant ties
to a locked rule (grid, offset bound, reconstruction,
idempotence, monotonicity, scheduler factor 0.5, sam
alignment, theka spacing); invariants without a rule: 0.

## Re-audit at suite 159 (2026-12-30)

5 full runs, each 159 tests, 159 pass, 0 fail.
1 reversed file-order run, 159 tests, 159 pass, 0 fail.
Grep in tests: Date.now 0, new Date 0, Math.random 0,
fetch( 0, setTimeout 0, setInterval 0, performance.now 0,
process.env 0. No flaky test found; none hidden.
Residual risk separate: real modules may add timing,
network or environment dependence at integration.

Property/negative re-audit 2026-12-30: property tests
6, negative-security tests 13, seeds 3 fixed,
Date.now/Math.random/fetch 0 in either file, every
invariant tied to a locked rule, rule-less invariants 0.

Property/negative re-audit 2026-12-30: property tests 6,
negative-security tests 13, seeds 3 fixed, rule-less
invariants 0.
