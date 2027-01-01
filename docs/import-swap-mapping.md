# Silsila — Import-Swap Mapping to Real Exports (Worker 4)

Head-supplied real paths/exports (integrated app src). Worker 4
has not seen the app; signatures/shapes beyond names are
UNVERIFIED until code or type definitions reach Worker 4.
No assertion weakened, no test skipped/deleted. Where a name or
shape differs, an adapter in tests/ (Worker 4 folder) is preferred
over changing assertions; where the real contract differs from an
assumption, the test changes to the real contract and the change
is recorded against its D number.

## BUG-001 (blocker-class, recorded not fixed — outside tests/docs)

audio/elderVoice.ts reportedly has ELDER_MAX_DURATION_SEC 20 and
ELDER_MAX_SIZE_BYTES 5MB, while the locked rule is 15 seconds /
512 KB and data/constants.ts reportedly carries the locked values
(ELDER_MAX_BYTES 512*1024, ELDER_MAX_DURATION_MS 15000).
Which value is actually enforced is UNVERIFIED until Head
confirms. Claims row 16 stays NOT YET VERIFIED. Worker 4 tests
keep asserting 15s/512KB; if elderVoice is the enforcing path,
those tests must fail at swap — that failure is the bug signal,
not a reason to weaken assertions.

## Per-file mapping (76 tests)

### tests/quantizer.test.ts — 13
Real: audio/quantizer.ts BPM, MATRA_MS, HALF_MATRA_MS, CYCLE_MS,
LAYER_MS, quantize, toLayerEvent, isValidStoredTime.
- Direct swap: BPM/MATRA_MS/HALF_MATRA_MS/LAYER_MS constants.
- Name mismatch: quantizeHit -> quantize (adapter if return shape
  {t_ms, raw_offset_ms} matches; shape UNVERIFIED, D23).
- quantizeLayerHit -> toLayerEvent + isValidStoredTime (adapter;
  count-in/end rejection D25 UNVERIFIED).
- COUNT_IN_MS has no named real export: derive 4*MATRA_MS in
  adapter or ask Head. Do not invent an export.
Verdict: adapter needed; 13 tests portable once shapes confirmed.

### tests/theka-tihai.test.ts — 7
Real: audio/tihai.ts TIHAI_SEQUENCE, TIHAI_SPACING_MS,
tihaiExpected, checkTihai, TihaiGuide. No theka export named.
- Tihai sequence/spacing: direct if values match (D26 spacing
  evidence still needed verbatim).
- thekaAt/isSam/isKhali/THEKA: no real counterpart named —
  PENDING; either Head points to theka source or those assertions
  stay on the double and are labelled as such.
Verdict: partial; tihai adapter, theka pending.

### tests/layer-rules.test.ts — 12
Real: audio/validator.ts validateLayerPayload, validateAppend;
data/validation.ts validateLayerInput, validateEvents;
data/types.ts MehfilLayer, Mehfil, SilsilaError.
- validateLayerPayload: same name, direct swap candidate
  (return shape UNVERIFIED: string[] vs SilsilaError?).
- addLayer (first-wins, same-name, empty layer): maps to
  validateAppend if it enforces those rules; shape UNVERIFIED.
- Layer/Chain types -> MehfilLayer/Mehfil (adapter type aliases;
  field names UNVERIFIED, D27/D34).
Verdict: adapter needed; rules coverage portable if
validateAppend enforces Head decisions.

### tests/privacy-claims.test.ts — 5
Real: data/types.ts LayerEvent; data/validation.ts validateText.
- escapeForDisplay / findPrivacyViolations / eventFieldNames:
  no real counterpart named. Text-only rendering may live in UI
  (outside tests/docs). PENDING Head pointer.
Verdict: stays on double until real rendering/validation entry
point is named; claims rows unchanged.

### tests/negative-security.test.ts — 13
Real: data/validation.ts normalizeName, validateText,
validateEvents, validateLayerInput, validateElderInput,
isOnHalfMatraGrid; data/constants.ts MAX_NAME_CHARS 40,
ELDER_MAX_BYTES 512*1024, ELDER_MAX_DURATION_MS 15000,
ELDER_CONTENT_TYPES, MAX_EVENTS 64.
- Elder/name limits: direct values match locked rules.
- normalizePlayerName -> normalizeName (adapter).
- MAX_EVENTS: real 64 vs double 512. D29 evidence now points to
  64; tests asserting 512 must change to 64 at swap, recorded
  against D29. This is a contract correction, not a weakening:
  the cap assertion stays, the number follows the real contract.
- BUG-001 may make elder tests fail via elderVoice path.
Verdict: adapter + one recorded contract correction (512 -> 64).

### tests/fixtures.test.ts — 6
Real: data/types.ts LayerEvent, LayerInput, MehfilLayer, Mehfil;
data/constants.ts ROLES, SOUNDS_BY_ROLE, AREA_LABELS.
- Fixtures stay synthetic; they must satisfy real types.
  Field names (playerName/areaLabel/createdAt vs real) UNVERIFIED.
- AREA_LABELS: the 18 chips can finally be checked once values
  are supplied verbatim.
Verdict: type adapter; fixture data unchanged in spirit.

### tests/scheduler.test.ts — 6
Real: audio/schedule.ts ScheduledHit, buildPlaybackSchedule,
panForLayer.
- createScheduler(clock)/scheduleTake/schedulePlayback/log ->
  buildPlaybackSchedule (adapter: build schedule, assert hit
  times incl. grid + 0.5*offset, factor 0.5 locked).
- ScheduledHit same name; field names UNVERIFIED (D33).
- panForLayer is new surface: add tests only after Head states
  expected pan behaviour; do not invent.
Verdict: adapter needed; S4/S6/S7 assertions portable if hit
times are exposed.

### tests/fuzz-boundaries.test.ts — 8
Real: same validation/constants as negative-security.
- Elder exact boundaries, name 1/40/41, control/bidi, content
  types: direct via validateElderInput/validateText if shapes
  allow; return shape UNVERIFIED.
- BUG-001 applies.
Verdict: adapter needed.

### tests/property-invariants.test.ts — 6
Real: audio/quantizer.ts quantize/isValidStoredTime,
audio/schedule.ts buildPlaybackSchedule.
- Quantizer invariants via quantize adapter; scheduler invariant
  (start + t_ms + 0.5*offset) via buildPlaybackSchedule adapter.
Verdict: adapter needed; seeds/counts unchanged.

## Counts

- Direct/adapter portable once shapes confirmed: quantizer 13,
  layer-rules 12, negative-security 13, fuzz 8, scheduler 6,
  property 6, fixtures 6 = 64.
- Partial (theka pending): theka-tihai 7.
- Staying on double until entry point named: privacy-claims 5.
- Total 64 + 7 + 5 = 76. No test deleted or skipped.

## Needed from Head

1. Signatures/return shapes for quantize, toLayerEvent,
   validateLayerPayload, validateAppend, validateElderInput,
   buildPlaybackSchedule, ScheduledHit fields, Mehfil/MehfilLayer
   fields (verbatim types close D27/D33/D34).
2. Theka source location, or confirmation it is UI-only.
3. BUG-001: which elder limits are enforced; fix in app folders
   by Head/workers, then Worker 4 re-runs elder tests.
4. Confirmation MAX_EVENTS 64 is the D29 contract (then tests
   change 512 -> 64 with the correction recorded).
5. A way for Worker 4 to run the swapped suite (files here or
   Head-run with full output). Worker 4 does not push/merge.

## Update: Head signatures received, swapped files prepared

- tests/support/real-adapter.ts maps Head-supplied real exports
  (quantize, toLayerEvent, THEKA/THEKA_GROOVE from audio/clock.ts,
  COUNT_IN_MS/COUNT_IN_MATRAS, buildPlaybackSchedule, panForLayer,
  validateLayerPayload, validateAppend, Mehfil/MehfilLayer/
  LayerEvent fields, validation/constants) to suite names.
  Integration-only; not run here (real modules not in this
  workspace). Assumed layout tests/ beside src/; Head adjusts prefix.
- quantize returns null outside [0, LAYER_MS): D25 rejection
  behaviour now evidenced for the quantizer; player-visible
  behaviour still UNVERIFIED.
- D29 cap decided: MAX_EVENTS 64. Double and tests corrected
  512 -> 64, correction recorded in decision-log.
- panForLayer tests added (4): centre for <=1 layer, -0.35/0/+0.35
  for three, extremes for two, monotonic. Suite now 80.
- BUG-001: locked 15s/512KB stands, tests assert it; elderVoice
  20s/5MB fix is Head-side; enforcement UNVERIFIED until fixed
  and re-run.
- Counts now: real-shape ready via adapter 75 (all except
  privacy-claims 5, rendering entry point still unnamed);
  theka-tihai 7 now portable (THEKA source named). Total 80.
  No assertion weakened, none skipped/deleted.
- Suite run here: 80/80 against the reference double (local shim,
  npm/Vitest unavailable here). Real-module run is Head integration;
  until its output reaches Worker 4, real code stays UNVERIFIED
  by Worker 4 and claims rows stay NOT YET VERIFIED.

## Update: privacy entry point + D29 validateEvents evidence

- Privacy: playerName/areaLabel render as React text (CapsuleScreen
  text node, InviteScreen text, RouteMap SVG text + aria label);
  no dangerouslySetInnerHTML in Head's evidence. Privacy-claims 5
  now map to real-shape: text-node rendering is the mechanism the
  escaping assertions protect. Still manual/device: visual check
  on a real phone that markup-like names show as text in all three
  surfaces, screen-reader aria label reading, SVG text overflow.
  Claims rows stay NOT YET VERIFIED until that evidence exists.
  Counts: real-shape ready 80/80, double-only 0 (adapter/manual
  evidence still required; ready is not verified).
- D29: validateEvents evidence aligned in double + new
  tests/events-validation.test.ts (6 tests): 1..64 events, exact
  keys, integer t_ms/raw_offset_ms, |offset| <= 167, half-matra
  grid, unsorted rejected, duplicate t_ms not rejected in
  evidenced lines. Exact MAX_T_MS, grid tolerance and seen-set
  use remain UNVERIFIED. Suite now 86.

## BUG-002 (recorded, fix Head-side)

Audio closing-sam is grid 32 float 10666.67; data layer
quantizeToHalfMatra clamps stored t_ms to 10666 and validateEvents
rejects 10667. Stored closing-sam is therefore 10666, not exempt.
Whether audio grid 32 and data clamp 10666 reconcile at playback
(possible 0.67ms difference) is UNVERIFIED until integration
confirms. Worker 4 tests assert stored 10666. Fix, if needed, is
Head-side; Worker 4 does not fix app folders.

## BUG-003 (recorded, UNVERIFIED impact)

Stored sounds are lowercase (dha/ge/na, sa/re/ga/pa, taali) while
the tihai sequence is Dha/Ge/Na capitalised. Whether any real path
compares them case-sensitively (checkTihai input, playback lookup,
validation) is UNVERIFIED until Head confirms; adapter must state
the case mapping explicitly at integration. Worker 4 fixtures/
double historically use capitalised bols for display; stored-shape
tests now assert lowercase. Fix, if needed, Head-side.

BUG-003 status update: downgraded — integration/realAdapters.ts
evidenced to capitalise stored lowercase for the engine, taali
always lowercase, tihai dha/ge/na -> Dha/Ge/Na. Mapping tests
added. Still UNVERIFIED until the real integration run output
reaches Worker 4.

## BUG-002 impact update (2026-12-30, D33 evidence)

- ScheduledHit fields: atMs, role, sound, layerIndex, cycleIndex, onBoundarySam, pan. onBoundarySam true only when t_ms equals LAYER_MS (10666.67) within 1e-6. Stored closing-sam is 10666, so onBoundarySam is false on the stored shape until BUG-002 is reconciled. Fix is Head-side; test asserts the current false so the reconciliation is visible when it lands. Sort: atMs then layerIndex. Pan per hit from panForLayer.

## BUG-004: audio/validator.ts vs data validation divergence (2026-12-30)

audio/validator.ts is a reference fixture and diverges from data
validation in several places. Which side enforces on the real path
is UNVERIFIED; fix/decision is Head-side. Data-side tests stay as
they are until Head decides; do not bend them to the audio fixture.

| Rule | audio/validator.ts (fixture) | data validation (tests assert this) |
|---|---|---|
| Max events per layer | 33 | 64 (MAX_EVENTS) |
| Second hit on same grid | duplicate-grid rejected even if sound differs | same t_ms, different sound allowed; duplicate key is t_ms:sound |
| Name looks like coordinates | rejected | no such rule evidenced |
| Name length counting | trim, then plain length, max 40 | trim, then code points (spread), 1..40 |

validateAppend error names: role-already-present,
same-player-twice-in-a-row, mehfil-complete.

## Stale-value audit (2026-12-30)

Grep over docs/ and tests/ for elder 10s/2MB, quantized only,
name max 80, MAX_EVENTS 512 or 33, tihaiEvents: 24 hit lines.
- 15 in correction/history/rationale notes (decision log,
  import-swap mapping, head decision brief, pending list,
  double/test comments recording the 512 -> 64 correction).
- 3 in "no stale values" audit statements (test plan, manual QA).
- 1 test asserting tihaiEvents is absent (D34).
- 4 BUG-004 / mutant references to audio-fixture 33.
- 1 stale current rule found and fixed:
  integration-regression-checklist D29 row said 512 events;
  now 64 with duplicate t_ms:sound rule.
Remaining stale current-rule hits: 0.

## Stale-value re-grep (2026-12-30)

18 hit lines for elder 10s/2MB, quantized only, name max
80, MAX_EVENTS 512 or 33, tihaiEvents: 5 audit statements,
5 correction/history notes, 2 bug/mutant references, 2
tihaiEvents-absent assertions, 4 false positives (10x
repeat, 10 smoke checks, 10 steps). Stale current-rule
hits: 0.

## Adapter import-prefix dry-check design (2026-12-30)

Assumed layout: tests/ beside src/. The adapter carries
9 prefix-sensitive import lines across 8 real modules
(quantizer twice, clock, tihai, schedule, validator,
types, validation, constants), all in 1 file, so a prefix
change touches 1 file and 9 lines. Bridge aliases: 2
(quantizeHit, MAX_EVENTS_PER_LAYER). The validateEvents
role argument and isSam/isKhali index bridge are recorded
in this mapping, not yet coded in the adapter. Design
only: real modules not run here, UNVERIFIED.

## Final stale grep (2026-12-30)

Pattern hits: 77 files 0, 52 docs 0, 10 seconds 2,
2 MB 3, quantized only 4, 512 events 1, tihaiEvents 7.
14 unique lines, all correction, history, audit or
absent-assertions. Stale current rule 0.

Stale re-grep 2026-12-30: 77 files 1, 52 docs 1,
10 seconds 3, 2 MB 4, quantized only 5, 512 events 2,
tihaiEvents 8; total hits 24, unique lines 16. All
correction/history/audit/absent-assertion lines.
Stale current rule 0, false positives 0.

Adapter bridge completion design re-check 2026-12-30:
9 prefix-sensitive import lines, 8 real modules, 1
file touched by prefix change, 2 bridge aliases.
validateEvents role-argument bridge and isSam/isKhali
index bridge recorded here, not yet coded in adapter.
Design only, real modules not run, UNVERIFIED.

Stale-values re-grep 2026-12-30: old values only in
correction/history/audit notes; stale current rule 0;
false positives 0.

Adapter bridge re-check 2026-12-30: 9 prefix-sensitive
import lines, 8 real modules, 1 file touched by prefix
change; design only, UNVERIFIED.
