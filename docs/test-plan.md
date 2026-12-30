# Silsila — Test Plan (Worker 4, first step)

Status: DRAFT for Head (Pookie) review. No code pushed, nothing merged.
Scope of this document: quantizer, score/theka, guided tihai, and layer rules,
plus the manual checks that automated tests cannot settle.
Anything needing a real phone, camera, or a human ear is **UNVERIFIED**
until the user tests it on a real device.

## 1. Fixed rules under test (source of truth for every case below)

- Keherwa, 8 matras: `Dha Ge Na Ti | Na Ka Dhi Na`
  - Sam = matra 1. Khali = matra 5.
  - Backing theka plays all 8 matras.
- Tempo 90 BPM. One matra = 60,000 / 90 = **666.67 ms** (rounded for display;
  tests must not hard-code a rounded value as exact — see §2.1).
  Half matra = 333.33 ms. One cycle = 5,333.33 ms.
- A layer = 4-beat count-in, then 2 cycles (16 matras, 10,666.67 ms of
  playable time after count-in).
- Quantize each hit to the nearest half matra; keep the raw timing.
- Guided tihai: `Dha Ge Na` three times; the ninth hit lands on sam.
- Layer event: `{ t_ms, role, sound, raw_offset_ms }`; layer also stores
  `playerName`, `areaLabel`, `createdAt`.
- Only the elder voice line is an audio file. All other sounds are
  synthesised / triggered, not stored recordings.
- Roles and sounds only:
  - Dholak: Dha, Ge, Na
  - Harmonium: Sa, Re, Ga, Pa
  - Taali: (clap)
- Any area can answer any area.
- The same player cannot add two layers in a row.
- Earlier layers are locked once added.
- Camera frames stay on the device. No exact location is stored.
- Links are unlisted; the creator can delete a chain.
- Playing needs no login, no realtime server, no paid AI service.
- Sounds and art are original or openly licensed, listed in CREDITS.md.
- A non-musician should be able to add a layer within 60 seconds with the
  Guided Taal Coach (ghost hand / beat cues may be shown).
- First-time visitors get a clearly labelled example mehfil.

Out of scope, so **not** tested as features (only tested as absent where
cheap): live multiplayer, user accounts, social feed, extra instruments,
AI composing.

## 2. Quantizer

### 2.1 Precision rule to agree before writing assertions
666.67 ms is a rounded display value. Tests should derive expected times
from BPM (`60000/90`) and compare with a tolerance (suggest ±1 ms for
stored `t_ms`, exact equality only for grid indices), otherwise rounding
drift across 16 matras will produce false failures. **Decision needed from
Head:** is `t_ms` stored as the quantized grid time, with `raw_offset_ms`
= raw − quantized? This plan assumes yes; if the shared type means
something else, the cases in §2.2 flip sign and must be updated before
automated tests are written against them.

### 2.2 Cases
For each role (Dholak, Harmonium, Taali) — quantization must not depend
on role or sound:

| # | Input (relative to cycle start) | Expected |
|---|---|---|
| Q1 | Exactly on each matra 1–8 | Stays on that matra; `raw_offset_ms = 0` |
| Q2 | Exactly on each half matra (x.5) | Stays on that half matra; offset 0 |
| Q3 | 1 ms after a grid point | Snaps back to that point; offset +1 |
| Q4 | 1 ms before a grid point | Snaps forward to that point; offset −1 |
| Q5 | Exactly halfway between two grid points (quarter matra, 166.67 ms from each) | **Tie-break must be specified by Head** (earlier or later). Test asserts whichever rule is chosen, and the same rule at every position |
| Q6 | Just inside / just outside the halfway point (±1 ms) | Snaps to the nearer point in each direction |
| Q7 | Hit during the 4-beat count-in | Not recorded as a layer event (or recorded but excluded — **specify**); must not appear in playback |
| Q8 | Hit before count-in ends / at the exact count-in→cycle boundary | Boundary hit belongs to matra 1 of cycle 1, offset measured from there |
| Q9 | Hit in cycle 2 (matras 9–16 of the layer) | Quantizes within cycle 2; does not wrap into cycle 1 |
| Q10 | Hit after the 2 cycles end | Not recorded; layer still saves cleanly |
| Q11 | Hit in the last half matra that would snap past the end of cycle 2 | **Specify:** clamp to last grid point, drop, or allow t_ms beyond layer length. Test asserts the chosen rule; playback must not schedule past the layer |
| Q12 | Two hits quantizing to the same grid point (same sound) | Both kept, in raw-time order; neither silently dropped or merged |
| Q13 | Two hits on same grid point, different sounds, same role | Both kept; playback order deterministic |
| Q14 | Rapid hits (e.g. 50 ms apart) across a grid boundary | Each quantized independently; no debouncing unless specified |
| Q15 | Empty layer (no hits in 2 cycles) | **Decided by Head:** cannot be saved/shared. At least one intentional event is required; otherwise a clear message tells the user to play something first. Test: save/share blocked, chain unchanged, message shown before any share link is produced |
| Q16 | Raw timing preserved | For every event, `t_ms + raw_offset_ms` reconstructs the raw hit time within ±1 ms |
| Q17 | Negative / zero / NaN / absurdly large timestamps fed to the quantizer | Rejected or clamped, never stored as a valid event, never crashes playback |
| Q18 | Same input run twice | Identical output (pure function, no clock/random dependence) |

### 2.3 Property-style checks (good fit for automated tests)
- Every quantized `t_ms` is a multiple of a half matra (within tolerance).
- `|raw_offset_ms| ≤ quarter matra` (166.67 ms) for every event.
- Quantizing an already-quantized time changes nothing (idempotent).
- Order is preserved: if raw A < raw B then quantized A ≤ quantized B.

## 3. Score / theka playback

| # | Case | Expected |
|---|---|---|
| S1 | Theka pattern | Exactly `Dha Ge Na Ti Na Ka Dhi Na`, in order, one per matra |
| S2 | Sam / khali emphasis | Matra 1 marked sam, matra 5 marked khali, in UI cue and any accent — and no other matra labelled sam/khali |
| S3 | Theka completeness | Backing plays all 8 matras under a sparse layer (e.g. one hit) and in the example mehfil. (An empty layer cannot be saved/shared — Q15 — so S3 does not depend on a savable empty layer) |
| S4 | Tempo | 90 BPM sustained over count-in + 2 cycles; scheduled times derived from one clock origin, no cumulative `setTimeout`-style drift (assert scheduled times, not wall-clock sleeps) |
| S5 | Count-in | Exactly 4 beats before cycle 1; count-in is audible/visible and is not part of the stored layer |
| S6 | Layer playback alignment | A stored event at grid point g sounds at g relative to cycle start, in both cycles, for every role |
| S7 | Multi-layer playback | Layers 1..n sound together, each aligned to the same grid; adding a layer does not shift earlier layers |
| S8 | Role sound sets | Dholak can only emit Dha/Ge/Na; Harmonium only Sa/Re/Ga/Pa; Taali only clap. An event with a sound outside its role is rejected on save and ignored/rejected on load |
| S9 | Example mehfil | Clearly labelled as an example; playing it does not create a chain, does not count as a layer, and a first-time visitor can still start their own |
| S10 | Elder voice line | Optional; plays where placed; a chain without it works; a missing/failed audio file degrades to silence for that line, not a broken chain |
| S11 | Audio unlock | First tap/gesture unlocks Web Audio; no silent-first-cycle bug (manual, real device — UNVERIFIED until user tests) |
| S12 | Sounds feel right (dholak bols recognisable, harmonium in tune, taali not harsh) | Human ear only — UNVERIFIED until user listens |

## 4. Guided tihai

`Dha Ge Na` × 3, ninth hit on sam.

**Spec gap to close before automated tests:** the spacing between tihai
hits is not stated in the fixed rules. The tests below are written
parametrically: whatever spacing Head specifies, hit 9 must land exactly
on sam (matra 1 of the next cycle), and hits 1–8 must fall at the
specified spacing before it. Do not invent a spacing in test code.

| # | Case | Expected |
|---|---|---|
| T1 | Sequence | Exactly 9 hits: Dha Ge Na Dha Ge Na Dha Ge Na |
| T2 | Landing | Hit 9 time ≡ sam (cycle boundary), offset 0 after quantization |
| T3 | Spacing | Hits 1–8 at the specified spacing, counting back from sam; no drift across the three groups |
| T4 | When it appears, and who does it | Only after the third layer is complete; not offered after layer 1 or 2. The guided tihai is performed by the player who added the third layer — not by all three players separately |
| T5 | Guidance | Ghost hand / beat cues show the tihai pattern; a non-musician can follow it (tester sessions, §7) |
| T6 | Player timing off-grid | Player's tihai hits quantize by the same half-matra rule; a hit too far off is handled by a specified rule (accept quantized / prompt retry) — **specify** |
| T7 | Playback | Tihai plays over/after the layers and resolves onto sam, then route playback begins; no gap or overlap glitch at the join (timing assertable; feel is UNVERIFIED until heard) |
| T8 | Skipping | If the player cannot complete the tihai, there is a way forward (retry / skip) that does not lose the three layers — **confirm this exists** |

## 5. Layer rules

| # | Case | Expected |
|---|---|---|
| L1 | Same player twice in a row | **Decided by Head:** best-effort, no-account identity — the same normalized `playerName` cannot add the next layer; chain unchanged, clear message. A different name on the same shared family phone CAN add (device alone is not a blocker). **Limitation, stated plainly:** this is not strong identity proof — anyone can type a different name. Tests: same name blocked; same name with different case/spacing (normalization) blocked; different name on same device allowed; do not test or claim device-level identity |
| L2 | Alternating players | A → B → A is allowed |
| L3 | Earlier layers locked | After layer n is added, layers 1..n−1 cannot be edited or deleted by the next player; API/storage rejects such a write, not just the UI hiding it |
| L4 | Area answering | Any `areaLabel` can follow any other, including the same area twice |
| L5 | Area label privacy | `areaLabel` is a coarse label only; no exact location, coordinates, or address is stored or sent |
| L6 | Event schema | Stored event has exactly `{ t_ms, role, sound, raw_offset_ms }` with valid types/ranges. Layer carries at least `playerName`, `areaLabel`, `createdAt`; internal fields (id, chain reference, etc.) may also exist per backend design — do NOT assert the layer has only those three fields |
| L7 | Only elder line is audio | No per-hit audio blobs in storage; layer payload stays small (assert payload shape/size in test) |
| L8 | Camera privacy | Camera frames never leave the device: no frame/image data in network payloads or storage (assert by inspecting requests in a manual session; automated check = payload schema contains no image fields) |
| L9 | Tap mode parity | Every role/sound reachable by tap; a full chain can be completed with camera denied |
| L10 | Camera permission denied / no camera | Clear fallback to Tap mode, no dead end |
| L11 | Unlisted link | Chain reachable by link without login; not listed/indexed anywhere public in the app |
| L12 | Creator delete | **Decided by Head:** creator token, not an account (token details to be reconciled with backend design). Tests are behavioural: correct token deletes; wrong/missing token cannot delete; after deletion the link no longer plays the chain. Also test: token is not guessable from the public link, and deleting twice / deleting a non-existent chain fails cleanly |
| L13 | Bad link / deleted chain / malformed data | Friendly error, no crash, no partial playback of corrupt events |
| L14 | Concurrent adds | **Decided by Head:** first accepted layer wins. The second person gets a clear 'chain updated / role already taken' message; their layer is never silently overwritten or merged. Test asserts no silent loss, no duplicate layer index, and the second person can see the updated chain |
| L15 | Refresh / back / double-tap share | No duplicate layer created by resubmission |
| L16 | Third layer completion | After layer 3: tihai, then route playback on the stylised Karachi map, then Memory Capsule; each step reachable and labelled |
| L17 | Route playback | Areas appear in layer order; map is stylised (no exact pins); playback timing matches the grid |
| L18 | Memory Capsule | Shows the finished chain (players, areas, date) and replays it; contains no private data beyond what players entered |
| L19 | No-login play | Full flow — open link, practise, record, share — with no account prompt |
| L20 | Offline / flaky network on save | Failure is surfaced, the recorded layer is not silently lost, retry is possible (**confirm behaviour**) |

## 6. Guided Taal Coach / first-run

| # | Case | Expected |
|---|---|---|
| G1 | Practice before record | Short guided practice is offered before recording; skippable by someone who already knows |
| G2 | 60-second target | Primary measure (same definition as tester script): landing visible → layer saved/ready to share, within 60 s for a non-musician; sub-times landing→first sound and record→saved also noted. Measured in tester sessions, not an automated assertion |
| G3 | Cues | Ghost hand and/or beat cues align with the grid (cue for matra m appears at matra m, sam/khali distinguishable) |
| G4 | Landing → first sound | From landing, the path to hearing the theka and making a first sound needs no instructions from another person (tester sessions) |

## 7. Manual / device matrix (all UNVERIFIED until run on real hardware)

- Android Chrome (mid-range phone, not only a flagship): camera mode,
  tap mode, audio latency feel, hand tracking in ordinary room light.
- iPhone Safari: same, plus audio unlock and camera permission wording.
- Desktop Chrome: tap mode, keyboard if supported.
- Low light, hand partly out of frame, two hands in frame, child-sized
  hands (with parent present — see consent draft).
- Backgrounding the tab mid-record; incoming call mid-record.
- Small screen: all controls reachable, text legible, no overlap with cues.

Each run records: device, OS/browser, mode (camera/tap), result,
anything that felt off. "Felt off" is a valid bug report for timing.

## 8. Bug report format (to Head)

```
Title: [area] one-line summary
Build/link: <which build or chain link>
Device/browser: <or "automated test">
Steps: 1… 2… 3…
Expected: …
Actual: …
Evidence: test name/output, screenshot, or recording
Severity: blocks chain / blocks layer / cosmetic
Rule broken: <quote the fixed rule, if any>
```

## 9. Decisions from Head (status updated after Head's reply)

Decided: 4 (empty layer), 6 (same-player identity), 7 (creator token),
8 (concurrent adds) — see Q15, L1, L12, L14 above.
Still open, awaiting Head's reconciled convention: 1, 2, 3, 5, 9.
No automated tests and no invented types until those arrive.

1. `t_ms` / `raw_offset_ms` sign convention (§2.1).
2. Quantizer tie-break at exactly quarter matra (Q5).
3. Hits during count-in and past the end: drop, clamp, or store (Q7, Q11).
4. Empty layer: savable or not (Q15).
5. Tihai hit spacing, and off-grid tihai handling (§4).
6. "Same player" identity rule, incl. shared family phone (L1).
7. Creator-delete proof with no accounts (L12).
8. Concurrent layer adds (L14).
9. Test runner / framework already in the repo, and the exact shared
   type definitions to import — Worker 4 will not invent types; tests
   import from the shared location Head points to.

## 10. Proposed automated test files (to write once §9 is answered)

- `tests/quantizer.test.ts` — §2 cases + properties.
- `tests/theka.test.ts` — §3 S1–S8 (scheduled-time assertions with a fake clock).
- `tests/tihai.test.ts` — §4 T1–T4, T7 timing.
- `tests/layer-rules.test.ts` — §5 L1–L8, L11–L15 against the layer
  validation/storage layer Head identifies.

No test framework is assumed here; files will use whatever the repo
already has, or Head's choice if none exists yet.

## Audit (Worker 4)

- IDs: 62 total — Q1-Q18, S1-S12, T1-T8, L1-L20, G1-G4 — all
  present exactly once as case IDs and mapped in coverage-map.md.
- Locked values match: 90 BPM, taali exact, elder 15s/512KB/
  webm-mp4-ogg, name/area 1-40, playback grid + 0.5 x offset.
  No stale values (quantized only / 10 seconds / 2 MB / max 80).
- Pending evidence: D23-D27, D29, D31, D33, D34 remain pending/
  UNVERIFIED in decision-log.md; related cases here must not be
  read as decided until Worker 2/3 contract evidence lands.
- Manual vs automated split is in coverage-map.md: automated
  against the reference double (76 tests), manual/device rows in
  manual-qa-checklist.md, cloud rows BLOCKED (cloud) until AWS
  activation, human-ear/camera rows UNVERIFIED until real device.
- Sections 9-10 are historical: most open questions there were
  later decided (see decision-log.md) and the proposed test files
  now exist with different names (theka-tihai, scheduler, fuzz,
  property, negative-security, privacy-claims, fixtures). Read
  sections 9-10 as history, not current state.

## ID counts (audit 2026-12-30)

62 test-plan IDs: Q1-Q18, S1-S12, T1-T8, L1-L20, G1-G4.
Primary coverage: automated on the double 44, manual 8,
device/ear 4, cloud BLOCKED 6. Orphan IDs 0; coverage rows
without an ID 0. Automated means covered against the
reference double only; product remains UNVERIFIED until the
import swap run.

Re-audit 2026-12-30: 62 IDs, primary coverage
automated on double 44, manual 8, device/ear 4,
cloud BLOCKED 6, orphan IDs 0. Automated means
reference-double cover only; product UNVERIFIED
until integration run.

Re-audit 2026-12-30: 62 IDs total; primary coverage
automated-on-double 44, manual 8, device/ear 4,
cloud BLOCKED 6; orphan IDs 0.

Re-audit 2026-12-30: test-plan IDs 62, primary automated 44, manual 8, device/ear 4, cloud BLOCKED 6, orphan 0.
