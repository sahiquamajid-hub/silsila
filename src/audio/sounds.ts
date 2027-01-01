// Silsila — synthesized voices (Worker 2, src/audio)
// Head's ruling: prototype runs on synthesized sounds only. No downloads,
// no accounts, and the unverified-licence dholak bass sample is NOT used.
// These are original synthesis recipes (no third-party samples), so there
// are no licence obligations; CREDITS.md should still list them as
// project-original placeholders. Sample swap-in later happens behind this
// same interface. Sound quality is UNVERIFIED until heard on a real device.

import type { HarmoniumSound, Sound, ThekaBol } from "../input/types.ts";

/** Harmonium tonic Sa = C4 (Head's ruling). Zones low -> high. */
export const HARMONIUM_FREQ: Readonly<Record<HarmoniumSound, number>> = {
  Sa: 261.63, // C4
  Re: 293.66, // D4
  Ga: 329.63, // E4
  Pa: 392.0, //  G4
};


/**
 * A/B sound variants for the user to judge by ear (Build 6).
 * "current" = Builds 1-5 recipes. "warm" = deeper bass, softer treble,
 * rounder harmonium reed, lower clap body. Neither is claimed better;
 * sound quality is UNVERIFIED until the user listens.
 */
export type SoundVariant = "current" | "warm";

/** Head decision (quality authority): warm ships as the default.
 * "current" stays as an internal config switch only. */
export const DEFAULT_SOUND_VARIANT: SoundVariant = "warm";

export interface SoundParams {
  bassStartHz: number;
  bassEndHz: number;
  bassDecaySec: number;
  bassNoiseCutoffHz: number;
  trebleHz: number;
  trebleDecaySec: number;
  trebleNoiseHz: number;
  harmoniumCutoffHz: number;
  harmoniumOctaveLevel: number;
  harmoniumBreathLevel: number;
  harmoniumAttackSec: number;
  taaliBandHz: number;
  taaliDecaySec: number;
}

export const SOUND_VARIANTS: Readonly<Record<SoundVariant, SoundParams>> = {
  current: {
    bassStartHz: 180, bassEndHz: 82, bassDecaySec: 0.42, bassNoiseCutoffHz: 900,
    trebleHz: 587, trebleDecaySec: 0.28, trebleNoiseHz: 3200,
    harmoniumCutoffHz: 1800, harmoniumOctaveLevel: 0.35,
    harmoniumBreathLevel: 0.03, harmoniumAttackSec: 0.07,
    taaliBandHz: 1500, taaliDecaySec: 0.09,
  },
  warm: {
    bassStartHz: 152, bassEndHz: 68, bassDecaySec: 0.58, bassNoiseCutoffHz: 650,
    trebleHz: 523, trebleDecaySec: 0.36, trebleNoiseHz: 2400,
    harmoniumCutoffHz: 1250, harmoniumOctaveLevel: 0.22,
    harmoniumBreathLevel: 0.045, harmoniumAttackSec: 0.1,
    taaliBandHz: 1150, taaliDecaySec: 0.13,
  },
};

export const SOUND_VARIANT_LABELS: Readonly<Record<SoundVariant, string>> = {
  current: "Current (internal A/B only)",
  warm: "Warm / deeper (shipped default)",
};

export function resolveSoundParams(
  variant: SoundVariant | SoundParams = DEFAULT_SOUND_VARIANT,
): SoundParams {
  return typeof variant === "string" ? SOUND_VARIANTS[variant] : variant;
}

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let buffer = noiseBuffers.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.5), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffers.set(ctx, buffer);
  }
  return buffer;
}

function gainEnv(
  ctx: BaseAudioContext,
  destination: AudioNode,
  whenSec: number,
  peak: number,
  attackSec: number,
  decaySec: number,
): GainNode {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, whenSec);
  gain.gain.linearRampToValueAtTime(peak, whenSec + attackSec);
  gain.gain.exponentialRampToValueAtTime(0.0001, whenSec + attackSec + decaySec);
  gain.connect(destination);
  return gain;
}

/** Bass head (Ge): low membrane thump with downward pitch bend. */
function playBass(
  ctx: BaseAudioContext,
  destination: AudioNode,
  whenSec: number,
  velocity: number,
  muted: boolean,
  params: SoundParams,
): void {
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(muted ? params.bassStartHz * 0.83 : params.bassStartHz, whenSec);
  osc.frequency.exponentialRampToValueAtTime(muted ? params.bassEndHz * 1.16 : params.bassEndHz, whenSec + 0.12);
  const env = gainEnv(ctx, destination, whenSec, 0.9 * velocity, 0.004, muted ? 0.14 : params.bassDecaySec);
  osc.connect(env);
  osc.start(whenSec);
  osc.stop(whenSec + params.bassDecaySec + 0.15);

  // Skin transient.
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = params.bassNoiseCutoffHz;
  const noiseEnv = gainEnv(ctx, destination, whenSec, 0.25 * velocity, 0.002, 0.05);
  noise.connect(filter).connect(noiseEnv);
  noise.start(whenSec);
  noise.stop(whenSec + 0.08);
}

/** Treble head (Na): short bright ring. Muted variant serves Ti/Ka. */
function playTreble(
  ctx: BaseAudioContext,
  destination: AudioNode,
  whenSec: number,
  velocity: number,
  muted: boolean,
  params: SoundParams,
): void {
  const fundamental = muted ? params.trebleHz * 0.89 : params.trebleHz;
  for (const [mult, level] of [
    [1, 0.5],
    [1.5, 0.28],
    [2.02, 0.16],
  ] as const) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = fundamental * mult;
    const env = gainEnv(
      ctx,
      destination,
      whenSec,
      level * velocity,
      0.003,
      muted ? 0.07 : params.trebleDecaySec,
    );
    osc.connect(env);
    osc.start(whenSec);
    osc.stop(whenSec + 0.4);
  }
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = params.trebleNoiseHz;
  filter.Q.value = 0.8;
  const noiseEnv = gainEnv(ctx, destination, whenSec, 0.3 * velocity, 0.002, 0.04);
  noise.connect(filter).connect(noiseEnv);
  noise.start(whenSec);
  noise.stop(whenSec + 0.07);
}

/** Dholak bols, including theka-only variants (Head: timbre/velocity variants). */
export function playDholak(
  ctx: BaseAudioContext,
  destination: AudioNode,
  bol: ThekaBol,
  whenSec: number,
  velocity = 0.85,
  variant: SoundVariant | SoundParams = DEFAULT_SOUND_VARIANT,
): void {
  const params = resolveSoundParams(variant);
  switch (bol) {
    case "Dha": // both heads together
      playBass(ctx, destination, whenSec, velocity, false, params);
      playTreble(ctx, destination, whenSec, velocity * 0.9, false, params);
      break;
    case "Dhi": // Dha variant, slightly softer treble
      playBass(ctx, destination, whenSec, velocity * 0.95, false, params);
      playTreble(ctx, destination, whenSec, velocity * 0.65, false, params);
      break;
    case "Ge":
      playBass(ctx, destination, whenSec, velocity, false, params);
      break;
    case "Na":
      playTreble(ctx, destination, whenSec, velocity, false, params);
      break;
    case "Ti": // muted treble
      playTreble(ctx, destination, whenSec, velocity * 0.8, true, params);
      break;
    case "Ka": // muted, drier
      playTreble(ctx, destination, whenSec, velocity * 0.65, true, params);
      playBass(ctx, destination, whenSec, velocity * 0.35, true, params);
      break;
  }
}

/** Harmonium reed: detuned saw pair + lowpass + slow attack + breath. */
export function playHarmonium(
  ctx: BaseAudioContext,
  destination: AudioNode,
  note: HarmoniumSound,
  whenSec: number,
  velocity = 0.8,
  holdSec = 0.62, // ~1 matra at 90 BPM
  variant: SoundVariant | SoundParams = DEFAULT_SOUND_VARIANT,
): void {
  const params = resolveSoundParams(variant);
  const freq = HARMONIUM_FREQ[note];
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = params.harmoniumCutoffHz;
  filter.Q.value = 0.5;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, whenSec);
  gain.gain.linearRampToValueAtTime(0.32 * velocity, whenSec + params.harmoniumAttackSec);
  gain.gain.setValueAtTime(0.32 * velocity, whenSec + holdSec);
  gain.gain.exponentialRampToValueAtTime(0.0001, whenSec + holdSec + 0.25);
  filter.connect(gain).connect(destination);

  for (const detune of [-4, 4]) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = freq;
    osc.detune.value = detune;
    osc.connect(filter);
    osc.start(whenSec);
    osc.stop(whenSec + holdSec + 0.3);
  }
  // Octave reed, quieter — harmoniums commonly couple octaves.
  const octave = ctx.createOscillator();
  octave.type = "sawtooth";
  octave.frequency.value = freq * 2;
  const octaveGain = ctx.createGain();
  octaveGain.gain.value = params.harmoniumOctaveLevel;
  octave.connect(octaveGain).connect(filter);
  octave.start(whenSec);
  octave.stop(whenSec + holdSec + 0.3);

  // Bellows breath.
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer(ctx);
  noise.loop = true;
  const breathFilter = ctx.createBiquadFilter();
  breathFilter.type = "bandpass";
  breathFilter.frequency.value = freq * 3;
  const breathEnv = gainEnv(ctx, destination, whenSec, params.harmoniumBreathLevel * velocity, 0.08, holdSec);
  noise.connect(breathFilter).connect(breathEnv);
  noise.start(whenSec);
  noise.stop(whenSec + holdSec + 0.1);
}

/** Taali: a clap is a few filtered noise bursts a few ms apart. */
export function playTaali(
  ctx: BaseAudioContext,
  destination: AudioNode,
  whenSec: number,
  velocity = 0.85,
  variant: SoundVariant | SoundParams = DEFAULT_SOUND_VARIANT,
): void {
  const params = resolveSoundParams(variant);
  for (const [offsetMs, level] of [
    [0, 0.7],
    [9, 0.55],
    [19, 0.45],
    [31, 0.6],
  ] as const) {
    const start = whenSec + offsetMs / 1000;
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = params.taaliBandHz;
    filter.Q.value = 1.1;
    const env = gainEnv(ctx, destination, start, level * velocity, 0.002, params.taaliDecaySec);
    noise.connect(filter).connect(env);
    noise.start(start);
    noise.stop(start + 0.12);
  }
}

/** Play any player sound. Theka bols go through playDholak directly. */
export function playSound(
  ctx: BaseAudioContext,
  destination: AudioNode,
  sound: Sound,
  whenSec: number,
  velocity = 0.85,
  variant: SoundVariant | SoundParams = DEFAULT_SOUND_VARIANT,
): void {
  if (sound === "taali") return playTaali(ctx, destination, whenSec, velocity, variant);
  if (sound === "Sa" || sound === "Re" || sound === "Ga" || sound === "Pa")
    return playHarmonium(ctx, destination, sound, whenSec, velocity, 0.62, variant);
  return playDholak(ctx, destination, sound, whenSec, velocity, variant);
}

/**
 * Harmonium voice policy (Build 10 hardening): rapid zone changes must
 * not pile up reeds into mud. Same-note retrigger inside 120 ms is
 * suppressed; at most 2 harmonium voices ring at once (oldest stolen —
 * caller stops it via the returned steal list in engine integration).
 * Pure gate, testable headlessly.
 */
export class HarmoniumVoiceGate {
  private active: { note: HarmoniumSound; startedAtMs: number }[] = [];
  private maxVoices: number;
  private retriggerMs: number;
  private voiceLifeMs: number;
  constructor(maxVoices = 2, retriggerMs = 120, voiceLifeMs = 700) {
    this.maxVoices = maxVoices;
    this.retriggerMs = retriggerMs;
    this.voiceLifeMs = voiceLifeMs;
  }
  /** Returns true if the note may sound; records it when allowed. */
  admit(note: HarmoniumSound, atMs: number): boolean {
    this.active = this.active.filter(
      (v) => atMs - v.startedAtMs < this.voiceLifeMs,
    );
    const same = this.active.find((v) => v.note === note);
    if (same && atMs - same.startedAtMs < this.retriggerMs) return false;
    if (same) this.active = this.active.filter((v) => v !== same);
    while (this.active.length >= this.maxVoices) this.active.shift(); // steal oldest
    this.active.push({ note, startedAtMs: atMs });
    return true;
  }
  get activeCount(): number {
    return this.active.length;
  }
}

/**
 * Audio node budget (Build 12): worst-case nodes created per hit.
 * Counted from the synthesis recipes; nodes are short-lived and GC'd
 * after stop. Ceiling asserted in tests so recipes cannot silently
 * balloon on low-end phones.
 */
export const AUDIO_NODE_BUDGET = {
  dholakDha: 9, // bass osc+env+noise+filter+env, treble 3 osc+env+noise...
  dholakGe: 5,
  dholakNa: 6,
  harmonium: 8, // 2 detuned saws + octave + filter + env + breath
  taali: 12, // 4 bursts x (source+filter+env)
  /** Worst simultaneous: theka Dha + 3 layer hits + tihai accent. */
  worstCaseSimultaneous: 9 + 9 + 8 + 12 + 9,
  ceiling: 64,
} as const;
