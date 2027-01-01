// Worker 2 build-2 tests: gesture detectors on synthetic landmark frames.
// Run: node --test src/input/__tests__/gestures.test.ts src/audio/__tests__/worker2.test.ts
// Synthetic frames prove detector logic only. Real detection rates, false
// triggers and latency are UNVERIFIED until measured on a named device.

import { test } from "node:test";
import assert from "node:assert/strict";

import { GestureEngine } from "../gestureEngine.ts";
import type { DetectedHand, HandFrame, HandSide, Landmark } from "../landmarks.ts";
import {
  CalibrationSession,
  determineSwapHandedness,
  estimateLuminance,
  isLowLight,
  suggestStrikeThreshold,
} from "../calibration.ts";
import { EventLog, FpsMeter, formatDebugState } from "../debugOverlay.ts";
import {
  formatGateSummary,
  latencyStats,
  summarizeGate,
  summarizeGestureTrial,
} from "../measurement.ts";
import { OneEuroFilter } from "../smoothing.ts";
import { LayerRecorder } from "../../audio/recorder.ts";
import { MATRA_MS } from "../../audio/quantizer.ts";

/**
 * Synthetic hand: wrist at (x, y+0.15), middle MCP at (x, y) so hand scale
 * is 0.15 and palm centre is near (x, y+0.03). pinchGap sets thumb-index
 * distance in image units (ratio = gap / 0.15).
 */
function hand(
  side: HandSide,
  x: number,
  y: number,
  pinchGap = 0.12,
): DetectedHand {
  const landmarks: Landmark[] = Array.from({ length: 21 }, () => ({ x, y }));
  landmarks[0] = { x, y: y + 0.15 }; // wrist
  landmarks[5] = { x: x - 0.04, y }; // index MCP
  landmarks[9] = { x, y }; // middle MCP
  landmarks[13] = { x: x + 0.04, y }; // ring MCP
  landmarks[17] = { x: x + 0.07, y: y + 0.02 }; // pinky MCP
  landmarks[8] = { x: x - 0.04, y: y - 0.12 }; // index tip
  landmarks[4] = { x: x - 0.04 + pinchGap, y: y - 0.12 }; // thumb tip
  return { side, landmarks };
}

function frame(timestampMs: number, hands: DetectedHand[]): HandFrame {
  return { timestampMs, hands };
}

/** Feed a downward strike: palm moves down `step` per 33 ms frame. */
function strike(
  engine: GestureEngine,
  side: HandSide,
  startMs: number,
  startY = 0.4,
  step = 0.012,
  frames = 6,
  pinchGap = 0.12,
) {
  const events = [];
  const x = side === "right" ? 0.65 : 0.35;
  const other = side === "right" ? hand("left", 0.2, 0.45) : hand("right", 0.8, 0.45);
  for (let i = 0; i < frames; i++) {
    events.push(
      ...engine.processFrame(
        frame(startMs + i * 33, [hand(side, x, startY + i * step, pinchGap), other]),
      ),
    );
  }
  return events;
}

test("right strike fires Dha once, left strike fires Ge", () => {
  const engine = new GestureEngine();
  engine.processFrame(frame(0, [hand("right", 0.65, 0.4), hand("left", 0.2, 0.45)]));
  const dha = strike(engine, "right", 33);
  assert.equal(dha.length, 1);
  assert.equal(dha[0].sound, "Dha");
  assert.equal(dha[0].source, "camera");
  assert.equal(dha[0].role, "dholak");

  const engine2 = new GestureEngine();
  engine2.processFrame(frame(0, [hand("left", 0.35, 0.4), hand("right", 0.8, 0.45)]));
  const ge = strike(engine2, "left", 33);
  assert.equal(ge.length, 1);
  assert.equal(ge[0].sound, "Ge");
});

test("slow drift does not fire a strike", () => {
  const engine = new GestureEngine();
  engine.processFrame(frame(0, [hand("right", 0.65, 0.4), hand("left", 0.2, 0.45)]));
  const events = strike(engine, "right", 33, 0.4, 0.002, 10);
  assert.equal(events.length, 0);
});

test("pinch fires Na; closed hand cannot strike (pinch-vs-strike guard)", () => {
  const engine = new GestureEngine();
  // Open hand at rest.
  engine.processFrame(frame(0, [hand("right", 0.65, 0.4, 0.12), hand("left", 0.2, 0.45)]));
  // Pinch closed (gap 0.03 -> ratio 0.2).
  const pinchEvents = engine.processFrame(
    frame(100, [hand("right", 0.65, 0.4, 0.03), hand("left", 0.2, 0.45)]),
  );
  assert.equal(pinchEvents.length, 1);
  assert.equal(pinchEvents[0].sound, "Na");
  // Fast downward motion while still pinched: no Dha.
  const strikeWhilePinched = strike(engine, "right", 400, 0.4, 0.012, 6, 0.03);
  assert.equal(strikeWhilePinched.filter((e) => e.sound === "Dha").length, 0);
  // Open again, wait out suppression, strike works.
  engine.processFrame(frame(900, [hand("right", 0.65, 0.4, 0.12), hand("left", 0.2, 0.45)]));
  const dha = strike(engine, "right", 1000);
  assert.equal(dha.filter((e) => e.sound === "Dha").length, 1);
});

test("harmonium dwell trigger: zone by height, fires after dwell, once", () => {
  const engine = new GestureEngine();
  engine.setActiveRole("harmonium");
  engine.setHarmoniumTrigger("dwell");
  // Palm y ~0.73 -> Sa zone (bottom). Hold still.
  let events = [];
  for (let t = 0; t <= 200; t += 50) {
    events.push(...engine.processFrame(frame(t, [hand("right", 0.6, 0.7)])));
  }
  assert.equal(events.length, 1);
  assert.equal(events[0].sound, "Sa");
  // Move up to Pa zone (palm y ~0.23) and hold.
  events = [];
  for (let t = 300; t <= 500; t += 50) {
    events.push(...engine.processFrame(frame(t, [hand("right", 0.6, 0.2)])));
  }
  assert.equal(events.length, 1);
  assert.equal(events[0].sound, "Pa");
  assert.equal(engine.debugState(500).harmoniumZone, "Pa");
});

test("harmonium pinch trigger: height picks, pinch sounds", () => {
  const engine = new GestureEngine();
  engine.setActiveRole("harmonium");
  engine.setHarmoniumTrigger("pinch");
  // Ga zone (palm y ~0.43), open hand: no event however long we wait.
  let events = [];
  for (let t = 0; t <= 400; t += 50) {
    events.push(...engine.processFrame(frame(t, [hand("right", 0.6, 0.4, 0.12)])));
  }
  assert.equal(events.length, 0);
  events = engine.processFrame(frame(500, [hand("right", 0.6, 0.4, 0.03)]));
  assert.equal(events.length, 1);
  assert.equal(events[0].sound, "Ga");
});

test("taali fires when hands meet, re-arms after separating", () => {
  const engine = new GestureEngine();
  engine.setActiveRole("taali");
  // Apart.
  let events = engine.processFrame(
    frame(0, [hand("left", 0.25, 0.45), hand("right", 0.75, 0.45)]),
  );
  assert.equal(events.length, 0);
  // Together.
  events = engine.processFrame(
    frame(200, [hand("left", 0.45, 0.45), hand("right", 0.55, 0.45)]),
  );
  assert.equal(events.length, 1);
  assert.equal(events[0].sound, "taali");
  // Still together: no repeat.
  events = engine.processFrame(
    frame(500, [hand("left", 0.45, 0.45), hand("right", 0.55, 0.45)]),
  );
  assert.equal(events.length, 0);
  // Separate, meet again.
  engine.processFrame(frame(800, [hand("left", 0.25, 0.45), hand("right", 0.75, 0.45)]));
  events = engine.processFrame(
    frame(1100, [hand("left", 0.45, 0.45), hand("right", 0.55, 0.45)]),
  );
  assert.equal(events.length, 1);
});

test("lost-hand and low-light hints", () => {
  const engine = new GestureEngine();
  engine.processFrame(frame(0, [hand("right", 0.65, 0.4), hand("left", 0.2, 0.45)]));
  assert.equal(engine.debugState(100).hint, null);
  assert.equal(engine.debugState(1000).hint, "show-both-hands");
  engine.setLowLight(true);
  assert.equal(engine.debugState(1000).hint, "more-light");
});

test("calibration: swap detection, threshold suggestion, luminance", () => {
  assert.equal(determineSwapHandedness("right", "left"), true);
  assert.equal(determineSwapHandedness("right", "right"), false);
  assert.equal(suggestStrikeThreshold([]), 1.6);
  assert.ok(suggestStrikeThreshold([4, 4.4, 3.6]) <= 2.6);
  assert.ok(suggestStrikeThreshold([1, 1.1, 0.9]) >= 0.9);
  const dark = new Uint8ClampedArray(64 * 48 * 4).fill(20);
  const bright = new Uint8ClampedArray(64 * 48 * 4).fill(220);
  assert.ok(isLowLight(estimateLuminance(dark)));
  assert.ok(!isLowLight(estimateLuminance(bright)));
});

test("calibration session runs frame-check to done", () => {
  const session = new CalibrationSession();
  let p = session.observe(frame(0, [hand("left", 0.3, 0.45), hand("right", 0.7, 0.45)]));
  assert.equal(p.step, "raise-right");
  // Model labels are mirrored: raised right hand is labelled "left".
  p = session.observe(frame(100, [hand("left", 0.7, 0.15), hand("right", 0.3, 0.5)]));
  assert.equal(p.step, "raise-left");
  p = session.observe(frame(200, [hand("right", 0.3, 0.15), hand("left", 0.7, 0.5)]));
  assert.equal(p.step, "practice-strikes");
  // Three practice strikes: fast down, then up, repeat.
  let t = 300;
  for (let s = 0; s < 3; s++) {
    for (let i = 0; i < 4; i++) {
      p = session.observe(
        frame(t, [hand("right", 0.65, 0.35 + i * 0.03), hand("left", 0.2, 0.45)]),
      );
      t += 33;
    }
    p = session.observe(
      frame(t, [hand("right", 0.65, 0.3), hand("left", 0.2, 0.45)]),
    );
    t += 33;
  }
  assert.equal(p.step, "done");
  assert.equal(p.profile?.swapHandedness, true);
  assert.ok((p.profile?.configPatch.strikeVelocityThreshold ?? 0) > 0);
});

test("smoothing reduces jitter, event log + fps + debug format work", () => {
  const filter = new OneEuroFilter();
  let out = 0;
  for (let i = 0; i < 20; i++) out = filter.filter(i % 2 ? 0.52 : 0.48, i * 33);
  assert.ok(Math.abs(out - 0.5) < 0.02);

  const log = new EventLog();
  log.record({ role: "dholak", sound: "Dha", capturedAtMs: 1000, source: "camera" });
  log.record({ role: "dholak", sound: "Na", capturedAtMs: 1667, source: "camera" });
  assert.match(log.toText(), /667 ms\s+dholak\s+Na/);

  const fps = new FpsMeter();
  let value = 0;
  for (let t = 0; t <= 1000; t += 33) value = fps.push(t);
  assert.ok(value > 25 && value < 35);

  const engine = new GestureEngine();
  engine.processFrame(frame(0, [hand("right", 0.65, 0.4)]));
  const lines = formatDebugState(engine.debugState(0), 30, 8.5);
  assert.match(lines[0], /fps=30/);
  assert.match(lines[1], /right:/);
});

test("measurement helpers apply gate targets", () => {
  assert.equal(summarizeGestureTrial("Dha", 20, 18).pass, true);
  assert.equal(summarizeGestureTrial("Na", 20, 17).pass, false);
  const latency = latencyStats([80, 95, 110, 90, 200]);
  assert.equal(latency.medianMs, 95);
  assert.equal(latency.pass, true);
  const gate = summarizeGate({
    device: "Test Phone (synthetic)",
    trials: [summarizeGestureTrial("Dha", 20, 19)],
    falseTriggers: 1,
    latencySamplesMs: [90, 100],
    playersSucceededWithin60s: 4,
    playersTested: 5,
  });
  assert.equal(gate.overallPass, true);
  assert.match(formatGateSummary(gate), /Overall: PASS/);
});

test("recorder dedupe: one per role per grid, closest to grid wins", () => {
  const rec = new LayerRecorder();
  rec.start(0);
  const hit = (atMs: number, sound: "Dha" | "taali", role: "dholak" | "taali") =>
    rec.capture({ role, sound, capturedAtMs: atMs, source: "tap" });
  // Two dholak hits on grid 0: +140 ms then +30 ms. Closer wins.
  assert.ok(hit(140, "Dha", "dholak"));
  const closer = hit(30, "Dha", "dholak");
  assert.ok(closer);
  assert.equal(Math.abs(closer!.raw_offset_ms), 30);
  // A third, worse hit on the same grid is discarded.
  assert.equal(hit(160, "Dha", "dholak"), null);
  // Different role on the same grid stays allowed.
  assert.ok(hit(50, "taali", "taali"));
  // Next grid position is a different slot.
  assert.ok(hit(MATRA_MS + 20, "Dha", "dholak"));
  const events = rec.events();
  assert.equal(events.length, 3);
  assert.equal(rec.summary().deduped, 2);
});
