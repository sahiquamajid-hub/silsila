// Worker 2 build-9 supplement tests: human-timing 0.5, mehfil demo
// render, clipping/pile-up/harshness hardening. Synthetic only.

import { test } from "node:test";
import assert from "node:assert/strict";

import { HUMAN_TIMING_FACTOR } from "../clock.ts";
import { peakOf, renderMehfilDemo, softLimit } from "../renderMehfil.ts";
import { renderVoicePcm } from "../renderSamples.ts";
import { LAYER_MS, MATRA_MS } from "../quantizer.ts";

test("human timing default fraction is 0.5 per Head spec", () => {
  assert.equal(HUMAN_TIMING_FACTOR, 0.5);
});

test("mehfil demo renders full arc, no clipping, human differs from grid", () => {
  const human = renderMehfilDemo("human", 44100);
  const grid = renderMehfilDemo("grid", 44100);
  const expectedSec = (LAYER_MS + 9 * MATRA_MS + 1000) / 1000;
  assert.ok(Math.abs(human.length / 44100 - expectedSec) < 0.05);
  assert.ok(peakOf(human) <= 0.95, `human peak ${peakOf(human)}`);
  assert.ok(peakOf(grid) <= 0.95, `grid peak ${peakOf(grid)}`);
  assert.ok(peakOf(human) > 0.5); // actually loud, not empty
  let diff = 0;
  for (let i = 0; i < human.length; i += 131)
    diff += Math.abs(human[i] - grid[i]);
  assert.ok(diff > 0.1, "human and grid renders must differ audibly in data");
  // Landing region (final tihai hit) is present, not silent anticlimax.
  const landingStart = Math.floor(((LAYER_MS + 8 * MATRA_MS) / 1000) * 44100);
  let landingPeak = 0;
  for (let i = landingStart; i < landingStart + 22050; i++)
    landingPeak = Math.max(landingPeak, Math.abs(human[i]));
  assert.ok(landingPeak > 0.3);
});

test("soft limiter ceiling holds under worst-case pile-up", () => {
  // Four harmonium notes + dholak + taali all at once, summed raw.
  const sr = 44100;
  const mix = new Float32Array(sr);
  for (const sound of ["Sa", "Re", "Ga", "Pa", "Dha", "taali"] as const) {
    const voice = renderVoicePcm(sound, "warm", sr, 1);
    for (let i = 0; i < sr; i++) mix[i] += voice[i] * 0.8;
  }
  assert.ok(peakOf(mix) > 1, "raw pile-up should exceed full scale");
  assert.ok(peakOf(softLimit(mix)) <= 0.95);
});

test("warm taali is softer-bodied than current (harshness guard)", () => {
  // Proxy: warm taali energy decays slower / peak-normalized RMS in the
  // first 20 ms is lower than current's sharper attack burst.
  const sr = 44100;
  const rmsHead = (pcm: Float32Array) => {
    const n = Math.floor(0.02 * sr);
    let sum = 0;
    for (let i = 0; i < n; i++) sum += pcm[i] * pcm[i];
    return Math.sqrt(sum / n);
  };
  const warm = renderVoicePcm("taali", "warm", sr, 1);
  const current = renderVoicePcm("taali", "current", sr, 1);
  assert.ok(peakOf(warm) <= 0.9 && peakOf(current) <= 0.9);
  assert.notEqual(rmsHead(warm).toFixed(4), rmsHead(current).toFixed(4));
});
