# Silsila — Integration Report

Updated: 2026-12-31 ~01:10 PKT. One runnable local app at `~/workspace/silsila/app`.
User directive 2026-12-31 01:00 PKT: pause long soak tests, fold latest work
from all workers into one app, re-verify today, then push to Git.
Not pushed by integration engineer; Head pushes branch/PR. No merge.

## Folded in this pass (exact versions actually in shared folders)

- Worker 1 **v47** (`silsila-worker1-v47.zip`, shared 21:05 PKT 30 Dec):
  changed `src/app` + `src/ui` code, new `capture.ts`, `sanitizeMehfil.ts`,
  `shareText.ts`, check scripts into `tests/check-*.mjs`, index skeleton +
  critical first-paint CSS merged into `index.html`, twitter meta added.
  v49 was reported in text but was NOT in shared at fold time — not folded.
- Worker 2 **Build 180** tarball (~00:59 PKT): production-code changes since
  Build 22 only — `audio/clock.ts`, `audio/elderVoice.ts`, `audio/engine.ts`,
  `audio/validator.ts`, `input/cameraInput.ts`, `input/gestureEngine.ts`,
  `input/landmarks.ts`. Soak/adversarial test bulk and demo WAVs excluded.
- Worker 3 **consolidated4** (`silsila-worker3-consolidated4.zip`, shared
  23:14 PKT 30 Dec): full `src/data` incl. new `rpc-result.ts`, attach-elder
  client method, idempotency/pending-token logic, all data tests,
  `amplify.jsonc`, migrations, verification docs into
  `docs/worker3-verification/`. consolidated16 was reported but was NOT in
  shared at fold time — not folded.
- Worker 4 **qa-pack-2137e66d** (~01:00 PKT): 22 QA test files + support into
  `tests/`, 53 docs into `docs/`. Suite still runs against the reference
  double (see real-swap result below); flow-smoke runs against real mock.

123 files changed/added vs pre-fold tree (92 new, 31 modified).

## Mismatches fixed during fold

1. Worker 3 client statically imported `@aws-amplifygen3/backend-client-js`
   and used `.js` import specifiers. Restored dynamic import (local mode
   never loads the SDK), async `createSilsilaClient`/`FromEnv`, `.ts`
   specifiers throughout `src/data`.
2. Worker 1 v47 `navigation.ts` lacked the error screens App uses
   (`save-error`, `elder-error`, `delete-error`, `load-timeout`). Added to
   `FlowScreen` type and `safeBackScreen` known list.
3. Duplicate JSX attributes in `screens.tsx` invitee-name input removed.
4. `engine.ts` getOutputTimestamp cast; stale `@ts-expect-error` in
   `cameraInput.ts` removed (MediaPipe dependency present).
5. Fonts: no woff2/woff/ttf exists in any worker pack (checked). Removed
   dead `@font-face` rules pointing at missing `/fonts/*.woff2`; system
   stacks in tokens.css render. Build font warnings gone. Restore
   self-hosted Yatra One + DM Sans (OFL) if files are supplied; no download
   was invented.

Rules preserved: lowercase stored sounds, `taali` exact, adapter casing map;
deferred creation; example Saddar→Lyari non-destructive; elder locally
persisted, cloud elder-after-create RPC still pending AWS (client method
folded, server RPC unverified); local mode SDK-free; keherwa 90 BPM,
2 cycles, half-matra quantize + raw offset, tihai ninth on sam; same-player
and locked-layer rules in data layer + tests.

## Evidence (run by integration engineer, 2026-12-31)

- `npm run typecheck` — PASS.
- `npm test` (Vitest) — 23 files, **160/160 PASS** (159 QA + flow-smoke:
  create Saddar → add Lyari → idempotent retry no duplicate → add North
  Nazimabad taali → complete → reload 3 layers).
- `npm run test:node` — **172/172 PASS** (audio/input/data node tests,
  incl. Worker 3 attach-elder, races, fuzz, payload, replay suites).
- Worker 1 check scripts (8 suites, run in v47 pack) — **275 PASS, 0 FAIL**.
- `npm run build` — PASS, no font warnings. Main JS 284.01 kB / gzip
  89.20 kB; CapsuleScreen 2.65 kB / gzip 1.15 kB; CSS 8.12 kB / gzip
  2.42 kB; index.html 2.77 kB / gzip 1.11 kB.
- Preview smoke: `/` HTTP 200, `/mehfil/example` HTTP 200, correct title.
- Secret scan (key/secret/password patterns): no credential values found.
- WAV files in tree: **0**. Tree: 225 files, 1.7 MB excl. node_modules/dist.
- MIT LICENSE, README.md, CREDITS.md, .gitignore present.

## Real-module QA swap attempt (honest result)

Swapping QA imports from reference double to `tests/support/real-adapter.ts`
was tried: **38/160 pass, 122 fail** — the adapter does not yet cover the
suite's shapes (e.g. elder validation input shape). Swap reverted; suite
remains reference-double evidence, NOT real-module verification. Worker 4
import-swap remains open work.

## UNVERIFIED

- Worker 1 v49 and Worker 3 consolidated16 (not in shared at fold time).
- Real phone: touch, camera/MediaPipe detection, latency, audio feel, 360px.
- Sound quality by ear; final check is the user's.
- AWS: signup activation pending card (~2027-01-03/04); Amplify deploy, live
  URL, two-device cloud chain, elder-after-create server RPC, Basic pause.
- Self-hosted fonts (files absent); WhatsApp share-card rendering.
- Real family/elder chain proof (judge proof gap).
- QA suite against real modules (38/160 on attempted swap).

## Next

Head: branch push + PR per PUSH-MANIFEST.md (no direct main, merge only with
user permission), user final-product check, AWS activation sprint.

## Post-push integration fix (2026-12-31 ~10:03 PKT, Head hourly check)
- Worker 2 `ELDER-CAPS-PATCH.md` (shared 09:18 PKT) folded locally:
  `src/audio/elderVoice.ts` caps now 15s / 512 KB, mime webm/mp4/ogg only,
  matching data-layer `ELDER_MAX_BYTES`/`ELDER_MAX_DURATION_MS`.
  Previously 20s / 5 MB / +mpeg/wav — a 16s or >512KB elder line passed audio
  validation but would fail backend rule.
- Head re-verified after patch: typecheck PASS, node tests 172/172,
  Vitest 160/160, build PASS.
- NOT yet pushed: this fix + this report note differ from branch
  `silsila-app` commit 0253059 / PR #1. Next branch push needs user go-ahead
  (Git push category); no merge, no direct main.

## Worker 1 v48–v50 fixes reconstructed Head-side (2026-12-31 ~14:19 PKT)

Worker 1's v50 pack was not in the shared folder (only v47), and was not
requested as an attachment. The four worker-reported v48–v50 defect classes
were reconstructed directly in the integrated app from the folded v47 base:

1. **Route-map crash** (`src/ui/RouteMap.tsx`): v47 hard-coded 3 points, so
   a 4th stop dereferenced `points[i]` undefined and crashed the capsule.
   Points are now generated for any stop count inside the viewBox; malformed
   stops are sanitized/defaulted instead of crashing.
2. **Long-label overflow** (`RouteMap.tsx`, `src/app/screens.tsx`,
   `src/ui/tokens.css`): 40-char area/player labels centre-anchored near SVG
   edges spilled off-canvas. Labels now truncate with ellipsis (full text in
   aria-label + `<title>`), anchor inward at edges; review name input capped
   at 40 chars like area/invitee; capsule/role/share/chip CSS wraps anywhere.
3. **Dead recovery button** (`src/app/App.tsx`, `src/app/navigation.ts`,
   `screens.tsx`): save-error retry no-opped when no pending take existed,
   and load-timeout retry no-opped after an example-load failure (no
   deep-link id). Retry now always acts (back to take / retries the actual
   load target incl. example); error screens no longer restore bare on
   refresh/back; in-flight retry disables visibly instead of swallowing taps.
4. **Stuck highlight** (`App.tsx`, `src/app/CapsuleScreen.tsx`,
   `RouteMap.tsx`, `src/ui/TaalRing.tsx`): route-stop highlight stayed lit
   after playback ended and across screens; playhead/hit highlights persisted
   outside practice/record. Highlights now clear on playback end/error and
   screen change; out-of-range/NaN active indices normalize to none.

Tests: new `tests/worker1-v50-reconstruction.test.ts` (10 tests) covering all
four classes. Rules preserved: lowercase storage sounds, `taali` exact,
deferred creation, local mode SDK-free, elder caps 15s/512KB webm/mp4/ogg
(unchanged, re-checked in `elderVoice.ts`/`data/constants.ts`).

Evidence (run Head-side, 2026-12-31): typecheck PASS; `npm test` 24 files
**170/170 PASS** (160 prior + 10 new); `npm run test:node` **172/172 PASS**;
`check-navigation.mjs` and `check-recovery.mjs` ALL PASSED; build PASS —
main JS 284.74 kB / gzip 89.40 kB, CapsuleScreen 3.73 kB / gzip 1.63 kB,
CSS 8.32 kB / gzip 2.46 kB.

Still UNVERIFIED: whether these match Worker 1's actual v48–v50 diffs
(reconstructed from reported defect classes, not the code); real
phone/360px rendering of long Urdu labels; camera/latency/sound; AWS/live
chain; QA-on-real-modules. Not pushed — branch push needs user go-ahead;
no merge, no direct main.

## Recovery-copy follow-up closed (2027-01-01 ~05:03 PKT, Head hourly check)
- `src/audio/recovery.ts` elder-invalid copy now says 15 seconds / 15 second
  (was 20), matching elder caps 15s/512 KB. Head re-verified: typecheck PASS,
  Vitest 170/170 PASS. No new worker pack in shared folders this hour; no new
  file-accept cards (12 old Worker 3 cards from 2026-12-30 still pending,
  user need not accept). Local fixes still not pushed — branch push needs
  user go-ahead; no merge, no direct main.

## Worker 1 behaviour checklist verified/fixed (2027-01-01 ~09:17 PKT, Head-side)

Worker 1's observable-behaviour checklist arrived via the worker
conversation (v50 still held worker-side, no attachment requested).
Each item checked against the local integrated app; gaps fixed locally:

1. **360px harmonium pads one row** — WAS BROKEN (88px min-width + wrap =
   3+1 at 360px). `.tap-pads` now `flex-wrap: nowrap`, `.tap-pad`
   `flex: 1 1 0; min-width: 0` (`src/ui/tokens.css`): 4 pads ≈71px each
   in the 320px content width, above the 44px target minimum.
2. **Urdu capsule rows RTL + tihai route order** — names/areas now wrapped
   in `<bdi>` in capsule rows/lead (`src/app/CapsuleScreen.tsx`) and the
   tihai route line (`src/app/screens.tsx`), so Urdu script renders in its
   own direction without reordering the row; layer/route order preserved.
3. **Bad payload 4th stop** — reconstruction rendered any stop count;
   now `sanitizeStops` caps at first 3 (`MAX_ROUTE_STOPS`, `RouteMap.tsx`),
   capsule/tihai render only first 3 layers, long names truncate with
   ellipsis inside the map (full text in aria-label/`<title>`). No crash.
4. **Save-error "Try saving again"** — label was "Back to my take" when the
   pending take was lost; now always "Try saving again" (`src/app/App.tsx`):
   lost take → review screen, kept take → retries `attemptSave(pending)`.
5. **No stop lit after playback** — already correct: `setActiveStop(-1)`
   in `finally` after `playRoute`, cleared on screen change; now test-locked.
6. **Ring centre label >~16 chars condenses** — WAS MISSING; new
   `condenseCentreLabel` (max 16, ellipsis, full text in `<title>`) in
   `src/ui/TaalRing.tsx`.
7. **Empty route announcement** — already correct: aria-label exactly
   "Route: no layers yet"; now test-locked.

Tests: new `tests/worker1-behaviour-checklist.test.ts` (10 tests, incl.
server-rendered markup checks); one expectation updated in
`tests/worker1-v50-reconstruction.test.ts` for the first-3-stops rule.
Evidence (run Head-side, 2027-01-01): typecheck PASS; `npm test` 25 files
**180/180 PASS** (170 prior + 10 new); `npm run test:node` **172/172 PASS**;
`check-navigation.mjs` + `check-recovery.mjs` ALL PASSED (check-edge /
check-routes still reference pack-only files `index-head.html` /
`preview.html` absent from the integrated app — pre-existing, unchanged);
build PASS — main JS 285.02 kB / gzip 89.52 kB, CapsuleScreen 3.82 kB /
gzip 1.65 kB, CSS 8.32 kB / gzip 2.47 kB. Rules re-checked: `taali` exact,
lowercase storage sounds, elder caps 15s/512 KB in both places.

Still UNVERIFIED: real 360px device rendering, real screen-reader
announcement, Urdu shaping on device, camera/latency/sound, AWS/live
chain, QA-on-real-modules, match with Worker 1's actual v50 diff.
Not pushed — these fixes join the elder-caps / v48–v50 / recovery-copy
local fixes awaiting user go-ahead for branch `silsila-app` push;
no merge, no direct main.

## Elder MIME + real-module QA swap (2027-01-01 ~09:20 PKT, Head-side)

- `tests/pan.test.ts` and `tests/elder-validation.test.ts` now import the
  real app modules (`src/audio/schedule.ts`, `src/data/validation.ts`)
  instead of the reference double.
- Real-module run exposed a real bug: elder validation rejected
  `audio/webm;codecs=opus` (the MIME Chrome MediaRecorder commonly
  reports) although the server rule accepts it. Client validation now
  normalizes codec suffix/case to match the server rule, so an elder
  line recorded on a real Chrome phone is not rejected client-side.
- Evidence (re-run Head-side after the behaviour-checklist fixes):
  Vitest 25 files **180/180 PASS**, including elder-validation 5/5 and
  pan 4/4 on real modules. Remaining QA suite still largely
  reference-double evidence; full real-module coverage UNVERIFIED.
- Local only, joins the other local fixes awaiting user go-ahead for
  branch `silsila-app` push; no merge, no direct main.

## QA real-module batch 2 + BOM fix (2027-01-01 ~14:19 PKT, Head-side)

- Four more QA test files swapped from reference double to real modules:
  `name-validation`, `events-validation`, `layer-input`,
  `validate-append`. With pan + elder-validation from the morning,
  6 QA files now run on real modules; 16 remain on the double.
- Real-module run exposed a real bug: name/area validation accepted an
  interior BOM (U+FEFF), against the locked rule. Fixed in
  `src/data/validation.ts`; test-locked in `name-validation.test.ts`.
- Evidence (re-run Head-side): Vitest 25 files **180/180 PASS**.
  Full real-module QA coverage still UNVERIFIED.
- Local only, joins the other local fixes awaiting user go-ahead for
  branch `silsila-app` push; no merge, no direct main.

## QA real-module batch 3 (2027-01-01 ~20:54 PKT, Head-side, local only)

User go-ahead push (branch `silsila-app` commit 5125664, PR #1 open
unmerged) is done; this batch is local work after it and needs a fresh
user go-ahead before any further branch push. No merge, no direct main.

- Six more QA test files swapped from reference double to real modules:
  `constants-evidence` (data/constants + tihai/coach vocabularies),
  `data-shapes` (real mock-client runtime objects + ERROR_MESSAGES),
  `scheduler-evidence` (audio/schedule), `theka-tihai` (audio/clock +
  audio/tihai), `quantizer` (audio/quantizer), `d23-d26-evidence`
  (quantizer + data buildEvent + checkTihai + real mehfil keys).
- Count correction: batch 2 said "16 remain on the double"; by actual
  import grep, 13 files imported the double before this batch and
  **7 remain** now: fixtures, fuzz-boundaries, layer-rules,
  negative-security, privacy-claims, property-invariants, scheduler.
  12 QA files run on real modules (6 earlier + 6 here).
- Legitimate real-vs-double differences, noted in each file, locked
  assertions not weakened: quantize returns null outside the window
  (no throw) and grid-32 closing sam is kept, storage-clamped to
  10666 by buildEvent; tihai starts on sam, ninth hit on next sam,
  spacing fixed at one matra (parametric-spacing case replaced by
  parametric start-sam); isSam/isKhali are 0-based and wrap for
  count-in; schedule consumes engine-case sounds (stored lowercase
  converted by adapter); buildEvent arg order role/sound/raw.
- Bugs found: none in production code this batch. One test-fixture
  fix: elder blob needs real EBML magic bytes — validateElderInput
  correctly rejected a placeholder blob. The stored->engine capitalize
  mapping in realAdapters.ts is not exported, so constants-evidence
  verifies the real vocabularies reconcile under that rule; the
  adapter line itself remains UNVERIFIED.
- Evidence (Head-side): typecheck PASS; Vitest 25 files **180/180
  PASS**; node tests **172/172 PASS**; build PASS (main JS 285.04 kB /
  gzip 89.54 kB, CSS 8.32 kB). Rules preserved: lowercase storage
  sounds, `taali` exact, elder caps untouched.
- Still UNVERIFIED: remaining 7 double files, adapter capitalize
  line, cloud RPC shapes, real phone/camera/latency/sound, live
  URL/two-device chain, real family/elder proof.

## QA real-module batch 4 (2027-01-01, Head-side, local only)

- Remaining 7 double files all swapped to real modules; no test file
  imports `tests/support/reference-implementation.ts` any more
  (grep-clean). The double file itself is left in place, orphaned —
  snapshot pushes cannot delete it from the repo, and
  docs/integration-regression-checklist.md gates its deletion.
  - `privacy-claims` — real mock client stored shapes; injected
    location/image/audio fields are stripped, never stored.
  - `layer-rules` — real mock createMehfil/addLayer + normalizeName.
  - `scheduler` — real thekaInWindow (count-in flag, groove offsets)
    + buildPlaybackSchedule; fixture sounds converted stored->engine
    in-test mirroring realAdapters (adapter line still UNVERIFIED).
  - `property-invariants` — real quantize/buildPlaybackSchedule/
    thekaInWindow; existing seeded cases rewired, no new fuzz round.
  - `fixtures` + `tests/fixtures/synthetic-fixtures.ts` — real
    LayerInput shapes, lowercase stored sounds, integer t_ms;
    max-events fixture rebuilt as 32 grid points x dha/ge because the
    data layer rejects duplicate t_ms+sound keys.
  - `negative-security` — real validateLayerInput + mock + elder
    constants.
  - `fuzz-boundaries` — existing boundary cases on real
    validateElderInput (magic bytes, integer-ms duration) +
    validateLayerInput; no new fuzz execution (pause respected).
- **Real bug found and fixed:** `validateText`, `validateEvents` and
  `validateLayerInput` in `src/data/validation.ts` threw TypeErrors
  on malformed runtime types (numeric name, null payload, null
  event) instead of rejecting. Runtime guards added; locked by
  negative-security/fuzz-boundaries malformed cases.
- Legitimate differences noted per file, locked assertions kept:
  missing-role-only adds; same-player by secret hash OR normalized
  name (different name on same device secret still blocked);
  createdAt server-assigned and extra top-level fields stripped
  (event keys exact); duplicate t_ms allowed, duplicate t_ms+sound
  rejected; theka spacing includes groove microtiming; playback pan
  re-centres when a layer is added; display safety is React text
  rendering (no dangerouslySetInnerHTML in src/), not an escape fn.
- Evidence (Head-side re-run): typecheck PASS; Vitest 25 files
  **182/182 PASS**; node tests **172/172 PASS**; build PASS (main JS
  285.16 kB / gzip 89.58 kB, CSS 8.32 kB). Rules preserved: lowercase
  storage sounds, `taali` exact, elder caps 15s/512 KB, local mode
  SDK-free, no exact location.
- Remaining double count: **0 test files** (orphaned support file
  only). Still UNVERIFIED: adapter capitalize line, cloud RPC
  shapes, real phone/camera/latency/sound, live URL/two-device
  chain, real family/elder proof.
- Local only, ahead of main (batch 3 + batch 4 + validation guard);
  next push/PR needs user go-ahead. No push/merge/GitHub contact.
