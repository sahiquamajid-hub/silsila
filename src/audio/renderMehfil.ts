// Silsila — offline mehfil demo render (Worker 2, src/audio)
// Example mehfil: grooved theka + three layers + tihai landing, warm
// variant, human-timing or grid. Lets the first-10-seconds bar be judged
// by ear without the app. Synthesized; final quality UNVERIFIED by ear.

import { HUMAN_TIMING_FACTOR, THEKA, THEKA_GROOVE } from "./clock.ts";
import { TIHAI_BUILDUP } from "./coach.ts";
import { EXAMPLE_MEHFIL } from "./exampleMehfil.ts";
import { LAYER_MS, MATRA_MS } from "./quantizer.ts";
import { renderVoicePcm } from "./renderSamples.ts";
import type { Sound, ThekaBol } from "../input/types.ts";

const THEKA_VOICE: Record<ThekaBol, Sound> = {
  Dha: "Dha", Ge: "Ge", Na: "Na", Ti: "Na", Ka: "Ge", Dhi: "Dha",
};
const THEKA_LEVEL: Record<ThekaBol, number> = {
  Dha: 1, Ge: 0.9, Na: 0.85, Ti: 0.55, Ka: 0.5, Dhi: 0.8,
};

/** Soft limiter: tanh knee above 0.7, ceiling ~0.95. Anti-clipping. */
export function softLimit(pcm: Float32Array): Float32Array {
  const out = new Float32Array(pcm.length);
  for (let i = 0; i < pcm.length; i++) {
    const v = pcm[i];
    out[i] = Math.abs(v) <= 0.7 ? v : Math.sign(v) * (0.7 + 0.25 * Math.tanh((Math.abs(v) - 0.7) / 0.25));
  }
  return out;
}

export function peakOf(pcm: Float32Array): number {
  let peak = 0;
  for (const v of pcm) peak = Math.max(peak, Math.abs(v));
  return peak;
}

function addVoice(
  mix: Float32Array,
  sampleRate: number,
  sound: Sound,
  atMs: number,
  gain: number,
): void {
  const voice = renderVoicePcm(sound, "warm", sampleRate, 1);
  const start = Math.floor((atMs / 1000) * sampleRate);
  for (let i = 0; i < voice.length && start + i < mix.length; i++) {
    if (start + i >= 0) mix[start + i] += voice[i] * gain;
  }
}

/**
 * Render the demo: 2 cycles of example layers over grooved theka, then
 * the 9-hit tihai with build-up/ducking and space before the landing.
 * Duration = layer (10.67 s) + tihai (9 matras) + 1 s tail.
 */
export function renderMehfilDemo(
  timing: "human" | "grid" | number = "human",
  sampleRate = 44100,
): Float32Array {
  const factor =
    typeof timing === "number"
      ? timing
      : timing === "human"
        ? HUMAN_TIMING_FACTOR
        : 0;
  const durationMs = LAYER_MS + 9 * MATRA_MS + 1000;
  const mix = new Float32Array(Math.floor((durationMs / 1000) * sampleRate));

  // Theka under the layers (groove velocity + microtiming, sits under).
  for (let m = 0; m < 16; m++) {
    const matra = m % 8;
    addVoice(
      mix, sampleRate, THEKA_VOICE[THEKA[matra]],
      m * MATRA_MS + THEKA_GROOVE[matra].offsetMs,
      0.32 * THEKA_GROOVE[matra].velocity * THEKA_LEVEL[THEKA[matra]],
    );
  }
  // Three example layers, human timing per Head spec.
  for (const layer of EXAMPLE_MEHFIL.layers) {
    for (const event of layer.events) {
      addVoice(
        mix, sampleRate, event.sound,
        event.t_ms + event.raw_offset_ms * factor,
        event.role === "harmonium" ? 0.5 : 0.62,
      );
    }
  }
  // Tihai: build-up intensity, ducking theka, space before landing.
  const tihaiStartMs = LAYER_MS;
  const sequence: Sound[] = ["Dha", "Ge", "Na", "Dha", "Ge", "Na", "Dha", "Ge", "Na"];
  sequence.forEach((sound, i) => {
    const atMs = tihaiStartMs + i * MATRA_MS;
    addVoice(mix, sampleRate, sound, atMs, 0.45 + 0.4 * TIHAI_BUILDUP[i].intensity);
    if (i < 8 && TIHAI_BUILDUP[i].backingGain > 0) {
      const matra = i % 8;
      addVoice(
        mix, sampleRate, THEKA_VOICE[THEKA[matra]],
        atMs + THEKA_GROOVE[matra].offsetMs,
        0.3 * TIHAI_BUILDUP[i].backingGain * THEKA_GROOVE[matra].velocity,
      );
    }
  });

  const limited = softLimit(mix);
  // Level-match renders for fair A/B by ear: normalize peak to 0.92.
  const peak = peakOf(limited);
  if (peak > 0) {
    const gain = 0.92 / peak;
    for (let i = 0; i < limited.length; i++) limited[i] *= gain;
  }
  return limited;
}

export function rmsOf(pcm: Float32Array): number {
  let sum = 0;
  for (const v of pcm) sum += v * v;
  return Math.sqrt(sum / Math.max(1, pcm.length));
}

export function mehfilDemoFileName(timing: "human" | "grid"): string {
  return `mehfil-demo-warm-${timing}-timing.wav`;
}
