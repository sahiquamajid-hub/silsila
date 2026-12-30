// Silsila — layer recorder + latency correction (Worker 2, src/audio)
// Pure logic, no DOM/WebAudio: feed GestureEvents, get stored LayerEvents.
// The latency slider shifts the RECORDED time only; live sound is never
// delayed (delaying monitoring would make playing feel broken).

import { layerTimingSummary, toLayerEvent } from "./quantizer.ts";
import type { GestureEvent, LayerEvent } from "../input/types.ts";

export const LATENCY_MIN_MS = -150;
export const LATENCY_MAX_MS = 150;

export function clampLatencyMs(ms: number): number {
  if (!Number.isFinite(ms)) return 0;
  return Math.min(LATENCY_MAX_MS, Math.max(LATENCY_MIN_MS, ms));
}

/**
 * Guided latency calibration: player taps along with known theka hits.
 * offsetsMs = tappedAt - expectedAt for each tap. Median (not mean) so one
 * stray tap can't skew the slider. Returns null with too few taps.
 */
export function estimateLatencyMs(offsetsMs: readonly number[]): number | null {
  if (offsetsMs.length < 4) return null;
  const sorted = [...offsetsMs].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return clampLatencyMs(median);
}

export class LayerRecorder {
  private layerSamAtMs: number | null = null;
  private recorded: LayerEvent[] = [];
  private ignoredCount = 0;
  private dedupedCount = 0;
  latencyMs = 0;

  setLatencyMs(ms: number): void {
    this.latencyMs = clampLatencyMs(ms);
  }

  /** Begin a take. layerSamAtMs = performance.now() timebase of layer sam. */
  start(layerSamAtMs: number): void {
    this.layerSamAtMs = layerSamAtMs;
    this.recorded = [];
    this.ignoredCount = 0;
    this.dedupedCount = 0;
  }

  get recording(): boolean {
    return this.layerSamAtMs !== null;
  }

  /**
   * Capture one gesture. Returns the stored event, or null if it fell in
   * the count-in / after the layer (counted as ignored, never an error —
   * players may practice during count-in), or if it lost dedupe.
   *
   * Dedupe (Head's ruling): one event per role per grid position; keep the
   * hit closest to the grid (smallest |raw_offset_ms|), discard the rest.
   * Different roles on the same grid stay allowed.
   */
  capture(event: GestureEvent): LayerEvent | null {
    if (this.layerSamAtMs === null) return null;
    const layerEvent = toLayerEvent(event, this.layerSamAtMs, this.latencyMs);
    if (!layerEvent) {
      this.ignoredCount++;
      return null;
    }
    const existingIndex = this.recorded.findIndex(
      (e) => e.role === layerEvent.role && e.t_ms === layerEvent.t_ms,
    );
    if (existingIndex >= 0) {
      this.dedupedCount++;
      const existing = this.recorded[existingIndex];
      if (Math.abs(layerEvent.raw_offset_ms) < Math.abs(existing.raw_offset_ms)) {
        this.recorded[existingIndex] = layerEvent;
        return layerEvent;
      }
      return null;
    }
    this.recorded.push(layerEvent);
    return layerEvent;
  }

  /** Events sorted for storage/playback. Does not end the take. */
  events(): LayerEvent[] {
    return [...this.recorded].sort((a, b) => a.t_ms - b.t_ms);
  }

  summary(): ReturnType<typeof layerTimingSummary> & {
    ignored: number;
    deduped: number;
  } {
    return {
      ...layerTimingSummary(this.recorded),
      ignored: this.ignoredCount,
      deduped: this.dedupedCount,
    };
  }

  stop(): LayerEvent[] {
    const events = this.events();
    this.layerSamAtMs = null;
    return events;
  }
}
