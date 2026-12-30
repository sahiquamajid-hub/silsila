// Silsila — playback schedule builder (Worker 2, src/audio)
// Pure schedule for route playback / example mehfil: layers looped over
// cycles, sorted, grid-32 boundary hits landing on the boundary sam.

import { LAYER_MS } from "./quantizer.ts";
import { HUMAN_TIMING_FACTOR } from "./clock.ts";
import type { LayerEvent, Role, Sound } from "../input/types.ts";

export interface ScheduledHit {
  atMs: number;
  role: Role;
  sound: Sound;
  layerIndex: number;
  cycleIndex: number;
  /** True when this hit was stored at grid 32 (closing sam). */
  onBoundarySam: boolean;
  /** Stereo pan -1..1 by chain position; subtle, mehfil-in-a-room. */
  pan: number;
}

/**
 * Deterministic pan by place in the chain: first voice left-of-centre,
 * last right-of-centre, middle centred. Bounded +-0.35 — a room, not
 * ping-pong. Single layer sits centre.
 */
export function panForLayer(layerIndex: number, layerCount: number): number {
  if (layerCount <= 1) return 0;
  const t = layerIndex / (layerCount - 1); // 0..1 across the chain
  return -0.35 + t * 0.7;
}

/** Pan sequence for a chain of n layers, in chain order. */
export function routePanSequence(layerCount: number): number[] {
  return Array.from({ length: layerCount }, (_, i) =>
    panForLayer(i, layerCount),
  );
}

export function buildPlaybackSchedule(
  layers: readonly { events: readonly LayerEvent[] }[],
  startSamMs: number,
  cycles = 1,
  /** "human" (default): raw offsets audible at HUMAN_TIMING_FACTOR.
   * "grid": ironed flat, for analysis/debug only. */
  timing: "human" | "grid" = "human",
): ScheduledHit[] {
  const factor = timing === "human" ? HUMAN_TIMING_FACTOR : 0;
  const hits: ScheduledHit[] = [];
  for (let cycle = 0; cycle < cycles; cycle++) {
    layers.forEach((layer, layerIndex) => {
      for (const event of layer.events) {
        hits.push({
          atMs: startSamMs + cycle * LAYER_MS + event.t_ms + event.raw_offset_ms * factor,
          role: event.role,
          sound: event.sound,
          layerIndex,
          cycleIndex: cycle,
          onBoundarySam: Math.abs(event.t_ms - LAYER_MS) < 1e-6,
          pan: panForLayer(layerIndex, layers.length),
        });
      }
    });
  }
  return hits.sort(
    (a, b) => a.atMs - b.atMs || a.layerIndex - b.layerIndex,
  );
}
