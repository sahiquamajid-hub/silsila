// Worker 2 build-10 supplement tests: elder voice module + route pan.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  ElderVoiceSlot,
  elderPlaybackPlan,
  normalizationGain,
  trimSilence,
  validateElderVoice,
  waveformPeaks,
} from "../elderVoice.ts";
import {
  buildPlaybackSchedule,
  panForLayer,
  routePanSequence,
} from "../schedule.ts";
import { MATRA_MS } from "../quantizer.ts";

test("elder validation: caps, formats, codec suffix tolerated", () => {
  assert.equal(validateElderVoice({
    durationSec: 8, mimeType: "audio/webm;codecs=opus", sizeBytes: 200_000,
  }).ok, true);
  assert.ok(validateElderVoice({
    durationSec: 25, mimeType: "audio/webm", sizeBytes: 1,
  }).errors.includes("duration-over-cap"));
  assert.ok(validateElderVoice({
    durationSec: 5, mimeType: "video/mp4", sizeBytes: 1,
  }).errors.includes("unsupported-format"));
  assert.ok(validateElderVoice({
    durationSec: 5, mimeType: "audio/wav", sizeBytes: 9_000_000,
  }).errors.includes("size-over-cap"));
});

test("elder trim silence head/tail with pad; all-silence flagged", () => {
  const sr = 1000;
  const pcm = new Float32Array(3000);
  for (let i = 1000; i < 2000; i++) pcm[i] = 0.5;
  const trimmed = trimSilence(pcm, sr);
  assert.equal(trimmed.allSilence, false);
  assert.ok(Math.abs(trimmed.startMs - 920) < 2);
  assert.ok(Math.abs(trimmed.endMs - 2080) < 2);
  assert.equal(trimSilence(new Float32Array(100), sr).allSilence, true);
});

test("elder normalization: quiet voice lifted, peak ceiling respected", () => {
  const quiet = new Float32Array(1000).fill(0.02);
  assert.ok(normalizationGain(quiet) > 3);
  const spiky = new Float32Array(1000).fill(0.01);
  spiky[0] = 0.95;
  const gain = normalizationGain(spiky);
  assert.ok(0.95 * gain <= 0.89 + 1e-6);
  assert.equal(normalizationGain(new Float32Array(0)), 1);
});

test("elder waveform peaks + playback plan + delete/replace semantics", () => {
  const pcm = new Float32Array([0, 0.5, -0.25, 1, 0, 0.1, -0.9, 0]);
  const peaks = waveformPeaks(pcm, 4);
  assert.equal(peaks.length, 4);
  assert.ok(peaks.every((p) => p >= 0 && p <= 1));
  assert.equal(Math.max(...peaks), 1);

  const plan = elderPlaybackPlan(10_000, 4000, MATRA_MS);
  assert.ok(Math.abs(plan.startMs - (10_000 - MATRA_MS)) < 1e-9);
  assert.equal(plan.endMs, plan.startMs + 4000);
  assert.ok(plan.thekaDuckGain < 1);

  const slot = new ElderVoiceSlot();
  assert.equal(slot.currentState, "empty");
  assert.equal(slot.set({ durationSec: 6, mimeType: "audio/mp4", sizeBytes: 10 }).ok, true);
  assert.equal(slot.currentState, "present");
  slot.set({ durationSec: 7, mimeType: "audio/mp4", sizeBytes: 10 });
  assert.equal(slot.current?.durationSec, 7); // replaced, old discarded
  assert.equal(slot.set({ durationSec: 99, mimeType: "audio/mp4", sizeBytes: 10 }).ok, false);
  assert.equal(slot.current?.durationSec, 7); // invalid replace keeps old
  slot.delete();
  assert.equal(slot.currentState, "deleted");
  assert.equal(slot.current, null);
});

test("route pan: deterministic, bounded, chain order, in schedule", () => {
  assert.deepEqual(routePanSequence(3), [-0.35, 0, 0.35]);
  assert.deepEqual(routePanSequence(1), [0]);
  assert.ok(routePanSequence(3).every((p) => Math.abs(p) <= 0.35));
  assert.equal(panForLayer(0, 2), -0.35);
  assert.equal(panForLayer(1, 2), 0.35);
  const layers = [0, 1, 2].map((i) => ({
    events: [{
      t_ms: i * MATRA_MS,
      role: (["dholak", "harmonium", "taali"] as const)[i],
      sound: (["Dha", "Sa", "taali"] as const)[i],
      raw_offset_ms: 0,
    }],
  }));
  const schedule = buildPlaybackSchedule(layers, 0, 1, "grid");
  assert.deepEqual(schedule.map((h) => h.pan), [-0.35, 0, 0.35]);
});
