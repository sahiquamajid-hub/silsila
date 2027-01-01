// Silsila — quantizer + timing score (Worker 2, src/audio)
// Fixed rules: keherwa 8 matras, 90 BPM, sam = matra 1, khali = matra 5.
// Layer = 2 cycles after a 4-matra count-in (Head confirmed count-in = 4 matras).
// Quantize to nearest half matra, keep raw timing.
// Head's rulings: t_ms = quantized; closing-sam hit kept at grid 32
// (t_ms = layer duration), never wrapped to 0 in storage.

import type { GestureEvent, LayerEvent } from "../input/types.ts";

export const BPM = 90;
export const MATRA_MS = 60000 / BPM; // 666.666...
export const HALF_MATRA_MS = MATRA_MS / 2; // 333.333...
export const MATRAS_PER_CYCLE = 8;
export const CYCLE_MS = MATRA_MS * MATRAS_PER_CYCLE; // 5333.333...
export const LAYER_CYCLES = 2;
export const LAYER_MS = CYCLE_MS * LAYER_CYCLES; // 10666.666...
export const COUNT_IN_MATRAS = 4;
export const COUNT_IN_MS = COUNT_IN_MATRAS * MATRA_MS;
export const GRID_POINTS_PER_LAYER = LAYER_CYCLES * MATRAS_PER_CYCLE * 2; // 32

export interface Quantized {
  t_ms: number;
  raw_offset_ms: number;
  grid_index: number; // 0..32; 32 = closing sam
}

/**
 * Quantize a latency-corrected hit time relative to layer sam.
 * Returns null outside [0, LAYER_MS): count-in hits and hits after the
 * layer ends are practice, not recorded. Ties round up (Math.round).
 */
export function quantize(rawMs: number): Quantized | null {
  if (!Number.isFinite(rawMs) || rawMs < 0 || rawMs >= LAYER_MS) return null;
  const grid_index = Math.round(rawMs / HALF_MATRA_MS);
  const t_ms = grid_index * HALF_MATRA_MS;
  return { t_ms, raw_offset_ms: rawMs - t_ms, grid_index };
}

/**
 * Playback position inside the looping 2-cycle layer. Grid 32 lands on the
 * boundary sam (position 0 of the next loop) — playback only; storage keeps
 * t_ms = LAYER_MS so raw reconstruction stays exact.
 */
export function loopPositionMs(t_ms: number): number {
  // Single-mod form: the double-mod ((t % L) + L) % L perturbed
  // in-range stored times by float error (10666 -> 10665.999…998).
  // In-range times and the grid-32 boundary stay exact.
  const pos = t_ms % LAYER_MS;
  return pos < 0 ? pos + LAYER_MS : pos;
}

/** Storage validation Head will mirror server-side: 0 <= t_ms <= LAYER_MS. */
export function isValidStoredTime(t_ms: number): boolean {
  return Number.isFinite(t_ms) && t_ms >= 0 && t_ms <= LAYER_MS;
}

/** Timing score 0..1 from a raw offset. |offset| maxes at a quarter matra. */
export function timingScore(raw_offset_ms: number): number {
  const a = Math.abs(raw_offset_ms);
  return Math.max(0, 1 - (a / HALF_MATRA_MS) * 2);
}

export type TimingBand = "sam-perfect" | "in-the-taal" | "close";

export function timingBand(raw_offset_ms: number): TimingBand {
  const a = Math.abs(raw_offset_ms);
  if (a <= 50) return "sam-perfect";
  if (a <= 100) return "in-the-taal";
  return "close";
}

/**
 * Turn a captured gesture into a stored layer event.
 * layerSamAtMs: performance.now()-timebase moment of layer sam.
 * latencyMs: slider correction; corrected = captured - latencyMs.
 * Returns null if the hit falls in count-in / after the layer.
 */
export function toLayerEvent(
  event: GestureEvent,
  layerSamAtMs: number,
  latencyMs = 0,
): LayerEvent | null {
  const rawMs = event.capturedAtMs - latencyMs - layerSamAtMs;
  const q = quantize(rawMs);
  if (!q) return null;
  return {
    t_ms: q.t_ms,
    role: event.role,
    sound: event.sound,
    raw_offset_ms: q.raw_offset_ms,
  };
}

/** Mean timing score + mean |offset| for a recorded layer (coach summary). */
export function layerTimingSummary(events: readonly LayerEvent[]): {
  count: number;
  meanScore: number | null;
  meanAbsOffsetMs: number | null;
} {
  if (events.length === 0) return { count: 0, meanScore: null, meanAbsOffsetMs: null };
  const meanAbs =
    events.reduce((s, e) => s + Math.abs(e.raw_offset_ms), 0) / events.length;
  const meanScore =
    events.reduce((s, e) => s + timingScore(e.raw_offset_ms), 0) / events.length;
  return { count: events.length, meanScore, meanAbsOffsetMs: meanAbs };
}
