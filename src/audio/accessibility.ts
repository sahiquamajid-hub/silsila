// Silsila — accessibility + listening-safety data (Worker 2, src/audio)
// Data hooks only: Worker 1 renders visual/haptic/screen-reader cues.
// Text respectful, mehfil not arcade. Flags respected in the data itself.

import { hapticPattern, type HapticSettings } from "./haptics.ts";
import { CYCLE_MS, MATRA_MS } from "./quantizer.ts";
import { peakOf, rmsOf } from "./renderMehfil.ts";
import type { DemoSection, StereoPcm } from "./renderStereo.ts";

export interface AccessibilitySettings extends HapticSettings {
  /** Screen-reader announcements for key moments only (no chatter). */
  announcements: boolean;
}

export type BeatCueKind =
  | "count-in"
  | "sam"
  | "khali"
  | "tihai-landing"
  | "layer-complete";

export interface BeatCueData {
  kind: BeatCueKind;
  atMs: number;
  /** Visual emphasis 0..1; motion is "none" under reduced-motion. */
  visual: { emphasis: number; motion: "gentle-pulse" | "none" };
  /** Vibration pattern ms, [] when haptics off or reduced-motion. */
  haptic: number[];
  text: { en: string; romanUrdu: string };
  /** True only for key moments, so announcements never chatter. */
  announce: boolean;
}

const CUE_TEXT: Record<BeatCueKind, { en: string; romanUrdu: string }> = {
  "count-in": {
    en: "Get ready — the taal is about to begin",
    romanUrdu: "Tayyar ho jayen — taal shuru honay wali hai",
  },
  sam: { en: "Sam — the cycle begins again", romanUrdu: "Sam — chakkar phir se shuru" },
  khali: { en: "Khali — the open half of the cycle", romanUrdu: "Khali — chakkar ka khula hissa" },
  "tihai-landing": {
    en: "The tihai lands on sam",
    romanUrdu: "Tihai sam par aa gayi",
  },
  "layer-complete": {
    en: "Your layer is complete — the chain can continue",
    romanUrdu: "Aap ki teh mukammal hai — silsila aagay barh sakta hai",
  },
};

function cue(
  kind: BeatCueKind,
  atMs: number,
  settings: AccessibilitySettings,
  announce: boolean,
): BeatCueData {
  const emphasis =
    kind === "tihai-landing" ? 1 : kind === "sam" ? 0.8 : kind === "khali" ? 0.5 : 0.65;
  return {
    kind,
    atMs,
    visual: {
      emphasis,
      motion: settings.reducedMotion ? "none" : "gentle-pulse",
    },
    haptic: hapticPattern(
      kind === "count-in" ? "khali" : kind,
      settings,
    ),
    text: CUE_TEXT[kind],
    announce: announce && settings.announcements,
  };
}

/**
 * Beat cue schedule for a take: 4-matra count-in, sam + khali per cycle,
 * optional tihai landing and layer-complete cues. Worker 1 renders.
 */
export function beatCueSchedule(
  samMs: number,
  cycles: number,
  settings: AccessibilitySettings,
  options: { tihaiLandingMs?: number; layerCompleteMs?: number } = {},
): BeatCueData[] {
  const out: BeatCueData[] = [];
  for (let i = 4; i >= 1; i--) {
    out.push(cue("count-in", samMs - i * MATRA_MS, settings, i === 4));
  }
  for (let cycle = 0; cycle < cycles; cycle++) {
    out.push(
      cue("sam", samMs + cycle * CYCLE_MS, settings, cycle === 0),
    );
    out.push(
      cue("khali", samMs + cycle * CYCLE_MS + 4 * MATRA_MS, settings, false),
    );
  }
  if (options.tihaiLandingMs !== undefined)
    out.push(cue("tihai-landing", options.tihaiLandingMs, settings, true));
  if (options.layerCompleteMs !== undefined)
    out.push(cue("layer-complete", options.layerCompleteMs, settings, true));
  return out.sort((a, b) => a.atMs - b.atMs);
}

// --- Mono / one-ear listening ----------------------------------------------

/**
 * Mono downmix: (L+R)/2, then level-matched to the stereo peak ceiling.
 * Route pan is colour, never the only carrier of a layer — every layer
 * remains present in mono (asserted by channel analysis in tests).
 */
export function monoDownmix(pcm: StereoPcm): Float32Array {
  const mono = new Float32Array(pcm.left.length);
  for (let i = 0; i < mono.length; i++)
    mono[i] = (pcm.left[i] + pcm.right[i]) / 2;
  const peak = peakOf(mono);
  if (peak > 0) {
    const gain = Math.min(1, 0.92 / peak);
    // Only attenuate; never boost mono past the ceiling.
    if (gain < 1) for (let i = 0; i < mono.length; i++) mono[i] *= gain;
  }
  return mono;
}

// --- Listening safety --------------------------------------------------------

export const LISTENING_SAFETY = {
  /** Absolute peak ceiling for every render and the live path. */
  peakCeiling: 0.92,
  /** Max section-to-section RMS step in the demo render, dB (measured). */
  maxSectionStepDb: 7,
  /** Elder voice: RMS target + peak ceiling (see elderVoice.ts);
      gain = min(targetRms/rms, peakCeiling/peak), so the normalized
      peak can never pass the ceiling. */
  elderTargetRms: 0.12,
  elderPeakCeiling: 0.89,
} as const;

export interface SectionLoudness {
  label: string;
  rmsDbfs: number;
  /** dB change from the previous section; null for the first. */
  stepDb: number | null;
}

/** Section RMS loudness + steps, for the no-sudden-jump audit. */
export function sectionLoudness(
  pcm: StereoPcm,
  sections: readonly DemoSection[],
  sampleRate = 44100,
): SectionLoudness[] {
  let previous: number | null = null;
  return sections.map((section) => {
    const from = Math.floor((section.startMs / 1000) * sampleRate);
    const to = Math.floor((section.endMs / 1000) * sampleRate);
    const rms = Math.sqrt(
      (rmsOf(pcm.left.slice(from, to)) ** 2 +
        rmsOf(pcm.right.slice(from, to)) ** 2) /
        2,
    );
    const rmsDbfs = 20 * Math.log10(Math.max(rms, 1e-9));
    const stepDb = previous === null ? null : rmsDbfs - previous;
    previous = rmsDbfs;
    return { label: section.label, rmsDbfs, stepDb };
  });
}
