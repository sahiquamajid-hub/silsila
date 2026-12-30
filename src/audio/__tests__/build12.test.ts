// Worker 2 build-12 tests: adaptive degradation, long-session bounds,
// node budget, haptics. Synthetic simulation; real device UNVERIFIED.

import { test } from "node:test";
import assert from "node:assert/strict";

import { AdaptiveDegradation } from "../../input/performance.ts";
import { EventLog } from "../../input/debugOverlay.ts";
import { GestureEngine } from "../../input/gestureEngine.ts";
import { LookaheadClock, thekaInWindow } from "../clock.ts";
import { LAYER_MS, MATRA_MS } from "../quantizer.ts";
import { LayerRecorder } from "../recorder.ts";
import { AUDIO_NODE_BUDGET } from "../sounds.ts";
import { hapticPattern } from "../haptics.ts";
import type { DetectedHand, HandSide, Landmark } from "../../input/landmarks.ts";

test("adaptive degradation: degrades under load, recovers, no flap", () => {
  const degradation = new AdaptiveDegradation();
  let state = degradation.state;
  assert.equal(state.level, "full");
  // Sustained overload: 12 fps, 60 ms inference.
  for (let i = 0; i < 200; i++) state = degradation.observe(12, 60);
  assert.equal(state.level, "tap-suggested");
  assert.equal(state.suggestTap, true);
  assert.equal(state.debugOverlay, false);
  assert.equal(state.cameraWidth, 320);
  // Budget returns: recovers stepwise to full.
  for (let i = 0; i < 400; i++) state = degradation.observe(30, 12);
  assert.equal(state.level, "full");
  assert.equal(state.cameraWidth, 640);
  // Borderline metrics do not flap the level every frame.
  const levels = new Set<string>();
  for (let i = 0; i < 120; i++)
    levels.add(degradation.observe(i % 2 ? 19 : 28, i % 2 ? 42 : 20).level);
  assert.ok(levels.size <= 2);
});

test("long session: 10-minute loop, exactly-once, no drift at loop 100+", () => {
  const ctx = { currentTime: 0 };
  const scheduled: number[] = [];
  const clock = new LookaheadClock({
    context: ctx,
    onSchedule: (theka) => scheduled.push(...theka.map((h) => h.whenSec)),
    setTimer: () => 1,
    clearTimer: () => {},
  });
  clock.start(0.5, 0, undefined);
  // 10 minutes of 25 ms wakes, compressed.
  for (let t = 0; t <= 600; t += 0.5) {
    ctx.currentTime = t;
    clock.tick();
  }
  clock.stop();
  const unique = new Set(scheduled.map((s) => s.toFixed(6)));
  assert.equal(unique.size, scheduled.length); // exactly once
  // Expected theka count: matras in 600 s from sam 0.5.
  const expected = Math.floor((600.12 - 0.5) / (MATRA_MS / 1000)) + 1;
  assert.ok(Math.abs(scheduled.length - expected) <= 2);
  // Loop 100+ drift: theka window far future aligns to sam arithmetic.
  const farSam = 0.5 + 112 * (LAYER_MS / 1000);
  const hits = thekaInWindow(0.5, farSam, farSam + 0.01);
  assert.equal(hits.length, 1);
  assert.ok(Math.abs(hits[0].whenSec - farSam) < 0.011); // groove offset only
  assert.equal(hits[0].matraIndex, 0);
});

test("long session: event log and recorder stay bounded", () => {
  const log = new EventLog(200);
  for (let i = 0; i < 10_000; i++) {
    log.record({
      role: "dholak", sound: "Dha", capturedAtMs: i * 100, source: "tap",
    });
  }
  assert.equal(log.all().length, 200);

  // Repeated takes: recorder events never exceed 33 grid positions.
  for (let take = 0; take < 50; take++) {
    const recorder = new LayerRecorder();
    const sam = take * 20_000;
    recorder.start(sam);
    for (let i = 0; i < 200; i++) {
      recorder.capture({
        role: "dholak",
        sound: "Dha",
        capturedAtMs: sam + (i % 40) * (LAYER_MS / 40),
        source: "tap",
      });
    }
    assert.ok(recorder.stop().length <= 33);
  }
});

function hand(side: HandSide, x: number, y: number): DetectedHand {
  const landmarks: Landmark[] = Array.from({ length: 21 }, () => ({ x, y }));
  landmarks[0] = { x, y: y + 0.15 };
  landmarks[5] = { x: x - 0.04, y };
  landmarks[9] = { x, y };
  landmarks[13] = { x: x + 0.04, y };
  landmarks[17] = { x: x + 0.07, y: y + 0.02 };
  landmarks[8] = { x: x - 0.04, y: y - 0.12 };
  landmarks[4] = { x: x + 0.08, y: y - 0.12 };
  return { side, landmarks };
}

test("long gesture stream: engine state stays bounded, events sane", () => {
  const engine = new GestureEngine();
  let events = 0;
  // 10 minutes at 30 fps of resting hands = 18000 frames.
  for (let i = 0; i < 18_000; i++) {
    events += engine.processFrame({
      timestampMs: i * 33,
      hands: [hand("right", 0.65, 0.45), hand("left", 0.2, 0.45)],
    }).length;
  }
  assert.equal(events, 0); // resting hands never fire
  assert.equal(engine.debugState(18_000 * 33).hint, null);
});

test("audio node budget under ceiling; haptics subtle and gated", () => {
  assert.ok(AUDIO_NODE_BUDGET.worstCaseSimultaneous <= AUDIO_NODE_BUDGET.ceiling);
  const on = { enabled: true, reducedMotion: false };
  assert.deepEqual(hapticPattern("sam", on), [18]);
  assert.deepEqual(hapticPattern("khali", on), [8]);
  assert.ok(hapticPattern("tihai-landing", on).every((ms) => ms <= 60));
  assert.deepEqual(hapticPattern("sam", { enabled: false, reducedMotion: false }), []);
  assert.deepEqual(hapticPattern("sam", { enabled: true, reducedMotion: true }), []);
});
