// Silsila — stereo demo/capsule renders (Worker 2, src/audio)
// Chain progression + capsule finale as stereo WAVs, warm variant,
// human timing 0.5 (final), route pan, deterministic byte-identical
// renders. Synthesized; final quality UNVERIFIED by ear.

import { HUMAN_TIMING_FACTOR, THEKA, THEKA_GROOVE } from "./clock.ts";
import { TIHAI_BUILDUP } from "./coach.ts";
import { EXAMPLE_MEHFIL } from "./exampleMehfil.ts";
import { CYCLE_MS, MATRA_MS } from "./quantizer.ts";
import { peakOf, softLimit } from "./renderMehfil.ts";
import { renderVoicePcm } from "./renderSamples.ts";
import { panForLayer } from "./schedule.ts";
import type { Sound, ThekaBol } from "../input/types.ts";

export interface StereoPcm {
  left: Float32Array;
  right: Float32Array;
  sampleRate: number;
}

const THEKA_VOICE: Record<ThekaBol, Sound> = {
  Dha: "Dha", Ge: "Ge", Na: "Na", Ti: "Na", Ka: "Ge", Dhi: "Dha",
};

/** Equal-power pan gains. */
export function panGains(pan: number): { left: number; right: number } {
  const angle = ((pan + 1) * Math.PI) / 4;
  return { left: Math.cos(angle), right: Math.sin(angle) };
}

class StereoMixer {
  left: Float32Array;
  right: Float32Array;
  private sampleRate: number;
  constructor(sampleRate: number, durationMs: number) {
    this.sampleRate = sampleRate;
    const n = Math.floor((durationMs / 1000) * sampleRate);
    this.left = new Float32Array(n);
    this.right = new Float32Array(n);
  }
  add(sound: Sound, atMs: number, gain: number, pan = 0): void {
    const voice = renderVoicePcm(sound, "warm", this.sampleRate, 1);
    const { left, right } = panGains(pan);
    const start = Math.floor((atMs / 1000) * this.sampleRate);
    for (let i = 0; i < voice.length && start + i < this.left.length; i++) {
      if (start + i < 0) continue;
      this.left[start + i] += voice[i] * gain * left;
      this.right[start + i] += voice[i] * gain * right;
    }
  }
  thekaCycle(startMs: number, gainScale = 1): void {
    for (let m = 0; m < 8; m++) {
      this.add(
        THEKA_VOICE[THEKA[m]],
        startMs + m * MATRA_MS + THEKA_GROOVE[m].offsetMs,
        0.32 * THEKA_GROOVE[m].velocity * gainScale,
        0,
      );
    }
  }
  layerCycle(layerIndex: number, startMs: number): void {
    const layer = EXAMPLE_MEHFIL.layers[layerIndex];
    const pan = panForLayer(layerIndex, EXAMPLE_MEHFIL.layers.length);
    for (const event of layer.events) {
      if (event.t_ms >= CYCLE_MS) continue; // first cycle of the layer
      this.add(
        event.sound,
        startMs + event.t_ms + event.raw_offset_ms * HUMAN_TIMING_FACTOR,
        event.role === "harmonium" ? 0.5 : 0.62,
        pan,
      );
    }
  }
  tihai(startMs: number): void {
    const sequence: Sound[] = ["Dha", "Ge", "Na", "Dha", "Ge", "Na", "Dha", "Ge", "Na"];
    sequence.forEach((sound, i) => {
      const atMs = startMs + i * MATRA_MS;
      this.add(sound, atMs, 0.45 + 0.4 * TIHAI_BUILDUP[i].intensity, 0);
      if (i < 8 && TIHAI_BUILDUP[i].backingGain > 0) {
        const m = i % 8;
        this.add(
          THEKA_VOICE[THEKA[m]],
          atMs + THEKA_GROOVE[m].offsetMs,
          0.3 * TIHAI_BUILDUP[i].backingGain * THEKA_GROOVE[m].velocity,
          0,
        );
      }
    });
  }
  finish(): StereoPcm {
    let left = softLimit(this.left);
    let right = softLimit(this.right);
    const peak = Math.max(peakOf(left), peakOf(right));
    if (peak > 0) {
      const gain = 0.92 / peak; // level-matched, under ceiling
      left = left.map((v) => v * gain);
      right = right.map((v) => v * gain);
    }
    return { left, right, sampleRate: this.sampleRate };
  }
}

export interface DemoSection {
  label: string;
  startMs: number;
  endMs: number;
}

export const CHAIN_PROGRESSION_SECTIONS: DemoSection[] = [
  { label: "theka alone — one mohalla starts the taal", startMs: 0, endMs: CYCLE_MS },
  { label: "dholak layer joins", startMs: CYCLE_MS, endMs: 2 * CYCLE_MS },
  { label: "harmonium joins", startMs: 2 * CYCLE_MS, endMs: 3 * CYCLE_MS },
  { label: "taali joins — chain complete", startMs: 3 * CYCLE_MS, endMs: 4 * CYCLE_MS },
  { label: "tihai build-up and landing", startMs: 4 * CYCLE_MS, endMs: 4 * CYCLE_MS + 9 * MATRA_MS },
  {
    label: "capsule finale with route pan",
    startMs: 4 * CYCLE_MS + 9 * MATRA_MS,
    endMs: 5 * CYCLE_MS + 9 * MATRA_MS,
  },
];

export function renderChainProgression(sampleRate = 44100): StereoPcm {
  const totalMs = 5 * CYCLE_MS + 9 * MATRA_MS + 1000;
  const mix = new StereoMixer(sampleRate, totalMs);
  // Sections 1-4: theka + cumulative layers, one cycle each.
  for (let section = 0; section < 4; section++) {
    const start = section * CYCLE_MS;
    mix.thekaCycle(start);
    for (let layer = 0; layer < section; layer++) mix.layerCycle(layer, start);
  }
  mix.tihai(4 * CYCLE_MS);
  const finaleStart = 4 * CYCLE_MS + 9 * MATRA_MS;
  mix.thekaCycle(finaleStart);
  for (let layer = 0; layer < 3; layer++) mix.layerCycle(layer, finaleStart);
  return mix.finish();
}

/**
 * Capsule finale as the recipient hears it: elder-voice slot marked by
 * ducking the theka for the first two matras (no fake voice), three
 * layers with route pan, then tihai landing.
 */
export function renderCapsuleFinale(sampleRate = 44100): StereoPcm {
  const totalMs = 2 * CYCLE_MS + 9 * MATRA_MS + 1000;
  const mix = new StereoMixer(sampleRate, totalMs);
  for (let cycle = 0; cycle < 2; cycle++) {
    const start = cycle * CYCLE_MS;
    // Elder slot: first cycle theka ducked while the voice would play.
    mix.thekaCycle(start, cycle === 0 ? 0.35 : 1);
    for (let layer = 0; layer < 3; layer++) mix.layerCycle(layer, start);
  }
  mix.tihai(2 * CYCLE_MS);
  return mix.finish();
}

/** Encode stereo PCM as 16-bit WAV bytes. Deterministic. */
export function encodeWavStereo(pcm: StereoPcm): Uint8Array {
  const frames = pcm.left.length;
  const bytes = new Uint8Array(44 + frames * 4);
  const view = new DataView(bytes.buffer);
  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++)
      view.setUint8(offset + i, text.charCodeAt(i));
  };
  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + frames * 4, true);
  writeAscii(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true); // stereo
  view.setUint32(24, pcm.sampleRate, true);
  view.setUint32(28, pcm.sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeAscii(36, "data");
  view.setUint32(40, frames * 4, true);
  for (let i = 0; i < frames; i++) {
    const l = Math.max(-1, Math.min(1, pcm.left[i]));
    const r = Math.max(-1, Math.min(1, pcm.right[i]));
    view.setInt16(44 + i * 4, Math.round(l * 32767), true);
    view.setInt16(44 + i * 4 + 2, Math.round(r * 32767), true);
  }
  return bytes;
}
