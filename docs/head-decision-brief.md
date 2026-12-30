# Silsila — Head Decision Brief (Worker 4)

Status: brief only. **Decisions are Head/user's.** Worker 4 gives
options, effects, and a recommendation with reasons for each open
item: assumptions A1–A8, T6 off-grid tihai, raw-vs-quantized playback.

**CORRECTED by Head** (see docs/decision-log.md correction note):
A8 elder voice backend cap 15s / 512 KB / webm+mp4+ogg; playback
human timing factor 0.5 FINAL (grid + 0.5×raw_offset); name/area
1–40 chars. A1–A5, A7, T6 and scheduler interface are UNVERIFIED
pending Worker 2/3 contract cross-check. Recommendations below are
retained as rationale only where they do not conflict.
Until decided, tests keep these as flagged assumptions, not conventions.

## A1 — t_ms / raw_offset_ms convention
- Options: (a) `t_ms` = quantized grid time, `raw_offset_ms = raw − t_ms`;
  (b) `t_ms` = raw time, offset = quantized − raw; (c) store both raw
  and quantized, drop offset.
- Effect: every stored event, playback maths, article "raw timing is
  kept" wording, Q16 reconstruction test.
- **Recommendation: (a).** Playback reads `t_ms` directly with no
  arithmetic; raw is recoverable by addition; sign reads naturally
  ("+40 ms late"). Option (c) is cleanest data-wise but changes the
  agreed event shape, so only if Head wants a schema change now.

## A2 — Quantizer tie at exactly quarter-matra
- Options: snap later / snap earlier.
- Effect: vanishingly rare with human timing (exact tie to the
  microsecond); matters only for determinism and tests.
- **Recommendation: later** (matches `Math.round` default, least code,
  already tested). Either is defensible; pick one and freeze it.

## A3 — Hits during count-in / at-or-after layer end
- Options: reject (not stored) / clamp to nearest in-range grid point /
  store but exclude from playback.
- Effect: count-in claps leaking into the layer; a very late final hit
  wrapping or extending the layer; user confusion if a hit they played
  silently vanishes vs. appears shifted.
- **Recommendation: reject**, with the coach UI making the recording
  window obvious. Clamping moves a hit up to half a matra from where
  it was played, which can sound like a different beat; storing
  excluded events complicates every consumer. If user testing shows
  people hit early during count-in often, revisit with data.

## A4 — Tihai spacing
- Options: 1 matra (9 hits span 8 matras, a full cycle) / half-matra
  (span 4 matras) / other (e.g. spacing that compresses per group).
- Effect: how hard the finale feels, how long guidance lasts, whether
  the tihai starts on sam of the previous cycle (1-matra spacing does,
  which is musically tidy).
- **Recommendation: 1 matra.** At 90 BPM that is one hit per beat —
  followable for non-musicians, and it starts exactly on sam. Half-
  matra (333 ms between hits) is likely too fast for the target users;
  tester sessions can prove or refute this.

## A5 — Test-facing interface shapes
- Options: adopt Worker 4's assumed function names/shapes / replace
  with the real shared types v1 at integration.
- Effect: integration effort only; no product behaviour.
- **Recommendation: replace with real types.** The assumed interface
  was scaffolding so tests could run; keeping it would create a second
  source of truth. Integration checklist already plans the swap.

## A6 — Name/area limits and script/HTML handling
- Options (SUPERSEDED by Head correction: backend 1-40 chars, no control/bidi): cap-and-trim, script/HTML
  stored verbatim and escaped at display / stricter character
  whitelist / shorter cap (e.g. 40).
- Effect: safety (escaping is the real protection, not stripping),
  family names with spaces/apostrophes, area labels in Urdu script,
  layout overflow in capsule/map.
- **Recommendation: keep A6 as assumed.** Escaping at display is the
  correct layer; a whitelist risks rejecting real names. 80 is
  generous; if capsule layout breaks in manual QA, lower to what the
  design actually fits and update the test with evidence.

## A7 — Event cap, duplicates, sorted order
- Options: cap 512 / lower cap tied to grid (e.g. 128) / no cap;
  duplicates allowed vs merged; unsorted rejected vs silently sorted.
- Effect: payload size/abuse surface; Q12 duplicate behaviour; whether
  a buggy client can store a layer playback must guess at.
- **Recommendation: keep duplicates allowed** (two hands, same grid
  point is real playing), **reject unsorted** (a client that cannot
  sort its own events should fail loudly in testing, not silently in
  production), and **lower the cap to whatever Head/backend prefers**
  — 512 was an abuse ceiling, not a musical need; even 128 is far
  beyond a 16-matra layer. Any cap is fine if decided and tested.

## A8 — Elder voice line type/size limits
- Options: decide now (format, max duration, max bytes) / leave
  placeholder until backend design.
- Effect: upload validation, storage cost, playback compatibility
  (especially iPhone Safari formats), consent wording about the line.
- **Recommendation: decide duration first** (it is a product choice —
  how long an elder line should be), then let backend pick format/size
  to serve it. Worker 4 will add boundary tests the moment limits
  exist; inventing numbers now would only create false confidence.

## T6 — Off-grid tihai (options detailed in coverage-gaps-test-design.md)
- Options: A accept quantized / B prompt retry / C guided auto-land /
  D skip allowed (or B-then-D after N retries).
- Effect: finale difficulty, frustration risk for non-musicians,
  stored-chain honesty, accessibility.
- **Recommendation: A + D.** Accept quantized hits so nobody is
  blocked at the last step, and always offer skip/retry as a choice
  rather than a gate. The ninth hit snapping to sam (within the
  half-matra rule) keeps the resolution musical. Prompt-retry as a
  hard gate (pure B) risks the exact users the coach exists for.
  If tester sessions show the tihai feels sloppy, tighten later with
  data. Storage question still needs Head: tihai as stored events or
  regenerated rule?

## Raw-vs-quantized playback
- Options: play quantized `t_ms` only (raw kept as data) / play raw
  timing (offset audible) / blend (e.g. half the offset).
- Effect: chain tightness vs human feel; article wording ("raw timing
  is kept" must not imply it is heard if it isn't); S6 test assertions.
- **Recommendation (SUPERSEDED by Head correction: factor 0.5 FINAL).** Three strangers' layers
  locking to one grid is the mehfil feeling; raw offsets up to
  ±167 ms would smear sam. Keeping raw data leaves the door open to
  a future "human feel" toggle without a schema change. Article
  wording should say timing is kept, not that playback is unquantized.

## Scheduler interface (for S4/S6/S7 tests)
- Options: injected clock + scheduled-hit log exposed for tests /
  test only through UI/manual QA.
- Effect: whether tempo/drift/alignment are regression-tested or
  only eyeballed per build.
- **Recommendation: injected clock + log.** It is a small seam that
  turns the riskiest musical property (timing) into deterministic
  tests. If the audio design cannot support it, Worker 4 needs to
  know early so manual timing checks can be made rigorous instead.

## Decision log (Head fills in)

| Item | Decision | Date | Notes |
|---|---|---|---|
| A1 | | | |
| A2 | | | |
| A3 | | | |
| A4 | | | |
| A5 | | | |
| A6 | | | |
| A7 | | | |
| A8 | | | |
| T6 | | | |
| Raw-vs-quantized | | | |
| Scheduler interface | | | |

## State counts (audit 2026-12-30)

Decided 10, partial 2 (D27, D33), BUG-001 to BUG-004 open
Head-side, proof gap 0 of 5 evidenced, placeholders 36
open, claims 17 NOT YET VERIFIED, suite 159/159 against the
reference double only. Closed decisions in this brief: 10.
With Head: 2 partials plus the 4-bug set. With user/Head:
consent retention/contact and running cost. Old wrong
values appear only in correction notes.

Re-audit 2026-12-30: decided 10, partial 2,
BUG-001-004 open Head-side, proof gap 0 of 5 evidenced,
placeholders 36 open, claims 17 NOT YET VERIFIED,
suite 159/159 vs double only. User/Head items: consent
retention/contact and running cost. Old wrong values
only in correction notes.

Re-audit 2026-12-30: decided 10, partial 2, proof gap
0 of 5 evidenced, placeholders 36 open, claims 17
NOT YET VERIFIED.

Re-audit 2026-12-30: decided 10, partial 2, proof gap 0 of 5 evidenced, placeholders 36 open, claims 17 NOT YET VERIFIED, suite 159/159 vs double only.
