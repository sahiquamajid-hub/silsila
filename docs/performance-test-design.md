# Silsila — Performance Test Design (Worker 4)

Status: design for Head (Pookie). **No number in this document is a
measurement.** Budgets below were proposals; Head has accepted them as **targets**
(landing cold ≤3s ordinary network, Tap ready ≤5s, camera ≤8s,
tap→sound median ≤100ms, gesture→sound ≤150ms) — targets, not
claims. Results
exist only after running this on the integrated build, on a real
mid-range Android phone, with evidence in the evidence log. Nothing
here may be quoted in the article/README/video as a result.

Reference device class: mid-range Android (the phone a family member
actually owns), Chrome, ordinary mobile network unless a row says
throttled. Every measurement: minimum 5 runs, report median and
worst, never only the best. Cold (fresh profile, empty cache) and
warm runs recorded separately.

## 1. Landing load

Measure: tap link → landing visible and tappable (first meaningful
paint + primary action responsive), not just HTML downloaded.

Method: screen recording from before the tap + browser performance
timing (navigation/response timings) where available; note network
type. Repeat cold 5×, warm 5×, throttled slow-4G 5×.

Target (Head-accepted): landing tappable ≤ 3s cold on
ordinary mobile network; ≤ 6s throttled. Example mehfil audio must
not block first paint — load it after the page is usable.

## 2. Time to first sound

Two different things, measured separately:
- **System:** landing visible → app ready to make a sound (audio
  context unlocked, samples loaded, coach visible).
- **Human:** landing visible → judge/tester's first self-made sound
  (this is the judge-60s / session measure; system readiness is
  only one part of it).

Method: recording with timestamps; system time from performance
marks if the app exposes them, otherwise frame-by-frame from the
recording. Camera mode and Tap mode separately — camera permission
and hand-tracking model load are part of camera mode's cost and
must not be hidden inside an average.

Target (Head-accepted): system ready ≤ 5s from landing in
Tap mode; camera mode ready ≤ 8s including permission granted
promptly. Human first sound stays under the judge pass bar (50s,
Head decision) and the 60-second coach target.

## 3. Audio latency (tap/gesture → heard sound)

Why it matters here: at 90 BPM a half-matra is 333ms; latency that
is a large fraction of that makes playing to the theka feel broken
even though quantization repairs the stored timing. Raw offset data
will show it: systematically late offsets are a latency signal, not
a player fault.

Method, in order of preference:
1. **Instrumented:** app logs performance.now() at input event and
   audioContext.currentTime at scheduled start; difference plus
   reported output latency (audioContext.outputLatency /
   baseLatency where the browser exposes them). Needs a debug flag
   from the build — request via Head, do not assume it exists.
2. **Recording:** high-frame-rate screen recording with sound;
   count frames between tap visual and audible onset. Crude
   (±1 frame) but needs no instrumentation.
3. **Offset analysis:** play exactly on the beat to a metronome
   reference for 2 cycles; median raw_offset_ms estimates
   end-to-end delay. Repeat in Tap and camera mode — gesture
   detection adds its own delay and the two must be reported
   separately.

Target (Head-accepted): tap→sound median ≤ 100ms,
worst ≤ 150ms on the reference device; gesture→sound median
≤ 150ms. Above that, quantization still saves the layer, but the
coach experience needs a Head decision (visual anticipation cues,
offset compensation, or accept and document).

## 4. Playback timing stability

Measure: theka + 3 layers + tihai playback over full route;
scheduled hit times vs heard times; drift across the whole
playback, and after 30 minutes idle (soak check).

Method: instrumented scheduled-hit log if available (scheduler
decision pending — see head-decision-brief); otherwise recording
analysis at sam points. Target (Head-accepted): no audible drift; hit
placement within ±30ms of grid (proposal, Head decides).

## 5. Save / share / link-open round trips

Measure: save tap → link ready; link tap (fresh profile) → chain
playable. Cold/warm, ordinary/throttled. Target (Head-accepted): save
≤ 3s ordinary network with clear progress state beyond 1s; chain
open ≤ 4s. Local-only build: these rows are BLOCKED (cloud), and
local timings must never be presented as cloud timings.

## 6. Resource ceilings (proposal)

- Initial page weight and hand-tracking model size recorded as
  built; budget proposed after first measurement, set by Head —
  inventing a number now would be decoration.
- No jank that drops input: dense taali fixture (32 hits) played
  live in both modes without missed sounds, 5 runs.

## 7. Reporting

Results go in the evidence log (phase 7-soak / new perf rows added
at run time), median + worst + n + device + network per row.
A budget missed is a bug filed to Head with severity judged by
effect on the loop (first sound, playing to the theka), not by
how far the number is from the budget. Budgets above are Head-accepted targets; every result remains
UNVERIFIED until measured.

## Targets and counts (audit 2026-12-30)

5 targets, targets not claims: landing cold <=3s ordinary
network, Tap ready <=5s, camera ready <=8s including
permission, tap-to-sound median <=100ms, gesture-to-sound
median <=150ms. Each measured on real device with device
model/OS/browser/build/network recorded, repeated runs
reported as median and range, never best only. Device runs
so far: 0. All 5 targets UNVERIFIED until measured.

Re-audit 2026-12-30: 5 targets, targets not claims:
landing cold <=3s ordinary network, Tap ready <=5s,
camera ready <=8s including permission, tap-to-sound
median <=100ms, gesture-to-sound median <=150ms.
Device runs 0, all 5 targets UNVERIFIED.

Re-audit 2026-12-30: 5 targets, targets not claims,
device runs 0, all 5 UNVERIFIED.

Re-audit 2026-12-30: targets 5, device runs 0, UNVERIFIED 5/5,
targets not claims.
