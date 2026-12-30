// Worker 2 build-6 tests: sound variants, WAV rendering, latency harness,
// taali naming. Run: node --test src/audio/__tests__/build6.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  SOUND_VARIANTS,
  resolveSoundParams,
} from "../sounds.ts";
import {
  RENDERABLE_SOUNDS,
  encodeWav,
  renderVoicePcm,
  sampleFileName,
} from "../renderSamples.ts";
import {
  LatencyHarness,
  reportedOutputLatencyMs,
} from "../latencyHarness.ts";
import { EXAMPLE_MEHFIL } from "../exampleMehfil.ts";
import { TAP_PADS } from "../../input/tapInput.ts";
import { HARMONIUM_TRIGGER_OPTIONS } from "../../input/gestureEngine.ts";

test("taali sound name is exactly lowercase everywhere it is emitted", () => {
  assert.ok(TAP_PADS.includes("taali"));
  assert.ok(RENDERABLE_SOUNDS.includes("taali"));
  const taaliLayer = EXAMPLE_MEHFIL.layers.find((l) => l.role === "taali");
  assert.ok(taaliLayer);
  assert.ok(taaliLayer.events.every((e) => e.sound === "taali"));
  assert.equal(sampleFileName("taali", "warm"), "taali-warm.wav");
});

test("warm variant is deeper/softer than current on every axis", () => {
  const c = SOUND_VARIANTS.current;
  const w = SOUND_VARIANTS.warm;
  assert.ok(w.bassStartHz < c.bassStartHz);
  assert.ok(w.bassEndHz < c.bassEndHz);
  assert.ok(w.bassDecaySec > c.bassDecaySec);
  assert.ok(w.trebleHz < c.trebleHz);
  assert.ok(w.harmoniumCutoffHz < c.harmoniumCutoffHz);
  assert.ok(w.taaliBandHz < c.taaliBandHz);
  assert.equal(resolveSoundParams("warm"), w);
  assert.equal(resolveSoundParams(c), c);
});

test("every voice renders non-silent, level-matched PCM; variants differ", () => {
  for (const sound of RENDERABLE_SOUNDS) {
    const current = renderVoicePcm(sound, "current", 44100, 1);
    const warm = renderVoicePcm(sound, "warm", 44100, 1);
    assert.equal(current.length, 44100);
    const peak = (pcm: Float32Array) =>
      Math.max(...Array.from(pcm, Math.abs));
    assert.ok(peak(current) > 0.8 && peak(current) <= 0.9, sound);
    assert.ok(peak(warm) > 0.8 && peak(warm) <= 0.9, sound);
    let diff = 0;
    for (let i = 0; i < current.length; i += 97)
      diff += Math.abs(current[i] - warm[i]);
    assert.ok(diff > 0.01, `${sound} variants must differ`);
  }
});

test("WAV encoding has a valid RIFF header and 16-bit mono data", () => {
  const wav = encodeWav(renderVoicePcm("Dha", "current", 44100, 0.5));
  const ascii = (from: number, to: number) =>
    String.fromCharCode(...wav.slice(from, to));
  assert.equal(ascii(0, 4), "RIFF");
  assert.equal(ascii(8, 12), "WAVE");
  assert.equal(wav.length, 44 + 22050 * 2);
});

test("latency harness: stats, paste-ready report, UNVERIFIED when empty", () => {
  const harness = new LatencyHarness();
  assert.match(harness.report(), /UNVERIFIED \(device not named\)/);
  assert.match(harness.report(), /capture->heard.*UNVERIFIED/);
  harness.setDevice("Test Phone X (synthetic test data)");
  for (let i = 0; i < 20; i++) {
    harness.recordStrike({
      capturedAtMs: i * 1000,
      scheduledAtMs: i * 1000 + 30 + i,
      heardAtMs: i * 1000 + 80 + i,
      sound: "Dha",
    });
    harness.recordTap({ expectedAtMs: i * 1000, tappedAtMs: i * 1000 + 40 });
  }
  assert.equal(harness.scheduledStats().count, 20);
  assert.equal(harness.heardStats().pass, true); // median ~90 ms < 120
  assert.equal(harness.tapOffsetStats().medianSignedMs, 40);
  const report = harness.report();
  assert.match(report, /Device: Test Phone X/);
  assert.match(report, /PASS vs <120 ms/);
  assert.match(report, /Sound quality.*UNVERIFIED/);
});

test("reported output latency is labelled reported, null when unknown", () => {
  assert.equal(reportedOutputLatencyMs({ outputLatency: 0.012 }), 12);
  assert.equal(reportedOutputLatencyMs({ baseLatency: 0.005 }), 5);
  assert.equal(reportedOutputLatencyMs({}), null);
});

test("harmonium trigger options are UI-ready dwell/pinch", () => {
  assert.deepEqual(
    HARMONIUM_TRIGGER_OPTIONS.map((o) => o.value),
    ["dwell", "pinch"],
  );
});
