// Silsila — guided tihai (Worker 2, src/audio)
// Fixed: Dha Ge Na x3, ninth hit lands on sam.
// Head's rulings: one hit per matra starting on sam (8 intervals = 1 cycle,
// ninth Na on next sam). Completion = correct 9-hit sequence with the final
// hit within +/-167 ms (quarter matra) of sam. Earlier hits get per-hit
// feedback and affect the timing score, but do not fail the whole tihai.
// A missed tihai is retried; the recorded layer is never lost.

import { CYCLE_MS, HALF_MATRA_MS, MATRA_MS, timingScore } from "./quantizer.ts";
import type { DholakSound } from "../input/types.ts";

export const TIHAI_SEQUENCE: readonly DholakSound[] = [
  "Dha", "Ge", "Na", "Dha", "Ge", "Na", "Dha", "Ge", "Na",
];
export const TIHAI_SPACING_MS = MATRA_MS;
export const TIHAI_FINAL_TOLERANCE_MS = HALF_MATRA_MS / 2; // 166.67 ms
/** Per-hit feedback window. < half the spacing, so windows never overlap. */
export const TIHAI_HIT_WINDOW_MS = 200;

export interface TihaiHit {
  sound: string;
  /** Latency-corrected time, same timebase as the sam passed to checkTihai. */
  t_ms: number;
}

export type TihaiHitStatus = "hit" | "wrong-sound" | "off-time" | "missing";

export interface TihaiHitResult {
  index: number;
  expectedSound: DholakSound;
  expectedAtMs: number;
  status: TihaiHitStatus;
  offset_ms: number | null;
}

export interface TihaiResult {
  results: TihaiHitResult[];
  /** Head's completion rule (see header). */
  complete: boolean;
  sequenceCorrect: boolean;
  finalOnSam: boolean;
  /** 0..1 over hits that were played with the right sound; null if none. */
  timingScore: number | null;
  meanAbsOffsetMs: number | null;
}

export function tihaiExpected(samMs: number): { sound: DholakSound; t_ms: number }[] {
  return TIHAI_SEQUENCE.map((sound, i) => ({
    sound,
    t_ms: samMs + i * TIHAI_SPACING_MS,
  }));
}

export function checkTihai(hits: readonly TihaiHit[], samMs: number): TihaiResult {
  const expected = tihaiExpected(samMs);
  const results: TihaiHitResult[] = expected.map((exp, i) => {
    const hit = hits[i];
    const base = { index: i, expectedSound: exp.sound, expectedAtMs: exp.t_ms };
    if (!hit) return { ...base, status: "missing" as const, offset_ms: null };
    const offset_ms = hit.t_ms - exp.t_ms;
    if (hit.sound !== exp.sound)
      return { ...base, status: "wrong-sound" as const, offset_ms };
    if (Math.abs(offset_ms) > TIHAI_HIT_WINDOW_MS)
      return { ...base, status: "off-time" as const, offset_ms };
    return { ...base, status: "hit" as const, offset_ms };
  });

  const sequenceCorrect = results.every(
    (r) => r.status === "hit" || r.status === "off-time",
  );
  const final = hits[8];
  const finalOnSam =
    !!final &&
    final.sound === TIHAI_SEQUENCE[8] &&
    Math.abs(final.t_ms - (samMs + CYCLE_MS)) <= TIHAI_FINAL_TOLERANCE_MS;

  const scored = results.filter(
    (r) => r.offset_ms !== null && r.status !== "wrong-sound",
  );
  return {
    results,
    complete: sequenceCorrect && finalOnSam,
    sequenceCorrect,
    finalOnSam,
    timingScore:
      scored.length === 0
        ? null
        : scored.reduce((s, r) => s + timingScore(r.offset_ms as number), 0) /
          scored.length,
    meanAbsOffsetMs:
      scored.length === 0
        ? null
        : scored.reduce((s, r) => s + Math.abs(r.offset_ms as number), 0) /
          scored.length,
  };
}

/**
 * Live guided state machine. The Coach cues `nextSound` one matra ahead
 * (ghost hand data); this class only tracks progress and feedback.
 * Wrong sound: prompt again, do not advance, do not reset the phrase.
 * Window expiry is handled by the caller advancing time via `expireUpTo`,
 * so a missed hit never takes away the final landing.
 */
export class TihaiGuide {
  private samMs: number;
  private hits: TihaiHit[] = [];
  private cursor = 0; // next expected index

  constructor(samMs: number) {
    this.samMs = samMs;
  }

  get nextSound(): DholakSound | null {
    return this.cursor < TIHAI_SEQUENCE.length
      ? TIHAI_SEQUENCE[this.cursor]
      : null;
  }

  get nextExpectedAtMs(): number | null {
    return this.cursor < TIHAI_SEQUENCE.length
      ? this.samMs + this.cursor * TIHAI_SPACING_MS
      : null;
  }

  get done(): boolean {
    return this.cursor >= TIHAI_SEQUENCE.length;
  }

  /**
   * Feed a played hit. Returns "advanced" (right sound, cursor moved),
   * "wrong-sound" (stay), or "ignored" (phrase already done).
   * Off-time right sounds still advance — timing is scored, not gated,
   * except the final landing which checkTihai judges.
   */
  feed(hit: TihaiHit): "advanced" | "wrong-sound" | "ignored" {
    if (this.done) return "ignored";
    if (hit.sound !== TIHAI_SEQUENCE[this.cursor]) return "wrong-sound";
    this.hits[this.cursor] = hit;
    this.cursor++;
    return "advanced";
  }

  /**
   * Mark expected hits whose window has fully passed as missed and move on,
   * so the player can still attempt the landing. Call from the clock tick.
   */
  expireUpTo(nowMs: number): number {
    let expired = 0;
    while (
      this.cursor < TIHAI_SEQUENCE.length &&
      nowMs > this.samMs + this.cursor * TIHAI_SPACING_MS + TIHAI_HIT_WINDOW_MS
    ) {
      this.cursor++;
      expired++;
    }
    return expired;
  }

  result(): TihaiResult {
    // Sparse hits array: checkTihai reads missing slots as "missing".
    return checkTihai(this.hits, this.samMs);
  }
}
