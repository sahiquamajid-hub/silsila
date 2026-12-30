// Worker 2 build-13 tests: stereo demo/capsule renders, determinism,
// pan verified by channel analysis. Render measurements only.

import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

import {
  CHAIN_PROGRESSION_SECTIONS,
  encodeWavStereo,
  panGains,
  renderCapsuleFinale,
  renderChainProgression,
} from "../renderStereo.ts";
import { peakOf, rmsOf } from "../renderMehfil.ts";
import { CYCLE_MS } from "../quantizer.ts";

const hash = (bytes: Uint8Array) =>
  createHash("sha256").update(bytes).digest("hex");

test("renders are deterministic: byte-identical across runs", () => {
  const a = encodeWavStereo(renderChainProgression(44100));
  const b = encodeWavStereo(renderChainProgression(44100));
  assert.equal(hash(a), hash(b));
  const c = encodeWavStereo(renderCapsuleFinale(44100));
  const d = encodeWavStereo(renderCapsuleFinale(44100));
  assert.equal(hash(c), hash(d));
});

test("chain progression: sections labelled, energy grows as layers join", () => {
  assert.equal(CHAIN_PROGRESSION_SECTIONS.length, 6);
  for (let i = 1; i < CHAIN_PROGRESSION_SECTIONS.length; i++)
    assert.equal(
      CHAIN_PROGRESSION_SECTIONS[i].startMs,
      CHAIN_PROGRESSION_SECTIONS[i - 1].endMs,
    );
  const pcm = renderChainProgression(44100);
  assert.ok(peakOf(pcm.left) <= 0.921 && peakOf(pcm.right) <= 0.921);
  const sectionRms = (index: number) => {
    const s = CHAIN_PROGRESSION_SECTIONS[index];
    const from = Math.floor((s.startMs / 1000) * 44100);
    const to = Math.floor((s.endMs / 1000) * 44100);
    return rmsOf(pcm.left.slice(from, to)) + rmsOf(pcm.right.slice(from, to));
  };
  // Theka alone is quieter than the full chain.
  assert.ok(sectionRms(0) < sectionRms(3));
  assert.ok(sectionRms(3) > 0.05);
});

test("capsule finale: stereo pan verified by channel analysis", () => {
  const pcm = renderCapsuleFinale(44100);
  assert.ok(peakOf(pcm.left) <= 0.921 && peakOf(pcm.right) <= 0.921);
  // Channels genuinely differ (pan is real, not dual mono).
  let diff = 0;
  for (let i = 0; i < pcm.left.length; i += 97)
    diff += Math.abs(pcm.left[i] - pcm.right[i]);
  assert.ok(diff > 0.1);
  // Pan gains: left layer favours left, right layer favours right.
  assert.ok(panGains(-0.35).left > panGains(-0.35).right);
  assert.ok(panGains(0.35).right > panGains(0.35).left);
  assert.ok(Math.abs(panGains(0).left - panGains(0).right) < 1e-9);
  // Duration covers 2 cycles + tihai.
  assert.ok(pcm.left.length / 44100 > (2 * CYCLE_MS) / 1000);
});
