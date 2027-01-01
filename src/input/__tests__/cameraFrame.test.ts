// Worker 2 build-5 tests: onFrame dispatch, headless (no DOM/MediaPipe).
// Run: node --test src/input/__tests__/cameraFrame.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";

import { dispatchCameraFrame } from "../cameraInput.ts";
import type { CameraFrame } from "../cameraInput.ts";
import { GestureEngine } from "../gestureEngine.ts";
import { CalibrationSession } from "../calibration.ts";
import { EventLog } from "../debugOverlay.ts";
import type { DetectedHand, HandSide, Landmark } from "../landmarks.ts";
import type { GestureEvent } from "../types.ts";

function hand(side: HandSide, x: number, y: number, pinchGap = 0.12): DetectedHand {
  const landmarks: Landmark[] = Array.from({ length: 21 }, () => ({ x, y }));
  landmarks[0] = { x, y: y + 0.15 };
  landmarks[5] = { x: x - 0.04, y };
  landmarks[9] = { x, y };
  landmarks[13] = { x: x + 0.04, y };
  landmarks[17] = { x: x + 0.07, y: y + 0.02 };
  landmarks[8] = { x: x - 0.04, y: y - 0.12 };
  landmarks[4] = { x: x - 0.04 + pinchGap, y: y - 0.12 };
  return { side, landmarks };
}

function cameraFrame(
  timestampMs: number,
  hands: DetectedHand[],
  luminance: number | null = 180,
): CameraFrame {
  return {
    timestampMs,
    hands,
    luminance,
    lowLight: luminance !== null && luminance < 60,
  };
}

test("onFrame emits hands, timestamp, luminance — no pixel fields", () => {
  const engine = new GestureEngine();
  const seen: CameraFrame[] = [];
  const frame = cameraFrame(1234, [hand("right", 0.65, 0.4)], 142);
  dispatchCameraFrame(engine, new EventLog(), { onFrame: (f) => seen.push(f) }, frame, 30, 8);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].timestampMs, 1234);
  assert.equal(seen[0].luminance, 142);
  assert.equal(seen[0].lowLight, false);
  assert.equal(seen[0].hands[0].landmarks.length, 21);
  assert.deepEqual(Object.keys(seen[0]).sort(), [
    "hands",
    "lowLight",
    "luminance",
    "timestampMs",
  ]);
});

test("dispatch order: onFrame before onGesture before onDebug; onDebug unchanged", () => {
  const engine = new GestureEngine();
  const order: string[] = [];
  const gestures: GestureEvent[] = [];
  let debugFps = 0;
  const handlers = {
    onFrame: () => order.push("frame"),
    onGesture: (e: GestureEvent) => {
      order.push("gesture");
      gestures.push(e);
    },
    onDebug: (_s: unknown, _h: unknown, fps: number) => {
      order.push("debug");
      debugFps = fps;
    },
  };
  const log = new EventLog();
  // Rest frame, then a fast downward strike across frames.
  dispatchCameraFrame(engine, log, handlers,
    cameraFrame(0, [hand("right", 0.65, 0.4), hand("left", 0.2, 0.45)]), 30, 8);
  for (let i = 1; i <= 5; i++) {
    dispatchCameraFrame(engine, log, handlers,
      cameraFrame(i * 33, [hand("right", 0.65, 0.4 + i * 0.012), hand("left", 0.2, 0.45)]),
      30, 8);
  }
  assert.equal(gestures.length, 1);
  assert.equal(gestures[0].sound, "Dha");
  assert.equal(log.all().length, 1);
  assert.equal(debugFps, 30);
  const gestureAt = order.indexOf("gesture");
  assert.equal(order[gestureAt - 1], "frame"); // calibration saw it first
  assert.equal(order[gestureAt + 1], "debug");
});

test("calibration feeds cleanly from onFrame", () => {
  const engine = new GestureEngine();
  const session = new CalibrationSession();
  const handlers = {
    onFrame: (f: CameraFrame) => session.observe(f),
  };
  const log = new EventLog();
  dispatchCameraFrame(engine, log, handlers,
    cameraFrame(0, [hand("left", 0.3, 0.45), hand("right", 0.7, 0.45)]), 30, 8);
  assert.equal(session.progress.step, "raise-right");
  dispatchCameraFrame(engine, log, handlers,
    cameraFrame(100, [hand("right", 0.7, 0.15), hand("left", 0.3, 0.5)]), 30, 8);
  assert.equal(session.progress.step, "raise-left");
});

test("low-light frame sets engine hint; null luminance is safe", () => {
  const engine = new GestureEngine();
  const log = new EventLog();
  dispatchCameraFrame(engine, log, {},
    cameraFrame(0, [hand("right", 0.65, 0.4)], 30), 30, 8);
  assert.equal(engine.debugState(0).hint, "more-light");
  dispatchCameraFrame(engine, log, {},
    cameraFrame(100, [hand("right", 0.65, 0.4)], null), 30, 8);
  assert.notEqual(engine.debugState(100).hint, "more-light");
});

test("onFrame is optional: gesture + debug work without it", () => {
  const engine = new GestureEngine();
  let debugCalls = 0;
  const events = dispatchCameraFrame(
    engine,
    new EventLog(),
    { onDebug: () => debugCalls++ },
    cameraFrame(0, [hand("right", 0.65, 0.4, 0.03), hand("left", 0.2, 0.45)]),
    30,
    8,
  );
  // Pinch from rest fires Na even with no onFrame handler registered.
  assert.equal(events.length, 1);
  assert.equal(events[0].sound, "Na");
  assert.equal(debugCalls, 1);
});
