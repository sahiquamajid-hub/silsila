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
