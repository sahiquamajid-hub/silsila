// Silsila — Taal Coach data hooks (Worker 2, src/audio)
// Data layer only: expected hits, beat cues, ghost-gesture descriptors,
// tihai guide state, neutral feedback data. Rendering and final
// encouragement wording are not Worker 2's folder / not baked in here.
//
// Timebase: all times are ms in whatever timeline the caller anchors sam
// in (performance.now() for input/recording, or audio-clock ms for
// playback). Cue time is always one matra before the hit, so the UI can
// animate the ghost hand ahead of the moment.

import {
  HALF_MATRA_MS,
  MATRAS_PER_CYCLE,
  MATRA_MS,
  timingBand,
  timingScore,
} from "./quantizer.ts";
import type { TimingBand } from "./quantizer.ts";
import { TihaiGuide, TIHAI_SEQUENCE } from "./tihai.ts";
import type { TihaiHitResult, TihaiResult } from "./tihai.ts";
import { roleForSound } from "../input/types.ts";
import type {
  HarmoniumSound,
  LayerEvent,
  Role,
  Sound,
} from "../input/types.ts";

// --- Ghost gesture descriptor ------------------------------------------------

export type GhostGestureKind = "strike" | "pinch" | "height-zone" | "hands-meet";

export interface GhostGesture {
  kind: GhostGestureKind;
  hand: "right" | "left" | "both";
  /** Harmonium only: the height zone to show. */
  zone?: HarmoniumSound;
}

export function ghostForSound(sound: Sound): GhostGesture {
  switch (sound) {
    case "Dha":
      return { kind: "strike", hand: "right" };
    case "Ge":
      return { kind: "strike", hand: "left" };
    case "Na":
      return { kind: "pinch", hand: "right" };
    case "taali":
      return { kind: "hands-meet", hand: "both" };
    default:
      return { kind: "height-zone", hand: "right", zone: sound };
  }
}

// --- Practice patterns ---------------------------------------------------------
// One keherwa cycle each, matras 1..8, null = rest. Simple and singable;
// the Coach's job is a first success within 60 seconds, not virtuosity.

export const PRACTICE_PATTERNS: Readonly<Record<Role, readonly (Sound | null)[]>> = {
  // Follows the theka bols a player can play (Dha Ge Na ... Na ... Dha Na);
  // Ti/Ka/Dhi are theka-only, so those matras rest or take Dha.
  dholak: ["Dha", "Ge", "Na", null, "Na", null, "Dha", "Na"],
  // Sa Re Ga Pa up, Ga Re Sa home. Khali (matra 5) carries Ga, not a rest,
  // so the player feels the cycle turn.
  harmonium: ["Sa", "Re", "Ga", "Pa", "Ga", "Re", "Sa", null],
  // Sam and khali only.
  taali: ["taali", null, null, null, "taali", null, null, null],
};

export interface ExpectedHit {
  role: Role;
  sound: Sound;
  /** Absolute time in the caller's sam-anchored timeline, ms. */
  atMs: number;
  /** When the UI should start cueing (one matra ahead). */
  cueAtMs: number;
  cycleIndex: number;
  matraIndex: number; // 0..7, sam=0, khali=4
  isSam: boolean;
  isKhali: boolean;
  ghost: GhostGesture;
}

export interface BeatCue {
  atMs: number;
  cueAtMs: number;
  cycleIndex: number;
  matraIndex: number;
  isSam: boolean;
  isKhali: boolean;
}

function matraAtMs(samMs: number, cycleIndex: number, matraIndex: number): number {
  return samMs + (cycleIndex * MATRAS_PER_CYCLE + matraIndex) * MATRA_MS;
}

/**
 * Expected-hit stream for a role, looping the practice pattern every cycle
 * from the sam anchor. Stateless: query any window, any time.
 */
export class CoachStream {
  readonly role: Role;
  private samMs: number;
  private pattern: readonly (Sound | null)[];

  constructor(role: Role, samMs: number, pattern?: readonly (Sound | null)[]) {
    this.role = role;
    this.samMs = samMs;
    this.pattern = pattern ?? PRACTICE_PATTERNS[role];
  }

  private hitAt(cycleIndex: number, matraIndex: number): ExpectedHit | null {
    const sound = this.pattern[matraIndex];
    if (!sound) return null;
    const atMs = matraAtMs(this.samMs, cycleIndex, matraIndex);
    return {
      role: this.role,
      sound,
      atMs,
      cueAtMs: atMs - MATRA_MS,
      cycleIndex,
      matraIndex,
      isSam: matraIndex === 0,
      isKhali: matraIndex === 4,
      ghost: ghostForSound(sound),
    };
  }

  hitsInWindow(fromMs: number, toMs: number): ExpectedHit[] {
    const out: ExpectedHit[] = [];
    const firstCycle = Math.floor((fromMs - this.samMs) / (MATRAS_PER_CYCLE * MATRA_MS));
    const lastCycle = Math.floor((toMs - this.samMs) / (MATRAS_PER_CYCLE * MATRA_MS));
    for (let cycle = firstCycle; cycle <= lastCycle; cycle++) {
      for (let matra = 0; matra < MATRAS_PER_CYCLE; matra++) {
        const hit = this.hitAt(cycle, matra);
        if (hit && hit.atMs >= fromMs && hit.atMs < toMs) out.push(hit);
      }
    }
    return out;
  }

  /** Next expected hit at or after `afterMs` (the one to cue now). */
  nextHit(afterMs: number): ExpectedHit {
    // Search at most two cycles ahead; every pattern has hits each cycle.
    const hits = this.hitsInWindow(afterMs, afterMs + 2 * MATRAS_PER_CYCLE * MATRA_MS);
    return hits[0];
  }

  beatCuesInWindow(fromMs: number, toMs: number): BeatCue[] {
    const out: BeatCue[] = [];
    const firstMatra = Math.ceil((fromMs - this.samMs) / MATRA_MS - 1e-9);
    for (let m = firstMatra; ; m++) {
      const atMs = this.samMs + m * MATRA_MS;
      if (atMs >= toMs) break;
      const matraIndex =
        ((m % MATRAS_PER_CYCLE) + MATRAS_PER_CYCLE) % MATRAS_PER_CYCLE;
      out.push({
        atMs,
        cueAtMs: atMs - MATRA_MS,
        cycleIndex: Math.floor(m / MATRAS_PER_CYCLE),
        matraIndex,
        isSam: matraIndex === 0,
        isKhali: matraIndex === 4,
      });
    }
    return out;
  }

  snapshot(nowMs: number): {
    phase: "count-in" | "playing";
    nextHit: ExpectedHit;
    /** Beat cue for the matra the player is currently in. */
    currentBeat: BeatCue;
  } {
    const elapsedMatras = (nowMs - this.samMs) / MATRA_MS;
    const whole = Math.floor(elapsedMatras);
    const matraIndex =
      ((whole % MATRAS_PER_CYCLE) + MATRAS_PER_CYCLE) % MATRAS_PER_CYCLE;
    return {
      phase: nowMs < this.samMs ? "count-in" : "playing",
      nextHit: this.nextHit(nowMs),
      currentBeat: {
        atMs: this.samMs + whole * MATRA_MS,
        cueAtMs: this.samMs + (whole - 1) * MATRA_MS,
        cycleIndex: Math.floor(whole / MATRAS_PER_CYCLE),
        matraIndex,
        isSam: matraIndex === 0,
        isKhali: matraIndex === 4,
      },
    };
  }
}

// --- Tihai guide in the same stream shape -------------------------------------

export type TihaiCoachPhase = "armed" | "expecting" | "done";

/**
 * Tihai build-up plan (Head's mehfil bar): intensity rises across the
 * three phrases, backing ducks under the final phrase, and the matra
 * before the landing is space — backing silent — so the sam feels earned.
 * UI/engine consume this as data; no copy baked in.
 */
export const TIHAI_BUILDUP: readonly {
  intensity: number; // 0..1 cue/velocity escalation
  backingGain: number; // theka gain under this hit
}[] = [
  { intensity: 0.55, backingGain: 0.8 },
  { intensity: 0.6, backingGain: 0.8 },
  { intensity: 0.65, backingGain: 0.75 },
  { intensity: 0.72, backingGain: 0.65 },
  { intensity: 0.78, backingGain: 0.6 },
  { intensity: 0.84, backingGain: 0.5 },
  { intensity: 0.9, backingGain: 0.35 },
  { intensity: 0.96, backingGain: 0.15 },
  { intensity: 1.0, backingGain: 0 }, // landing sam: space, then hit
];

export interface TihaiCoachSnapshot {
  phase: TihaiCoachPhase;
  /** Index of the hit being cued (0..8), null when done. */
  expectingIndex: number | null;
  nextHit: ExpectedHit | null;
  /** Per-hit landed/missed/wrong state so far. */
  results: TihaiHitResult[];
  result: TihaiResult;
  /** Build-up intensity for the cued hit, 0..1 (1 at landing). */
  intensity: number;
  /** Suggested theka gain under the cued hit; 0 at landing (space). */
  backingGain: number;
}

export class TihaiCoach {
  private guide: TihaiGuide;
  private samMs: number;

  constructor(samMs: number) {
    this.samMs = samMs;
    this.guide = new TihaiGuide(samMs);
  }

  feed(sound: string, atMs: number): "advanced" | "wrong-sound" | "ignored" {
    return this.guide.feed({ sound, t_ms: atMs });
  }

  snapshot(nowMs: number): TihaiCoachSnapshot {
    this.guide.expireUpTo(nowMs);
    const result = this.guide.result();
    if (this.guide.done) {
      return {
        phase: "done",
        expectingIndex: null,
        nextHit: null,
        results: result.results,
        result,
        intensity: 1,
        backingGain: 0,
      };
    }
    const index = TIHAI_SEQUENCE.findIndex(
      (_, i) => i >= 0 && this.guide.nextSound === TIHAI_SEQUENCE[i] &&
        this.guide.nextExpectedAtMs === this.samMs + i * MATRA_MS,
    );
    const sound = this.guide.nextSound!;
    const atMs = this.guide.nextExpectedAtMs!;
    const matraIndex = index % MATRAS_PER_CYCLE;
    return {
      phase: nowMs < this.samMs ? "armed" : "expecting",
      expectingIndex: index,
      nextHit: {
        role: "dholak",
        sound,
        atMs,
        cueAtMs: atMs - MATRA_MS,
        cycleIndex: Math.floor(index / MATRAS_PER_CYCLE),
        matraIndex,
        isSam: index === 0 || index === 8,
        isKhali: matraIndex === 4,
        ghost: ghostForSound(sound),
      },
      results: result.results,
      result,
      intensity: TIHAI_BUILDUP[index].intensity,
      backingGain: TIHAI_BUILDUP[index].backingGain,
    };
  }
}

// --- Neutral feedback data ------------------------------------------------------
// No copy, no judgement: band + signed offset + direction. Wording is the
// user's call later.

export interface HitFeedback {
  role: Role;
  sound: Sound;
  t_ms: number;
  /** Signed: negative = early, positive = late, relative to the grid. */
  signedOffsetMs: number;
  direction: "early" | "late" | "on-grid";
  band: TimingBand;
  score: number; // 0..1
}

export function feedbackForEvent(event: LayerEvent): HitFeedback {
  const signedOffsetMs = event.raw_offset_ms;
  return {
    role: event.role,
    sound: event.sound,
    t_ms: event.t_ms,
    signedOffsetMs,
    direction:
      Math.abs(signedOffsetMs) <= 15
        ? "on-grid"
        : signedOffsetMs < 0
          ? "early"
          : "late",
    band: timingBand(signedOffsetMs),
    score: timingScore(signedOffsetMs),
  };
}

export interface LayerFeedback {
  hits: HitFeedback[];
  count: number;
  bandCounts: Record<TimingBand, number>;
  /** Mean signed offset: systematic early/late bias (latency-slider hint). */
  meanSignedOffsetMs: number | null;
  meanAbsOffsetMs: number | null;
  meanScore: number | null;
}

export function layerFeedback(events: readonly LayerEvent[]): LayerFeedback {
  const hits = events.map(feedbackForEvent);
  const bandCounts: Record<TimingBand, number> = {
    "sam-perfect": 0,
    "in-the-taal": 0,
    close: 0,
  };
  for (const hit of hits) bandCounts[hit.band]++;
  const mean = (values: number[]) =>
    values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;
  return {
    hits,
    count: hits.length,
    bandCounts,
    meanSignedOffsetMs: mean(hits.map((h) => h.signedOffsetMs)),
    meanAbsOffsetMs: mean(hits.map((h) => Math.abs(h.signedOffsetMs))),
    meanScore: mean(hits.map((h) => h.score)),
  };
}

/** Sanity: a sound's role matches the pattern role it was authored under. */
export function patternRolesValid(): boolean {
  return (Object.keys(PRACTICE_PATTERNS) as Role[]).every((role) =>
    PRACTICE_PATTERNS[role].every(
      (sound) => sound === null || roleForSound(sound) === role,
    ),
  );
}

export { HALF_MATRA_MS };
