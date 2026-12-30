// Worker 2 build-17 tests: accessibility data, mono downmix,
// listening-safety audit, one-handed tap layout. Synthetic/render only.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  beatCueSchedule,
  LISTENING_SAFETY,
  monoDownmix,
  sectionLoudness,
} from "../accessibility.ts";
import {
  CHAIN_PROGRESSION_SECTIONS,
  renderCapsuleFinale,
  renderChainProgression,
} from "../renderStereo.ts";
import { peakOf, rmsOf } from "../renderMehfil.ts";
import { normalizationGain } from "../elderVoice.ts";
import { ONE_HANDED_TAP_LAYOUT } from "../../input/tapLayout.ts";
import { KEY_TO_SOUND, TAP_PADS } from "../../input/tapInput.ts";

const FULL = { enabled: true, reducedMotion: false, announcements: true };

test("beat cues: count-in/sam/khali/landing, bilingual, no chatter", () => {
  const cues = beatCueSchedule(10_000, 2, FULL, {
    tihaiLandingMs: 21_000,
    layerCompleteMs: 22_000,
  });
  assert.equal(cues.filter((c) => c.kind === "count-in").length, 4);
  assert.equal(cues.filter((c) => c.kind === "sam").length, 2);
  assert.equal(cues.filter((c) => c.kind === "khali").length, 2);
  for (const cue of cues) {
    assert.ok(cue.text.en.length > 0 && cue.text.romanUrdu.length > 0);
    assert.ok(cue.visual.emphasis > 0 && cue.visual.emphasis <= 1);
  }
  // Announcements only at key moments: count-in start, first sam,
  // landing, complete — never every beat.
  const announced = cues.filter((c) => c.announce);
  assert.equal(announced.length, 4);
  // Sorted by time.
  for (let i = 1; i < cues.length; i++)
    assert.ok(cues[i].atMs >= cues[i - 1].atMs);
});

test("beat cues: reduced-motion and no-haptics respected in the data", () => {
  const calm = beatCueSchedule(10_000, 2, {
    enabled: false,
    reducedMotion: true,
    announcements: false,
  });
  for (const cue of calm) {
    assert.equal(cue.visual.motion, "none");
    assert.deepEqual(cue.haptic, []);
    assert.equal(cue.announce, false);
  }
  const lively = beatCueSchedule(10_000, 1, FULL);
  assert.ok(lively.some((c) => c.haptic.length > 0));
  assert.ok(lively.every((c) => c.visual.motion === "gentle-pulse"));
});

test("mono capsule: pan collapses, nothing disappears", () => {
  const stereo = renderCapsuleFinale(44100);
  const mono = monoDownmix(stereo);
  assert.equal(mono.length, stereo.left.length);
  assert.ok(peakOf(mono) <= LISTENING_SAFETY.peakCeiling + 0.001);
  // Mono energy comparable to stereo average: layers survive downmix.
  const stereoRms = Math.sqrt(
    (rmsOf(stereo.left) ** 2 + rmsOf(stereo.right) ** 2) / 2,
  );
  assert.ok(rmsOf(mono) > stereoRms * 0.8);
  // Every quarter of the finale has audible energy in mono.
  const quarter = Math.floor(mono.length / 4);
  for (let q = 0; q < 4; q++)
    assert.ok(rmsOf(mono.slice(q * quarter, (q + 1) * quarter)) > 0.02);
});

test("listening safety: peaks under ceiling, no sudden loudness jump", () => {
  const demo = renderChainProgression(44100);
  assert.ok(peakOf(demo.left) <= 0.921 && peakOf(demo.right) <= 0.921);
  const loudness = sectionLoudness(demo, CHAIN_PROGRESSION_SECTIONS);
  console.log(
    "section loudness dBFS:",
    loudness
      .map((s) => `${s.rmsDbfs.toFixed(1)}${s.stepDb === null ? "" : ` (${s.stepDb >= 0 ? "+" : ""}${s.stepDb.toFixed(1)})`}`)
      .join(" -> "),
  );
  for (const section of loudness) {
    if (section.stepDb !== null)
      assert.ok(
        Math.abs(section.stepDb) <= LISTENING_SAFETY.maxSectionStepDb,
        `${section.label} step ${section.stepDb} dB`,
      );
  }
  // Elder normalization can never push peak past its ceiling.
  for (const scale of [0.01, 0.1, 0.5, 1]) {
    const pcm = new Float32Array(4410).map((_, i) =>
      scale * Math.sin(i / 10),
    );
    const gain = normalizationGain(pcm);
    assert.ok(peakOf(pcm) * gain <= LISTENING_SAFETY.elderPeakCeiling + 1e-9);
  }
});

test("one-handed tap layout: complete, keyboard-consistent", () => {
  for (const hand of ["right-thumb", "left-thumb"] as const) {
    const layout = ONE_HANDED_TAP_LAYOUT[hand];
    assert.equal(layout.length, TAP_PADS.length);
    assert.deepEqual(
      layout.map((p) => p.sound).sort(),
      [...TAP_PADS].sort(),
    );
    assert.equal(layout[0].sound, "Dha"); // most-used at thumb rest
    for (const pad of layout) {
      assert.ok(pad.label.en.length > 0 && pad.label.romanUrdu.length > 0);
      const key = pad.key === "space" ? " " : pad.key;
      assert.equal(KEY_TO_SOUND[key], pad.sound);
    }
    // Harmonium rises away from the thumb: Sa before Re before Ga before Pa.
    const order = layout.map((p) => p.sound);
    assert.ok(order.indexOf("Sa") < order.indexOf("Re"));
    assert.ok(order.indexOf("Re") < order.indexOf("Ga"));
    assert.ok(order.indexOf("Ga") < order.indexOf("Pa"));
  }
});
