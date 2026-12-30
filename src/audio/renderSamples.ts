// Silsila — headless sample rendering (Worker 2, src/audio)
// Pure PCM synthesis mirroring sounds.ts recipes/parameters, so A/B WAVs
// can be rendered without a browser and judged by ear from files alone.
// These renders are the synthesized voices, not recordings; sound quality
// is UNVERIFIED until the user listens.

import { HARMONIUM_FREQ, resolveSoundParams } from "./sounds.ts";
import type { SoundParams, SoundVariant } from "./sounds.ts";
import type { Sound } from "../input/types.ts";

export const RENDERABLE_SOUNDS: readonly Sound[] = [
  "Dha", "Ge", "Na", "Sa", "Re", "Ga", "Pa", "taali",
];

/** Deterministic noise (seeded LCG) so renders are reproducible. */
function makeNoise(length: number, seed = 123456789): Float32Array {
  const out = new Float32Array(length);
  let state = seed;
  for (let i = 0; i < length; i++) {
    state = (state * 1103515245 + 12345) & 0x7fffffff;
    out[i] = (state / 0x40000000) - 1;
  }
  return out;
}

function addTone(
  pcm: Float32Array,
  sampleRate: number,
  startHz: number,
  endHz: number,
  peak: number,
  decaySec: number,
  wave: "sine" | "saw" = "sine",
  detuneCents = 0,
): void {
  const detune = Math.pow(2, detuneCents / 1200);
  let phase = 0;
  for (let i = 0; i < pcm.length; i++) {
    const t = i / sampleRate;
    const freq =
      (startHz * Math.pow(endHz / startHz, Math.min(1, t / 0.12))) * detune;
    phase += (2 * Math.PI * freq) / sampleRate;
    const env = peak * Math.exp(-t / (decaySec / 3));
    const value =
      wave === "sine" ? Math.sin(phase) : 2 * ((phase / (2 * Math.PI)) % 1) - 1;
    pcm[i] += env * value;
  }
}

function addNoiseBurst(
  pcm: Float32Array,
  sampleRate: number,
  startSec: number,
  peak: number,
  decaySec: number,
  lowpassHz: number,
): void {
  const noise = makeNoise(pcm.length, 987654321 + Math.round(startSec * 1000));
  const alpha = Math.min(1, (2 * Math.PI * lowpassHz) / sampleRate);
  let filtered = 0;
  const start = Math.floor(startSec * sampleRate);
  for (let i = start; i < pcm.length; i++) {
    filtered += alpha * (noise[i] - filtered);
    const t = (i - start) / sampleRate;
    pcm[i] += peak * Math.exp(-t / (decaySec / 3)) * filtered;
  }
}

function renderBass(pcm: Float32Array, sr: number, p: SoundParams): void {
  addTone(pcm, sr, p.bassStartHz, p.bassEndHz, 0.85, p.bassDecaySec);
  addNoiseBurst(pcm, sr, 0, 0.35, 0.05, p.bassNoiseCutoffHz);
}

function renderTreble(pcm: Float32Array, sr: number, p: SoundParams): void {
  addTone(pcm, sr, p.trebleHz, p.trebleHz, 0.45, p.trebleDecaySec);
  addTone(pcm, sr, p.trebleHz * 1.5, p.trebleHz * 1.5, 0.25, p.trebleDecaySec);
  addTone(pcm, sr, p.trebleHz * 2.02, p.trebleHz * 2.02, 0.14, p.trebleDecaySec);
  addNoiseBurst(pcm, sr, 0, 0.3, 0.04, p.trebleNoiseHz);
}

/**
 * Render one voice to mono PCM. Duration defaults to 1 s (harmonium holds
 * ~1 matra then releases inside that second).
 */
export function renderVoicePcm(
  sound: Sound,
  variant: SoundVariant | SoundParams = "warm",
  sampleRate = 44100,
  durationSec = 1,
): Float32Array {
  const params = resolveSoundParams(variant);
  const pcm = new Float32Array(Math.floor(sampleRate * durationSec));
  switch (sound) {
    case "Dha":
      renderBass(pcm, sampleRate, params);
      renderTreble(pcm, sampleRate, params);
      break;
    case "Ge":
      renderBass(pcm, sampleRate, params);
      break;
    case "Na":
      renderTreble(pcm, sampleRate, params);
      break;
    case "taali":
      for (const [offsetMs, level] of [
        [0, 0.7], [9, 0.55], [19, 0.45], [31, 0.6],
      ] as const) {
        addNoiseBurst(
          pcm, sampleRate, offsetMs / 1000, level,
          params.taaliDecaySec, params.taaliBandHz * 1.6,
        );
      }
      break;
    default: {
      // Harmonium reed: detuned saws + octave, slow attack, hold, release.
      const freq = HARMONIUM_FREQ[sound];
      const holdSec = 0.62;
      const reed = new Float32Array(pcm.length);
      addTone(reed, sampleRate, freq, freq, 0.22, 10, "saw", -4);
      addTone(reed, sampleRate, freq, freq, 0.22, 10, "saw", 4);
      addTone(reed, sampleRate, freq * 2, freq * 2,
        0.22 * params.harmoniumOctaveLevel, 10, "saw");
      // Crude one-pole lowpass to mimic the reed filter.
      const alpha = Math.min(1, (2 * Math.PI * params.harmoniumCutoffHz) / sampleRate);
      let filtered = 0;
      for (let i = 0; i < pcm.length; i++) {
        filtered += alpha * (reed[i] - filtered);
        const t = i / sampleRate;
        const attack = Math.min(1, t / params.harmoniumAttackSec);
        const release =
          t <= holdSec ? 1 : Math.exp(-(t - holdSec) / 0.08);
        pcm[i] = filtered * attack * release * 1.6;
      }
      addNoiseBurst(pcm, sampleRate, 0,
        params.harmoniumBreathLevel * 2, holdSec, freq * 3);
      break;
    }
  }
  // Soft-normalize to -1 dBFS peak so A/B files are level-matched.
  let peak = 0;
  for (const v of pcm) peak = Math.max(peak, Math.abs(v));
  if (peak > 0) {
    const gain = 0.89 / peak;
    for (let i = 0; i < pcm.length; i++) pcm[i] *= gain;
  }
  return pcm;
}

/** Encode mono PCM as 16-bit WAV bytes. */
export function encodeWav(pcm: Float32Array, sampleRate = 44100): Uint8Array {
  const bytes = new Uint8Array(44 + pcm.length * 2);
  const view = new DataView(bytes.buffer);
  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + pcm.length * 2, true);
  writeAscii(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, "data");
  view.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) {
    const clamped = Math.max(-1, Math.min(1, pcm[i]));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }
  return bytes;
}

export function sampleFileName(sound: Sound, variant: SoundVariant): string {
  return `${sound}-${variant}.wav`;
}
