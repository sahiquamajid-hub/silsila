// Worker 2 build-7 supplement tests: low-light flicker hysteresis,
// calibration stuck detection. Synthetic only; device behaviour UNVERIFIED.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  CALIBRATION_STUCK_MS,
  CalibrationSession,
  LowLightMonitor,
} from "../calibration.ts";
import type { DetectedHand, HandSide, Landmark } from "../landmarks.ts";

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

test("low-light flicker around the old threshold does not strobe", () => {
  const monitor = new LowLightMonitor();
  // Flicker 55<->65 would toggle isLowLight(<60) every sample.
  const states = [55, 65, 55, 65, 58, 62].map((l) => monitor.update(l));
  assert.deepEqual(states, [false, false, false, false, false, false]);
  // Genuinely dark enters; flicker in the hold band keeps state.
  assert.equal(monitor.update(40), true);
  assert.deepEqual([55, 65, 70, 60].map((l) => monitor.update(l)),
    [true, true, true, true]);
  // Clearly brighter exits; null luminance holds state.
  assert.equal(monitor.update(90), false);
  assert.equal(monitor.update(null), false);
});

test("calibration: one hand never shown -> stuck flag, skip still works", () => {
  const session = new CalibrationSession();
  let progress = session.observe({
    timestampMs: 0,
    hands: [hand("right", 0.65, 0.45)],
  });
  assert.equal(progress.step, "frame-check");
  assert.equal(progress.stuck, false);
  progress = session.observe({
    timestampMs: CALIBRATION_STUCK_MS + 1000,
    hands: [hand("right", 0.65, 0.45)],
  });
  assert.equal(progress.step, "frame-check");
  assert.equal(progress.stuck, true);
  progress = session.skip();
  assert.equal(progress.step, "done");
  assert.equal(progress.stuck, false);
  assert.ok(progress.profile);
  assert.equal(progress.profile.swapHandedness, false);
});

test("calibration: hand never raised -> stuck on raise step, not silent", () => {
  const session = new CalibrationSession();
  session.observe({
    timestampMs: 0,
    hands: [hand("left", 0.3, 0.45), hand("right", 0.7, 0.45)],
  });
  let progress = session.observe({
    timestampMs: 1000,
    hands: [hand("left", 0.3, 0.45), hand("right", 0.7, 0.45)],
  });
  assert.equal(progress.step, "raise-right");
  assert.equal(progress.stuck, false);
  progress = session.observe({
    timestampMs: 1000 + CALIBRATION_STUCK_MS + 1,
    hands: [hand("left", 0.3, 0.45), hand("right", 0.7, 0.45)],
  });
  assert.equal(progress.step, "raise-right");
  assert.equal(progress.stuck, true);
  // Raising late still recovers without restart.
  progress = session.observe({
    timestampMs: 20000,
    hands: [hand("left", 0.3, 0.5), hand("right", 0.7, 0.15)],
  });
  assert.equal(progress.step, "raise-left");
  assert.equal(progress.stuck, false);
});
