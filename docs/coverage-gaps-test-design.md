# Silsila — Coverage Gaps: Test Design (Worker 4)

Status: design doc for Head (Pookie) decision. **No final rules are
invented here.** Where a rule is undecided (T6), options and their
effects are laid out for Head/user to choose. Nothing here has been
run against product code — all of it is UNVERIFIED until build/cloud.

Gaps addressed (from `coverage-map.md`): S4/S6/S7 audio scheduler,
T6 off-grid tihai, L3/L5/L8/L11 server halves.

## 1. S4/S6/S7 — audio scheduler tests with a fake clock

### Principle
Assert **scheduled times**, never wall-clock sleeps. The scheduler
under test receives an injected clock (and, ideally, a recording fake
audio sink), so a test can advance time deterministically and read
back exactly when each sound was scheduled. If the real scheduler
cannot accept an injected clock, that is itself a finding to report
to Head — do not paper over it with real-time waits, which are flaky
and prove little.

### Interface the tests need (request to audio worker, via Head)
- A way to start playback at a known origin time `t0`.
- A list, or callback log, of `(sound, scheduledTimeMs)` for theka,
  layer events, count-in, and tihai.
- The BPM/grid constants from one source (no test-local copies that
  can drift from product values).

### S4 — tempo sustained, no cumulative drift
- Start count-in + 2 cycles at 90 BPM from `t0`.
- Assert theka hits land at `t0 + countIn + k * matraMs` for k = 0..15,
  each within a stated tolerance (propose ±1 ms for scheduled times;
  Head/audio worker to confirm what the implementation can promise).
- Drift measure: `(lastHitTime - firstHitTime) - 15 * matraMs`.
  Assert |drift| within the same tolerance — i.e. error does not grow
  across the layer. Report the measured drift in the test output even
  when passing, so a slow creep is visible before it fails.
- Repeat for a full chain playback (3 layers + tihai + route) once
  that path exists; assert the final sam lands on the grid origin,
  not origin + accumulated rounding.

### S6 — layer playback alignment
- Fixture layer with events on known grid points (matras, half-matras,
  cycle 2, last grid point).
- Assert each event's scheduled time = cycle start + `t_ms` +
  0.5 × `raw_offset_ms` (human timing factor 0.5 FINAL, Head
  correction), for every role, in both cycles.
- Assert same `t_ms` with different `raw_offset_ms` schedules at
  different times, exactly half the offset apart (e.g. offsets
  −120/+140 from a 5,000 origin schedule at 4,940 and 5,070).

### S7 — multi-layer playback
- Three fixture layers, overlapping grid points included.
- Assert: union of scheduled hits is complete (nothing dropped at
  overlaps), each layer's hits stay on the shared grid, adding layer 3
  does not move layers 1–2 (compare schedules before/after), and
  same-grid hits from different layers share one scheduled time.
- Assert scheduling order at identical times is deterministic across
  runs (same input → same order), whatever order Head chooses.

### What fake-clock tests cannot prove (stays manual, UNVERIFIED)
- Real output latency and how it feels on a phone speaker/headphones.
- Audio unlock behaviour (S11), backgrounding, interruptions.
- Whether bols sound right (S12, human ear, user listens).

## 2. T6 — off-grid tihai: options for Head/user decision

Question: during the guided tihai, the third player's hits will not
land exactly on the intended grid. What should the product do?
No option is chosen here.

| Option | Behaviour | Effect on player | Effect on stored chain / playback | Test once chosen |
|---|---|---|---|---|
| T6-A Accept quantized | Hits quantize by the normal half-matra rule; tihai always completes | Forgiving; nobody gets stuck at the finale | Stored tihai may sound slightly off the intended spacing; ninth hit still snaps to sam if within quarter-matra | Off-grid hits at several offsets → quantized schedule; ninth on sam |
| T6-B Prompt retry | If a hit is beyond a threshold (to decide, e.g. > quarter-matra from target), ask the player to try that group again; layers already saved are untouched | Teaches the landing; risk of frustration at the last step | Only an on-grid-enough tihai is stored | Beyond-threshold hit → retry prompt, chain unchanged; within → accepted |
| T6-C Guided auto-land | Player plays freely, playback resolves the ninth hit onto sam regardless (quantize only the landing) | Most forgiving, most "magical" | Stored raw vs played timing differ at the landing; must be honest in article wording | Wild ninth hit → played/stored landing on sam per decided rule |
| T6-D Skip allowed | Player may skip the tihai; chain resolves with theka-only landing | Nobody is blocked; finale is weaker | Chain must represent "no tihai" cleanly in capsule/playback | Skip path → chain completes, capsule honest about it |

Cross-cutting questions for whichever option is chosen:
- Is the tihai stored as events (like a layer) or regenerated at
  playback from a rule? This changes L6/schema tests.
- What does the ghost hand do after a missed hit — keep going, wait,
  or restart the group?
- Accessibility: can a player who cannot hit the timing still finish
  a chain they started? (T6-B alone risks a hard wall; pairing with
  T6-D after N retries is a possible combination — Head's call.)

## 3. Server halves — verification checklists

Each item: what to check, how, and what evidence closes it. All need
the deployed backend/cloud; on a local mock every row is
BLOCKED (cloud), never PASS.

### L3 — earlier layers locked (server half)
- [ ] Direct API/storage write attempting to modify layer 1 after
      layer 2 exists → rejected, layer 1 byte-identical afterwards.
- [ ] Delete attempt on an earlier layer by a non-creator → rejected.
- [ ] Re-adding a layer at an occupied index/role → rejected
      (concurrent first-wins, L14, at the server, not only in UI).
- Evidence: request/response logs (redacted) + before/after payload
  dumps. Claims matrix row 9.

### L5 — no exact location (server half)
- [ ] Stored payload dump contains no coordinates/address/location
      field beyond typed `areaLabel` (payload half already automated).
- [ ] Hosting/server logs inspected: what IP/location data is logged,
      where, and retention period documented. Claim wording adjusted
      to match reality before publishing.
- [ ] Analytics/error reporting (if any) checked for location fields.
- Evidence: redacted payload + log sample + retention note.
  Claims matrix row 2.

### L8 — camera frames stay on device (network half)
- [ ] Full camera-mode session with network log: no image/frame/video
      data in any request body; request sizes consistent with event
      JSON + optional elder audio only.
- [ ] No third-party requests that could receive frames (analytics,
      model CDN calls carry no user media; model file download is
      inbound only).
- [ ] Storage inspection: no frame/image fields server-side.
- Evidence: network log (redacted) + payload dump. Claims row 1.
  Consent wording stays non-final until this closes.

### L11 — unlisted links (server half)
- [ ] Chain ID entropy/length documented (random bits, not sequential);
      enumeration of neighbouring IDs fails.
- [ ] Referrer leakage: chain URL absent from Referer headers to any
      third party; no analytics/external asset receives it.
- [ ] No public listing/search/index endpoint exposes chains;
      robots/meta present but not treated as evidence alone.
- [ ] Deleted chain link returns a clean not-available state with no
      residual data (with L12/G4).
- Evidence: ID format note + header log + enumeration attempt log.
  Claims matrix row 3.

## 4. What Worker 4 needs from Head to turn this into tests

1. T6 option choice (+ threshold if T6-B, storage shape either way).
2. Scheduler test interface (injected clock + scheduled-hit log) or
   the audio worker's equivalent.
3. Playback timing: DECIDED factor 0.5 FINAL (grid + 0.5×offset);
   S6 assertions and article wording follow it, still to verify
   against the real scheduler.
4. Deployed backend access for §3 checklists, after AWS activation.
