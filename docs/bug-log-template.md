# Silsila — Bug Log (skeleton, Worker 4)

Status: EMPTY SKELETON. No bug is pre-filled. One row per failure
found during the long regression run; full detail per bug in
`evidence/<build-id>/06-bugs/BUG-<n>.md` using the format in
`long-regression-run-plan.md` §4. Failing automated tests are bugs:
never delete, skip, or weaken an assertion to go green without a
Head decision recorded in the decision log.

| Bug ID | Run ID | Phase / check | Title | Severity (blocker/major/minor) | Frequency (x of y) | Evidence filename | Status (open/fixed/wontfix-Head) | Retest result |
|---|---|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |  |  |

## Per-bug detail template (copy into 06-bugs/BUG-<n>.md)

```
BUG-<n>: <one-line title>
Build: <build id / URL>   Phase/check: <…>
Device/browser/mode: <…>   Network: <normal/throttled/offline>
Steps to reproduce: 1… 2… 3…
Expected: <per test plan / Head decision>
Actual: <what happened>
Frequency: <x of y attempts>
Evidence: <filename>
Severity: blocker / major / minor
Notes: <workaround; related open decision if any>
Retest: <build, date, result — fill only after re-running>
```

## Fields added in audit (2026-12-30)

The per-bug template above is extended with these required
fields (a bug entry is incomplete without them):

```
Test ID / test file: <e.g. tests/elder-validation.test.ts, case name>
Decision / locked rule: <D-number or locked rule, verbatim>
Reproducing input: <exact input values, verbatim>
Contract vs implementation: <which side disagrees, evidence source>
Blocker status: <blocker / not blocker, and what it blocks>
```

## Worked examples: BUG-001 to BUG-004 (real open bugs, no fix claimed)

Build ID for all four: not supplied to Worker 4 (Head-reported
integrated app). Frequency: not run on real modules by Worker 4.
Status for all four: open, fix/decision Head-side.

### BUG-001 elder cap conflict (blocker-class)
- Test ID: tests/elder-validation.test.ts; tests/negative-security.test.ts
- Locked rule (D30 corrected): elder max 15 seconds, max 512 KB,
  types audio/webm, audio/mp4, audio/ogg only.
- Expected: 16s or >512 KB elder input rejected everywhere.
- Actual (Head-reported): audio/elderVoice.ts has
  ELDER_MAX_DURATION_SEC 20 and ELDER_MAX_SIZE_BYTES 5MB, while
  data/constants.ts carries locked 15000ms / 512*1024.
- Reproducing input: durationMs 16000; sizeBytes 512*1024+1.
- Contract vs implementation: implementation file disagrees with
  locked contract; which path enforces is UNVERIFIED.
- Blocker status: blocker-class; claims row 16 NOT YET VERIFIED.

### BUG-002 closing-sam stored value (open)
- Test ID: tests/d23-d26-evidence.test.ts; tests/scheduler-evidence.test.ts
- Locked rule (D23/D29): closing-sam grid 32; stored t_ms integer,
  MAX_T_MS 10666, 10667 rejected.
- Expected: stored closing-sam and playback boundary agree.
- Actual (Head-reported): audio grid 32 = 10666.67 float; data
  clamps stored t_ms to 10666; onBoundarySam true only within
  1e-6 of 10666.67, so false on stored shape.
- Reproducing input: raw hit at layer end (LAYER_MS-1) stores 10666.
- Contract vs implementation: audio and data layers disagree by
  0.67ms; reconciliation UNVERIFIED.
- Blocker status: not blocker; playback boundary flag affected.

### BUG-003 sound case mapping (downgraded, real-run UNVERIFIED)
- Test ID: tests/constants-evidence.test.ts
- Locked rule (D27): stored sounds lowercase dha/ge/na, sa/re/ga/pa,
  taali; tihai sequence Dha/Ge/Na capitalised.
- Expected: stored lowercase reaches engine correctly.
- Actual (Head-reported): integration/realAdapters.ts capitalises
  dha/ge/na to Dha/Ge/Na, taali stays lowercase.
- Reproducing input: stored event sound "dha" in tihai check.
- Contract vs implementation: mapping exists on real path per Head
  evidence; no real run output seen by Worker 4.
- Blocker status: not blocker; downgraded, UNVERIFIED until run.

### BUG-004 audio validator vs data validation (decision pending)
- Test ID: tests/events-validation.test.ts; tests/name-validation.test.ts
- Locked rule (D29/D28): MAX_EVENTS 64, duplicate key t_ms:sound,
  name/area 1-40 code points.
- Expected: one validation behaviour on the real path.
- Actual (Head-reported): audio/validator.ts reference fixture has
  max 33 events, duplicate-grid rejection even if sound differs,
  coordinate-like name rejection, plain-length name check.
- Reproducing input: 34 valid events; same t_ms two sounds.
- Contract vs implementation: two implementations disagree; which
  enforces on real path UNVERIFIED. Data tests not bent to fixture.
- Blocker status: not blocker; Head decision pending.

Re-audit 2026-12-30: bug table 9 columns, per-bug detail
template plus 5 added required fields (test ID/file,
decision/locked rule verbatim, reproducing input exact,
contract vs implementation, blocker status). Four worked
examples BUG-001 to BUG-004, all open, fix/decision
Head-side, no fix claimed. Severity/blocker: BUG-001
blocker-class; BUG-002 not blocker; BUG-003 not blocker,
downgraded; BUG-004 not blocker, Head decision pending.

Re-audit 2026-12-30: bug table 9 columns, 5 added
required fields, four examples open, fix claimed 0,
BUG-001 blocker-class, BUG-002 not blocker, BUG-003
not blocker downgraded, BUG-004 not blocker Head
decision pending.

Re-audit 2026-12-30: bug table 9 columns, added required fields 5,
four examples open, fix claimed 0.
