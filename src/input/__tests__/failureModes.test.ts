// Worker 2 build-7 tests: synthetic failure modes for the device gate.
// Pinch-vs-strike confusion, harmonium zone boundary, lost-hand recovery,
// low-light behaviour. Synthetic only — real-phone behaviour UNVERIFIED.
// Run: node --test src/input/__tests__/failureModes.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";

import { GestureEngine } from "../gestureEngine.ts";
import type { DetectedHand, HandFrame, HandSide, Landmark } from "../landmarks.ts";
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

const LEFT_REST = () => hand("left", 0.2, 0.45);

function run(engine: GestureEngine, frames: HandFrame[]): GestureEvent[] {
  return frames.flatMap((f) => engine.processFrame(f));
}

test("pinch while moving downward fires Na only, never Dha", () => {
  const engine = new GestureEngine();
  const frames: HandFrame[] = [
    { timestampMs: 0, hands: [hand("right", 0.65, 0.35), LEFT_REST()] },
  ];
  // Hand moves down fast while pinching shut.
  for (let i = 1; i <= 8; i++) {
    frames.push({
      timestampMs: i * 33,
      hands: [hand("right", 0.65, 0.35 + i * 0.014, Math.max(0.03, 0.12 - i * 0.03)), LEFT_REST()],
    });
  }
  const events = run(engine, frames);
  assert.deepEqual(events.map((e) => e.sound), ["Na"]);
});

test("strike with fingers gradually closing fires Dha only, no late Na", () => {
  const engine = new GestureEngine();
  const frames: HandFrame[] = [
    { timestampMs: 0, hands: [hand("right", 0.65, 0.35, 0.12), LEFT_REST()] },
  ];
  for (let i = 1; i <= 10; i++) {
    // Gap closes from open to pinched during/after the strike motion.
    const gap = Math.max(0.03, 0.12 - i * 0.012);
    frames.push({
      timestampMs: i * 33,
      hands: [hand("right", 0.65, 0.35 + Math.min(i, 5) * 0.014, gap), LEFT_REST()],
    });
  }
  const events = run(engine, frames);
  assert.deepEqual(events.map((e) => e.sound), ["Dha"]);
});

test("legit Dha then Na a half-matra later both fire", () => {
  const engine = new GestureEngine();
  const frames: HandFrame[] = [
    { timestampMs: 0, hands: [hand("right", 0.65, 0.35), LEFT_REST()] },
  ];
  for (let i = 1; i <= 5; i++)
    frames.push({ timestampMs: i * 33, hands: [hand("right", 0.65, 0.35 + i * 0.014), LEFT_REST()] });
  // Hand back up, open, then pinch at ~400 ms.
  frames.push({ timestampMs: 250, hands: [hand("right", 0.65, 0.38), LEFT_REST()] });
  frames.push({ timestampMs: 400, hands: [hand("right", 0.65, 0.38, 0.03), LEFT_REST()] });
  const events = run(engine, frames);
  assert.deepEqual(events.map((e) => e.sound), ["Dha", "Na"]);
});

test("harmonium zone boundary jitter does not oscillate or refire", () => {
  const engine = new GestureEngine({ harmoniumTrigger: "dwell" });
  engine.setActiveRole("harmonium");
  const frames: HandFrame[] = [];
  // Settle in Ga (y 0.42), then jitter across the Ga/Re boundary (0.5).
  for (let i = 0; i < 6; i++)
    frames.push({ timestampMs: i * 33, hands: [hand("right", 0.65, 0.42)] });
  for (let i = 6; i < 30; i++)
    frames.push({
      timestampMs: i * 33,
      hands: [hand("right", 0.65, i % 2 === 0 ? 0.46 : 0.49)], // palm y = y+0.03, jittering across 0.5
    });
  const events = run(engine, frames);
  assert.deepEqual(events.map((e) => e.sound), ["Ga"]);
});

test("harmonium dwell resets when the hand leaves the zone early", () => {
  const engine = new GestureEngine({ harmoniumTrigger: "dwell" });
  engine.setActiveRole("harmonium");
  const frames: HandFrame[] = [
    { timestampMs: 0, hands: [hand("right", 0.65, 0.42)] }, // Ga
    { timestampMs: 50, hands: [hand("right", 0.65, 0.42)] },
    { timestampMs: 80, hands: [hand("right", 0.65, 0.75)] }, // jump to Sa
    { timestampMs: 130, hands: [hand("right", 0.65, 0.75)] },
    { timestampMs: 200, hands: [hand("right", 0.65, 0.75)] }, // dwell done
  ];
  const events = run(engine, frames);
  assert.deepEqual(events.map((e) => e.sound), ["Sa"]);
});

test("lost hand: reappearing lower does not fire a phantom strike", () => {
  const engine = new GestureEngine();
  const frames: HandFrame[] = [
    { timestampMs: 0, hands: [hand("right", 0.65, 0.3), LEFT_REST()] },
    { timestampMs: 33, hands: [hand("right", 0.65, 0.305), LEFT_REST()] },
    { timestampMs: 66, hands: [LEFT_REST()] }, // right hand lost
    { timestampMs: 400, hands: [LEFT_REST()] },
    { timestampMs: 433, hands: [hand("right", 0.65, 0.6), LEFT_REST()] }, // back, lower
    { timestampMs: 466, hands: [hand("right", 0.65, 0.6), LEFT_REST()] },
  ];
  assert.deepEqual(run(engine, frames), []);
  assert.equal(engine.debugState(1000).hint, "show-both-hands"); // both stale by then
});

test("lost hand: reappearing already pinched does not fire Na", () => {
  const engine = new GestureEngine();
  const frames: HandFrame[] = [
    { timestampMs: 0, hands: [hand("right", 0.65, 0.4), LEFT_REST()] },
    { timestampMs: 33, hands: [LEFT_REST()] }, // lost
    { timestampMs: 300, hands: [hand("right", 0.65, 0.4, 0.03), LEFT_REST()] }, // back pinched
    { timestampMs: 400, hands: [hand("right", 0.65, 0.4, 0.12), LEFT_REST()] }, // open
    { timestampMs: 500, hands: [hand("right", 0.65, 0.4, 0.03), LEFT_REST()] }, // pinch again
  ];
  const events = run(engine, frames);
  assert.deepEqual(events.map((e) => e.sound), ["Na"]);
  assert.equal(events[0].capturedAtMs, 500);
});

test("lost hand: harmonium dwell does not fire instantly on return", () => {
  const engine = new GestureEngine({ harmoniumTrigger: "dwell" });
  engine.setActiveRole("harmonium");
  const frames: HandFrame[] = [
    { timestampMs: 0, hands: [hand("right", 0.65, 0.42)] },
    { timestampMs: 50, hands: [] }, // lost before dwell completes
    { timestampMs: 900, hands: [hand("right", 0.65, 0.42)] }, // returns
    { timestampMs: 950, hands: [hand("right", 0.65, 0.42)] },
    { timestampMs: 1050, hands: [hand("right", 0.65, 0.42)] }, // dwell done
  ];
  const events = run(engine, frames);
  assert.deepEqual(events.map((e) => e.sound), ["Ga"]);
  assert.equal(events[0].capturedAtMs, 1050);
});

test("low light: hint shows, gestures still emit, Tap stays the offer", () => {
  const engine = new GestureEngine();
  engine.setLowLight(true);
  const frames: HandFrame[] = [
    { timestampMs: 0, hands: [hand("right", 0.65, 0.35), LEFT_REST()] },
  ];
  for (let i = 1; i <= 5; i++)
    frames.push({ timestampMs: i * 33, hands: [hand("right", 0.65, 0.35 + i * 0.014), LEFT_REST()] });
  const events = run(engine, frames);
  assert.deepEqual(events.map((e) => e.sound), ["Dha"]);
  assert.equal(engine.debugState(200).hint, "more-light");
  engine.setLowLight(false);
  assert.equal(engine.debugState(200).hint, null);
});

test("taali: one hand lost mid-meet does not double-fire on return", () => {
  const engine = new GestureEngine();
  engine.setActiveRole("taali");
  const frames: HandFrame[] = [
    { timestampMs: 0, hands: [hand("left", 0.3, 0.45), hand("right", 0.7, 0.45)] },
    { timestampMs: 100, hands: [hand("left", 0.45, 0.45), hand("right", 0.55, 0.45)] }, // meet
    { timestampMs: 150, hands: [hand("left", 0.45, 0.45)] }, // right lost
    { timestampMs: 400, hands: [hand("left", 0.45, 0.45), hand("right", 0.55, 0.45)] }, // back, still met
    { timestampMs: 600, hands: [hand("left", 0.3, 0.45), hand("right", 0.7, 0.45)] }, // separate
    { timestampMs: 800, hands: [hand("left", 0.45, 0.45), hand("right", 0.55, 0.45)] }, // meet again
  ];
  const events = run(engine, frames);
  assert.deepEqual(events.map((e) => e.sound), ["taali", "taali"]);
});

test("simultaneous two-hand strike fires Dha and Ge once each", () => {
  const engine = new GestureEngine();
  const frames: HandFrame[] = [
    { timestampMs: 0, hands: [hand("left", 0.2, 0.35), hand("right", 0.8, 0.35)] },
  ];
  for (let i = 1; i <= 5; i++)
    frames.push({
      timestampMs: i * 33,
      hands: [hand("left", 0.2, 0.35 + i * 0.014), hand("right", 0.8, 0.35 + i * 0.014)],
    });
  const sounds = run(engine, frames).map((e) => e.sound).sort();
  assert.deepEqual(sounds, ["Dha", "Ge"]);
});

test("harmonium pinch role never emits Na; dholak pinch never emits a note", () => {
  const harmonium = new GestureEngine({ harmoniumTrigger: "pinch" });
  harmonium.setActiveRole("harmonium");
  const hEvents = run(harmonium, [
    { timestampMs: 0, hands: [hand("right", 0.65, 0.42)] },
    { timestampMs: 100, hands: [hand("right", 0.65, 0.42, 0.03)] },
  ]);
  assert.deepEqual(hEvents.map((e) => e.sound), ["Ga"]);

  const dholak = new GestureEngine();
  const dEvents = run(dholak, [
    { timestampMs: 0, hands: [hand("right", 0.65, 0.42), LEFT_REST()] },
    { timestampMs: 100, hands: [hand("right", 0.65, 0.42, 0.03), LEFT_REST()] },
  ]);
  assert.deepEqual(dEvents.map((e) => e.sound), ["Na"]);
});
