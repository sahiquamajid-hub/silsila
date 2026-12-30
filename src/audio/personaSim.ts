// Silsila — persona simulation + coach adaptation (Worker 2, src/audio)
// Synthetic players through the Coach before the real 5-person gate.
// Labelled synthetic; seeds documented. Tempo stays locked at 90 BPM —
// pattern density adapts between takes, never the taal, never silently
// mid-take.

import { PRACTICE_PATTERNS } from "./coach.ts";
import { COUNT_IN_MS, CYCLE_MS, LAYER_MS, MATRA_MS } from "./quantizer.ts";
import { LayerRecorder } from "./recorder.ts";
import type { Role, Sound } from "../input/types.ts";

export interface Persona {
  id: string;
  label: string;
  /** Gaussian timing spread (1 sigma), ms. */
  timingSpreadMs: number;
  /** Systematic early(-)/late(+) bias, ms. */
  biasMs: number;
  /** Probability of missing an expected hit. */
  missRate: number;
  /** Probability of an extra hit per matra. */
  extraRate: number;
  /** Extra thinking pause before each take, ms. */
  pauseMs: number;
  /** Learning: spread/miss shrink by this factor each take. */
  learningRate: number;
}

export const PERSONAS: readonly Persona[] = [
  { id: "elder", label: "Elder (slow, wide spread)", timingSpreadMs: 90, biasMs: 40, missRate: 0.18, extraRate: 0.02, pauseMs: 4000, learningRate: 0.85 },
  { id: "child", label: "Child (fast, extra hits)", timingSpreadMs: 70, biasMs: -50, missRate: 0.08, extraRate: 0.22, pauseMs: 1000, learningRate: 0.9 },
  { id: "left-handed", label: "Left-handed mirror", timingSpreadMs: 55, biasMs: 10, missRate: 0.1, extraRate: 0.05, pauseMs: 2000, learningRate: 0.85 },
  { id: "nervous", label: "Nervous first-timer (pause then rush)", timingSpreadMs: 110, biasMs: -30, missRate: 0.25, extraRate: 0.08, pauseMs: 8000, learningRate: 0.75 },
  { id: "musician", label: "Steady musician", timingSpreadMs: 25, biasMs: 0, missRate: 0.02, extraRate: 0.01, pauseMs: 500, learningRate: 0.95 },
];

/** Deterministic RNG (mulberry32). Seeds documented in reports/tests. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number): number {
  // Box-Muller.
  const u = Math.max(rand(), 1e-9);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export interface PersonaAttemptResult {
  personaId: string;
  role: Role;
  completed: boolean;
  /** Simulated seconds from first practice to a completed layer. */
  timeToLayerSec: number | null;
  takes: number;
  falseHits: number;
  missedHits: number;
  expectedHits: number;
  storedEvents: number;
  /** Completed on the very first take. */
  firstTakeCompleted: boolean;
  /** Fraction of expected hits stored on the right grid with right sound
      (final take) — pattern fidelity, stricter than completion. */
  fidelity: number;
}

/** One take = 1 practice cycle + count-in + 2-cycle layer + pause. */
export const TAKE_SECONDS =
  (CYCLE_MS + COUNT_IN_MS + LAYER_MS) / 1000;
export const GATE_SECONDS = 60;
/** A layer counts complete with at least half the pattern stored. */
export const COMPLETION_FRACTION = 0.5;

/**
 * Simulate one persona attempting one role, repeating takes with
 * learning until completion or the gate window closes.
 */
export function simulatePersona(
  persona: Persona,
  role: Role,
  seed: number,
  pattern: readonly (Sound | null)[] = PRACTICE_PATTERNS[role],
): PersonaAttemptResult {
  const rand = mulberry32(seed);
  const expectedPerTake =
    pattern.filter((s) => s !== null).length * 2; // 2 cycles
  let spread = persona.timingSpreadMs;
  let missRate = persona.missRate;
  let falseHits = 0;
  let missedHits = 0;
  let elapsedSec = 0;
  let takes = 0;
  let storedEvents = 0;
  let fidelity = 0;
  let firstTakeCompleted = false;

  while (elapsedSec + TAKE_SECONDS + persona.pauseMs / 1000 <= GATE_SECONDS + TAKE_SECONDS) {
    takes++;
    elapsedSec += persona.pauseMs / 1000 + TAKE_SECONDS;
    const recorder = new LayerRecorder();
    recorder.start(0);
    let takeFalse = 0;
    let takeMissed = 0;
    for (let cycle = 0; cycle < 2; cycle++) {
      for (let matra = 0; matra < 8; matra++) {
        const sound = pattern[matra];
        const atMs = cycle * CYCLE_MS + matra * MATRA_MS;
        if (sound) {
          if (rand() < missRate) {
            takeMissed++;
          } else {
            recorder.capture({
              role,
              sound,
              source: "tap",
              capturedAtMs:
                atMs + persona.biasMs + gaussian(rand) * spread,
            });
          }
        }
        if (rand() < persona.extraRate) {
          takeFalse++;
          const extraSound = pattern.find((s) => s !== null) as Sound;
          recorder.capture({
            role,
            sound: extraSound,
            source: "tap",
            capturedAtMs: atMs + MATRA_MS / 2 + gaussian(rand) * spread,
          });
        }
      }
    }
    falseHits += takeFalse;
    missedHits += takeMissed;
    const stored = recorder.events();
    storedEvents = stored.length;
    let matched = 0;
    for (let cycle = 0; cycle < 2; cycle++)
      for (let matra = 0; matra < 8; matra++) {
        const sound = pattern[matra];
        if (!sound) continue;
        const gridMs = cycle * CYCLE_MS + matra * MATRA_MS;
        if (stored.some((e) => Math.abs(e.t_ms - gridMs) < 1 && e.sound === sound))
          matched++;
      }
    fidelity = expectedPerTake === 0 ? 1 : matched / expectedPerTake;
    const completed =
      storedEvents >= Math.ceil(expectedPerTake * COMPLETION_FRACTION);
    if (takes === 1) firstTakeCompleted = completed;
    if (completed) {
      return {
        firstTakeCompleted,
        fidelity,
        personaId: persona.id,
        role,
        completed: elapsedSec <= GATE_SECONDS,
        timeToLayerSec: Math.round(elapsedSec * 10) / 10,
        takes,
        falseHits,
        missedHits,
        expectedHits: expectedPerTake * takes,
        storedEvents,
      };
    }
    spread *= persona.learningRate;
    missRate *= persona.learningRate;
    if (takes >= 6) break;
  }
  return {
    firstTakeCompleted,
    fidelity,
    personaId: persona.id,
    role,
    completed: false,
    timeToLayerSec: null,
    takes,
    falseHits,
    missedHits,
    expectedHits: expectedPerTake * takes,
    storedEvents,
  };
}

export interface PersonaRoleStats {
  personaId: string;
  role: Role;
  trials: number;
  completionRate: number;
  meanTimeToLayerSec: number | null;
  meanFalseHits: number;
  meanMissedHits: number;
  firstTakeRate: number;
  meanFidelity: number;
}

/** Aggregate over seeded trials (seedBase + trial index). */
export function personaRoleStats(
  persona: Persona,
  role: Role,
  trials: number,
  seedBase: number,
  pattern?: readonly (Sound | null)[],
): PersonaRoleStats {
  const results = Array.from({ length: trials }, (_, i) =>
    simulatePersona(persona, role, seedBase + i, pattern),
  );
  const done = results.filter((r) => r.completed);
  return {
    personaId: persona.id,
    role,
    trials,
    completionRate: done.length / trials,
    meanTimeToLayerSec:
      done.length === 0
        ? null
        : done.reduce((s, r) => s + (r.timeToLayerSec ?? 0), 0) / done.length,
    meanFalseHits:
      results.reduce((s, r) => s + r.falseHits, 0) / trials,
    meanMissedHits:
      results.reduce((s, r) => s + r.missedHits, 0) / trials,
    firstTakeRate:
      results.filter((r) => r.firstTakeCompleted).length / trials,
    meanFidelity:
      results.reduce((s, r) => s + r.fidelity, 0) / trials,
  };
}

// --- Coach adaptation data ---------------------------------------------------

export interface AdaptationOffer {
  /** Sparser pattern to offer (sam/khali anchors only), or null. */
  sparsePattern: readonly (Sound | null)[] | null;
  /** Extra count-in practice cycles to offer. */
  extraPracticeCycles: number;
  /** Adaptation applies between takes only — never mid-take. */
  applyBetweenTakesOnly: true;
  /** Tempo is never adapted. */
  tempoLockedBpm: 90;
  reason: string;
}

export const ADAPTATION_THRESHOLDS = {
  /** Below this completion rate, offer the sparse pattern. */
  sparseBelowCompletion: 0.8,
  /** Below this pattern fidelity, offer the sparse pattern. */
  sparseBelowFidelity: 0.75,
  /** Above this missed fraction, offer extra practice cycles. */
  practiceAboveMissedFraction: 0.25,
} as const;

/** Sparse anchor pattern per role: sam + khali only. */
export function sparsePatternFor(role: Role): readonly (Sound | null)[] {
  const full = PRACTICE_PATTERNS[role];
  return full.map((sound, matra) =>
    matra === 0 || matra === 4 ? sound ?? full.find((s) => s) ?? null : null,
  );
}

export function recommendAdaptation(
  stats: PersonaRoleStats,
  expectedPerTake: number,
): AdaptationOffer {
  const missedFraction =
    expectedPerTake === 0
      ? 0
      : stats.meanMissedHits / (expectedPerTake * 2);
  const sparse =
    stats.completionRate < ADAPTATION_THRESHOLDS.sparseBelowCompletion ||
    stats.meanFidelity < ADAPTATION_THRESHOLDS.sparseBelowFidelity;
  const practice =
    missedFraction > ADAPTATION_THRESHOLDS.practiceAboveMissedFraction;
  return {
    sparsePattern: sparse ? sparsePatternFor(stats.role) : null,
    extraPracticeCycles: practice ? 2 : sparse ? 1 : 0,
    applyBetweenTakesOnly: true,
    tempoLockedBpm: 90,
    reason: sparse
      ? `completion ${(stats.completionRate * 100).toFixed(0)}% / fidelity ${(stats.meanFidelity * 100).toFixed(0)}% below threshold`
      : practice
        ? "missed-hit fraction above 25% threshold"
        : "within thresholds; no adaptation offered",
  };
}
