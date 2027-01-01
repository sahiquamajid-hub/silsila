// Worker 2 build-9 tests: Head quality decisions + mehfil bar.
// Warm default, dwell default, theka groove, human timing, tihai build-up.

import { test } from "node:test";
import assert from "node:assert/strict";

import { DEFAULT_SOUND_VARIANT, resolveSoundParams, SOUND_VARIANTS } from "../sounds.ts";
import { AudioEngine } from "../engine.ts";
import {
  HUMAN_TIMING_FACTOR,
  THEKA_GROOVE,
  thekaInWindow,
  thekaVelocity,
} from "../clock.ts";
import { TIHAI_BUILDUP, TihaiCoach } from "../coach.ts";
import { MATRA_MS } from "../quantizer.ts";
import {
  DEFAULT_GESTURE_CONFIG,
  HARMONIUM_TRIGGER_OPTIONS,
} from "../../input/gestureEngine.ts";

test("warm is the shipped default; current is internal switch only", () => {
  assert.equal(DEFAULT_SOUND_VARIANT, "warm");
  assert.equal(resolveSoundParams(), SOUND_VARIANTS.warm);
  const engine = new AudioEngine();
  assert.equal(engine.getSoundVariant(), "warm");
  engine.setSoundVariant("current");
  assert.equal(engine.getSoundVariant(), "current");
});

test("dwell is the default harmonium trigger; pinch is advanced", () => {
  assert.equal(DEFAULT_GESTURE_CONFIG.harmoniumTrigger, "dwell");
  assert.match(HARMONIUM_TRIGGER_OPTIONS[0].label, /default/);
  assert.match(HARMONIUM_TRIGGER_OPTIONS[1].label, /advanced/);
});

test("theka groove: sam accented, khali light, microtiming bounded", () => {
  assert.equal(THEKA_GROOVE.length, 8);
  assert.equal(thekaVelocity(0), 1);
  assert.equal(thekaVelocity(4), 0.55);
  assert.ok(THEKA_GROOVE.every((g) => Math.abs(g.offsetMs) <= 10));
  assert.ok(THEKA_GROOVE.every((g) => g.velocity > 0.5 && g.velocity <= 1));
  // Groove present from the first cycle, identical every cycle (no drift).
  const hits = thekaInWindow(100, 100, 100 + 2 * 8 * (MATRA_MS / 1000));
  assert.equal(hits.length, 16);
  for (let i = 0; i < 8; i++) {
    const cycleGap = hits[i + 8].whenSec - hits[i].whenSec;
    assert.ok(Math.abs(cycleGap - 8 * (MATRA_MS / 1000)) < 1e-9);
    assert.equal(hits[i].velocity, hits[i + 8].velocity);
  }
});

test("human timing factor preserves character without losing the grid", () => {
  assert.ok(HUMAN_TIMING_FACTOR >= 0.5 && HUMAN_TIMING_FACTOR < 1);
});

test("tihai build-up rises, backing ducks, landing has space", () => {
  assert.equal(TIHAI_BUILDUP.length, 9);
  for (let i = 1; i < 9; i++)
    assert.ok(TIHAI_BUILDUP[i].intensity > TIHAI_BUILDUP[i - 1].intensity);
  assert.equal(TIHAI_BUILDUP[8].intensity, 1);
  assert.equal(TIHAI_BUILDUP[8].backingGain, 0);
  const coach = new TihaiCoach(50_000);
  const first = coach.snapshot(50_000);
  assert.equal(first.intensity, TIHAI_BUILDUP[0].intensity);
  assert.ok(first.backingGain > 0);
});
