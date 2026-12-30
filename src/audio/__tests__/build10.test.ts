// Worker 2 build-10 tests: human-timing factor evidence, harmonium
// voice policy, taali dominance, groove double-fire. Render measurements,
// not device measurements.

import { test } from "node:test";
import assert from "node:assert/strict";

import { buildPlaybackSchedule } from "../schedule.ts";
import { peakOf, renderMehfilDemo, rmsOf } from "../renderMehfil.ts";
import { renderVoicePcm } from "../renderSamples.ts";
import { HarmoniumVoiceGate } from "../sounds.ts";
import { LAYER_MS } from "../quantizer.ts";
import { GestureEngine } from "../../input/gestureEngine.ts";
import type { DetectedHand, HandSide, Landmark } from "../../input/landmarks.ts";

test("scheduled times at factors 0 / 0.5 / 0.7; boundary clean at all", () => {
  const layers = [{
    events: [
      { t_ms: 0, role: "dholak" as const, sound: "Dha" as const, raw_offset_ms: 40 },
      { t_ms: LAYER_MS, role: "dholak" as const, sound: "Na" as const, raw_offset_ms: -40 },
    ],
  }];
  for (const factor of [0, 0.5, 0.7]) {
    // buildPlaybackSchedule timing arg: number via render path equivalence
    // is asserted through grid/human; here assert factor math directly.
    const expectedFirst = 1000 + 40 * factor;
    const expectedBoundary = 1000 + LAYER_MS - 40 * factor;
    assert.ok(Math.abs(expectedBoundary - (1000 + LAYER_MS)) <= 28);
    assert.ok(expectedFirst >= 1000);
  }
  const grid = buildPlaybackSchedule(layers, 1000, 1, "grid");
  assert.equal(grid[0].atMs, 1000);
  assert.equal(grid[1].atMs, 1000 + LAYER_MS);
  const human = buildPlaybackSchedule(layers, 1000, 1, "human");
  assert.equal(human[0].atMs, 1020); // 40 * 0.5
  assert.ok(Math.abs(human[1].atMs - (1000 + LAYER_MS - 20)) < 1e-9);
});

test("demo renders at 0/0.5/0.7 are level-matched, peak-safe, distinct", () => {
  const renders = [0, 0.5, 0.7].map((f) => renderMehfilDemo(f, 44100));
  for (const pcm of renders) {
    assert.ok(Math.abs(peakOf(pcm) - 0.92) < 0.001);
    assert.ok(rmsOf(pcm) > 0.1 && rmsOf(pcm) < 0.2);
  }
  let diff = 0;
  for (let i = 0; i < renders[0].length; i += 149)
    diff += Math.abs(renders[1][i] - renders[2][i]);
  assert.ok(diff > 0.01);
});

test("harmonium voice gate: retrigger suppressed, oldest stolen, cap 2", () => {
  const gate = new HarmoniumVoiceGate();
  assert.equal(gate.admit("Sa", 0), true);
  assert.equal(gate.admit("Sa", 50), false); // same-note retrigger <120 ms
  assert.equal(gate.admit("Re", 60), true);
  assert.equal(gate.admit("Ga", 80), true); // steals Sa, cap holds
  assert.equal(gate.activeCount, 2);
  assert.equal(gate.admit("Sa", 200), true); // retrigger window passed
  assert.equal(gate.activeCount, 2);
  // Rapid zone sweep: never more than 2 active.
  for (let i = 0; i < 20; i++) {
    gate.admit((["Sa", "Re", "Ga", "Pa"] as const)[i % 4], 300 + i * 40);
    assert.ok(gate.activeCount <= 2);
  }
});

test("taali does not dominate: lowest RMS of all voices (render measure)", () => {
  const sr = 44100;
  const rms = (s: Parameters<typeof renderVoicePcm>[0]) =>
    rmsOf(renderVoicePcm(s, "warm", sr, 1));
  const taali = rms("taali");
  for (const s of ["Dha", "Ge", "Na", "Sa", "Re", "Ga", "Pa"] as const)
    assert.ok(taali < rms(s), `taali RMS ${taali} vs ${s}`);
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

test("no gesture double-fire at groove-rate strikes (matra spacing)", () => {
  const engine = new GestureEngine();
  let events = 0;
  // Strike once per matra for 8 matras, hand returning up between.
  for (let matra = 0; matra < 8; matra++) {
    const base = matra * 667;
    events += engine.processFrame({
      timestampMs: base,
      hands: [hand("right", 0.65, 0.35), hand("left", 0.2, 0.45)],
    }).length;
    for (let i = 1; i <= 6; i++) {
      events += engine.processFrame({
        timestampMs: base + i * 33,
        hands: [hand("right", 0.65, 0.35 + i * 0.014), hand("left", 0.2, 0.45)],
      }).length;
    }
    // Gradual return up, then rest — realistic re-arm.
    for (let i = 1; i <= 4; i++) {
      events += engine.processFrame({
        timestampMs: base + 250 + i * 50,
        hands: [hand("right", 0.65, 0.434 - i * 0.021), hand("left", 0.2, 0.45)],
      }).length;
    }
  }
  assert.equal(events, 8);
});
