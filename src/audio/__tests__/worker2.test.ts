// Worker 2 build-1 tests. Run: node --test src/audio/__tests__/worker2.test.ts
// (Node >=22 type-stripping; no build step. In the Vite scaffold these can
// move to Vitest unchanged apart from the import of node:test.)

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  CYCLE_MS,
  LAYER_MS,
  MATRA_MS,
  isValidStoredTime,
  loopPositionMs,
  quantize,
  timingBand,
  toLayerEvent,
} from "../quantizer.ts";
import { TihaiGuide, checkTihai, tihaiExpected } from "../tihai.ts";
import {
  LookaheadClock,
  THEKA,
  layerEventsInWindow,
  thekaInWindow,
  thekaVelocity,
} from "../clock.ts";
import { LayerRecorder, clampLatencyMs, estimateLatencyMs } from "../recorder.ts";
import { HARMONIUM_FREQ, playSound } from "../sounds.ts";
import { AudioEngine } from "../engine.ts";
import { TapInput } from "../../input/tapInput.ts";
import type { GestureEvent, LayerEvent } from "../../input/types.ts";

const near = (a: number, b: number, eps = 0.01) =>
  assert.ok(Math.abs(a - b) <= eps, `${a} !~= ${b}`);

// --- Quantizer --------------------------------------------------------------
test("quantizer grid at 90 BPM", () => {
  near(MATRA_MS, 666.667);
  near(CYCLE_MS, 5333.333);
  near(LAYER_MS, 10666.667);
  assert.equal(quantize(0)?.grid_index, 0);
  assert.equal(quantize(40)?.grid_index, 0);
  near(quantize(40)!.raw_offset_ms, 40);
  assert.equal(quantize(4 * MATRA_MS)?.grid_index, 8); // khali, cycle 1
  assert.equal(quantize(CYCLE_MS)?.grid_index, 16); // sam, cycle 2
  assert.equal(quantize(-1), null); // count-in not recorded
  assert.equal(quantize(LAYER_MS), null); // after layer
});

test("closing-sam edge: kept at grid 32, stored unwrapped, loops to sam", () => {
  const q = quantize(LAYER_MS - 40)!;
  assert.equal(q.grid_index, 32);
  near(q.t_ms, LAYER_MS);
  near(q.t_ms + q.raw_offset_ms, LAYER_MS - 40); // raw reconstruction exact
  assert.ok(isValidStoredTime(q.t_ms));
  near(loopPositionMs(q.t_ms), 0); // playback lands on boundary sam
  assert.ok(!isValidStoredTime(LAYER_MS + 1));
});

test("timing bands", () => {
  assert.equal(timingBand(40), "sam-perfect");
  assert.equal(timingBand(-90), "in-the-taal");
  assert.equal(timingBand(160), "close");
});

// --- Tihai (Head's completion rule) -----------------------------------------
test("tihai: perfect phrase completes, ninth on next sam", () => {
  const sam = CYCLE_MS;
  const hits = tihaiExpected(sam).map((e) => ({ sound: e.sound, t_ms: e.t_ms }));
  const r = checkTihai(hits, sam);
  assert.equal(r.complete, true);
  assert.equal(r.finalOnSam, true);
  near(hits[8].t_ms - hits[0].t_ms, CYCLE_MS);
});

test("tihai: sloppy early hits score lower but do not fail completion", () => {
  const sam = 0;
  const hits = tihaiExpected(sam).map((e, i) => ({
    sound: e.sound,
    t_ms: e.t_ms + (i === 8 ? 100 : i % 2 ? -260 : 260), // early hits off-time
  }));
  const r = checkTihai(hits, sam);
  assert.equal(r.results[1].status, "off-time");
  assert.equal(r.complete, true); // final within +/-167 ms, sequence correct
  assert.ok((r.timingScore ?? 1) < 0.6);
});

test("tihai: wrong sound breaks sequence; late final breaks landing", () => {
  const sam = 0;
  const perfect = tihaiExpected(sam).map((e) => ({ sound: e.sound, t_ms: e.t_ms }));
  const wrong = perfect.map((h, i) => (i === 4 ? { ...h, sound: "Dha" } : h));
  assert.equal(checkTihai(wrong, sam).complete, false);
  assert.equal(checkTihai(wrong, sam).results[4].status, "wrong-sound");
  const lateFinal = perfect.map((h, i) =>
    i === 8 ? { ...h, t_ms: h.t_ms + 200 } : h,
  );
  assert.equal(checkTihai(lateFinal, sam).finalOnSam, false);
  assert.equal(checkTihai(lateFinal, sam).complete, false);
  assert.equal(checkTihai(perfect.slice(0, 6), sam).results[8].status, "missing");
});

test("tihai guide: wrong sound doesn't advance; expiry preserves landing", () => {
  const guide = new TihaiGuide(0);
  assert.equal(guide.nextSound, "Dha");
  assert.equal(guide.feed({ sound: "Ge", t_ms: 10 }), "wrong-sound");
  assert.equal(guide.nextSound, "Dha");
  assert.equal(guide.feed({ sound: "Dha", t_ms: 10 }), "advanced");
  // Player freezes for two matras, then rejoins.
  guide.expireUpTo(2 * MATRA_MS + 201);
  assert.equal(guide.nextSound, "Dha"); // index 3
  for (const e of tihaiExpected(0).slice(3)) {
    assert.equal(guide.feed({ sound: e.sound, t_ms: e.t_ms }), "advanced");
  }
  assert.equal(guide.done, true);
  assert.equal(guide.result().finalOnSam, true);
  assert.equal(guide.result().complete, false); // missed hits = sequence broken
});

// --- Clock timeline ----------------------------------------------------------
test("theka pattern, sam accent, khali light", () => {
  assert.deepEqual([...THEKA], ["Dha", "Ge", "Na", "Ti", "Na", "Ka", "Dhi", "Na"]);
  assert.equal(thekaVelocity(0), 1);
  assert.ok(thekaVelocity(4) < thekaVelocity(1));
  const hits = thekaInWindow(10, 10, 10 + CYCLE_MS / 1000);
  assert.equal(hits.length, 8);
  near(hits[0].whenSec, 10);
  assert.equal(hits[4].bol, "Na"); // khali
});

test("count-in scheduled before sam as negative matras", () => {
  const samSec = 10;
  const hits = thekaInWindow(samSec, samSec - 3, samSec + 0.01, 4);
  const countIn = hits.filter((h) => h.countIn);
  assert.equal(countIn.length, 4);
  near(countIn[0].whenSec, samSec - (4 * MATRA_MS) / 1000);
  near(hits[hits.length - 1].whenSec, samSec);
});

test("layer events loop in sync; grid-32 lands on boundary sam", () => {
  const layer: LayerEvent[] = [
    { t_ms: 0, role: "dholak", sound: "Dha", raw_offset_ms: 12 },
    { t_ms: LAYER_MS, role: "dholak", sound: "Na", raw_offset_ms: -40 },
  ];
  const samSec = 100;
  // Window covering loop 11 start (about a minute in): both events due,
  // exactly at the boundary, no drift.
  const loop11Start = samSec + (11 * LAYER_MS) / 1000;
  const due = layerEventsInWindow([layer, layer, layer], samSec, loop11Start - 0.05, loop11Start + 0.05);
  assert.equal(due.length, 6); // 3 layers x (sam hit + closing-sam hit)
  // Human timing: raw offsets audible at 50% (Head's mehfil bar), so the
  // sam hit lands +8.4 ms and the closing-sam hit -28 ms around the
  // boundary — same every loop, no drift.
  for (const d of due) {
    const expected =
      loop11Start + (d.event.raw_offset_ms * 0.5) / 1000;
    near(d.whenSec, expected, 0.001);
  }
});

test("lookahead clock schedules each hit once, survives late wakes", () => {
  const ctx = { currentTime: 0 };
  const scheduled: number[] = [];
  let timerFn: (() => void) | null = null;
  const clock = new LookaheadClock({
    context: ctx,
    lookaheadSec: 0.12,
    setTimer: (fn) => {
      timerFn = fn;
      return 1;
    },
    clearTimer: () => {},
    onSchedule: (theka) => scheduled.push(...theka.map((h) => h.whenSec)),
  });
  clock.start(0.5, 4, 2); // sam at 0.5s, 4-matra count-in, 2 cycles
  // Simulate a badly throttled timer: jump in big steps.
  for (const t of [0.3, 1.7, 4.2, 9.0, 20]) {
    ctx.currentTime = t;
    timerFn!();
  }
  const unique = new Set(scheduled.map((s) => s.toFixed(6)));
  assert.equal(unique.size, scheduled.length); // no duplicates
  // Build 11: >1 s gaps are backgrounding — missed hits are dropped,
  // never burst-scheduled on return. Fewer than the full 20 scheduled.
  assert.ok(scheduled.length < 4 + 16);
  assert.ok(clock.lastDroppedSec > 0);
  assert.equal(clock.running, false); // stopped at end bound
});

// --- Recorder + latency ------------------------------------------------------
test("recorder: latency slider shifts stored offset, count-in ignored", () => {
  const rec = new LayerRecorder();
  rec.start(1000); // sam at performance t=1000
  const hit: GestureEvent = {
    role: "dholak", sound: "Dha", capturedAtMs: 1140, source: "tap",
  };
  const stored = rec.capture(hit)!;
  near(stored.raw_offset_ms, 140);
  rec.setLatencyMs(100);
  const corrected = rec.capture({ ...hit, capturedAtMs: 1000 + MATRA_MS + 140 })!;
  near(corrected.raw_offset_ms, 40); // 140 - 100 slider
  assert.equal(rec.capture({ ...hit, capturedAtMs: 500 }), null); // count-in
  assert.equal(rec.summary().ignored, 1);
  assert.equal(clampLatencyMs(999), 150);
  assert.equal(clampLatencyMs(Number.NaN), 0);
});

test("latency estimation uses median, needs 4+ taps", () => {
  assert.equal(estimateLatencyMs([80, 90]), null);
  assert.equal(estimateLatencyMs([80, 90, 85, 400]), 87.5); // stray tap ignored-ish
});

test("toLayerEvent reconstructs raw exactly", () => {
  const e = toLayerEvent(
    { role: "taali", sound: "taali", capturedAtMs: 1234.5, source: "camera" },
    1000,
    30,
  )!;
  near(e.t_ms + e.raw_offset_ms, 204.5);
});

// --- Tap input ---------------------------------------------------------------
test("tap input emits shared GestureEvents, refractory + key map", () => {
  let now = 1000;
  const tap = new TapInput({ now: () => now });
  const seen: GestureEvent[] = [];
  tap.onGesture((e) => seen.push(e));
  tap.tap("Dha");
  tap.tap("Dha"); // inside refractory
  now += 400;
  tap.tap("Dha");
  assert.equal(seen.length, 2);
  assert.equal(seen[0].role, "dholak");
  assert.equal(seen[0].source, "tap");
  assert.equal(tap.handleKey("1", now + 400), true);
  assert.equal(seen[seen.length - 1].sound, "Sa");
  assert.equal(seen[seen.length - 1].role, "harmonium");
  assert.equal(tap.handleKey("x"), false);
  assert.equal(tap.handleKey("g", now + 800, true), false); // key repeat
});

// --- Synthesized sounds + engine (fake WebAudio) -----------------------------
class FakeParam {
  value = 0;
  setValueAtTime() {}
  linearRampToValueAtTime() {}
  exponentialRampToValueAtTime() {}
}
class FakeNode {
  gain = new FakeParam();
  frequency = new FakeParam();
  detune = new FakeParam();
  pan = new FakeParam();
  threshold = new FakeParam();
  ratio = new FakeParam();
  Q = new FakeParam();
  type = "";
  buffer: unknown = null;
  loop = false;
  startedAt: number[] = [];
  connect() {
    return this;
  }
  start(when = 0) {
    this.startedAt.push(when);
  }
  stop() {}
}
class FakeContext {
  currentTime = 5;
  sampleRate = 48000;
  state = "running";
  destination = new FakeNode();
  nodes: FakeNode[] = [];
  private make() {
    const n = new FakeNode();
    this.nodes.push(n);
    return n;
  }
  createGain() { return this.make(); }
  createOscillator() { return this.make(); }
  createBiquadFilter() { return this.make(); }
  createBufferSource() { return this.make(); }
  createDynamicsCompressor() { return this.make(); }
  createStereoPanner() { return this.make(); }
  createBuffer(_ch: number, length: number) {
    return { getChannelData: () => new Float32Array(length) };
  }
  async resume() {}
}

test("harmonium tonic Sa=C4, zones ascending", () => {
  near(HARMONIUM_FREQ.Sa, 261.63);
  assert.ok(
    HARMONIUM_FREQ.Sa < HARMONIUM_FREQ.Re &&
      HARMONIUM_FREQ.Re < HARMONIUM_FREQ.Ga &&
      HARMONIUM_FREQ.Ga < HARMONIUM_FREQ.Pa,
  );
});

test("every player sound synthesizes nodes scheduled at whenSec", () => {
  const ctx = new FakeContext();
  for (const sound of ["Dha", "Ge", "Na", "Sa", "Re", "Ga", "Pa", "taali"] as const) {
    const before = ctx.nodes.length;
    playSound(ctx as never, ctx.destination as never, sound, 7.5, 0.9);
    const started = ctx.nodes.slice(before).flatMap((n) => n.startedAt);
    assert.ok(started.length > 0, `${sound} started no nodes`);
    assert.ok(started.every((t) => t >= 7.5 && t < 7.6), `${sound} start times`);
  }
});

test("engine: take anchors sam in both timebases, live hit plays now", async () => {
  const ctx = new FakeContext();
  const engine = new AudioEngine({
    createContext: () => ctx as never,
    nowMs: () => 10000,
  });
  await engine.ensureRunning();
  const { samAudioSec, samPerformanceMs } = engine.startTake([], 0.35);
  near(samAudioSec, 5 + 0.35 + (4 * MATRA_MS) / 1000, 0.001);
  near(samPerformanceMs, 10000 + (samAudioSec - 5) * 1000, 0.001);
  const before = ctx.nodes.length;
  engine.playLive({
    role: "dholak", sound: "Dha", capturedAtMs: 10000, source: "tap",
  });
  const started = ctx.nodes.slice(before).flatMap((n) => n.startedAt);
  assert.ok(started.length > 0 && started.every((t) => t === 5));
  engine.stopClock();
});
