/**
 * Property/invariant tests for quantizer + scheduler (Worker 4) —
 * real-module swap 2027-01-01 (QA batch 4): quantize
 * (src/audio/quantizer.ts), buildPlaybackSchedule
 * (src/audio/schedule.ts), thekaInWindow (src/audio/clock.ts).
 * Locked rule: playback = cycle start + t_ms + 0.5*raw_offset.
 * Legitimate differences from the double: quantize returns null
 * outside [0, LAYER_MS) instead of throwing / a separate layer-hit
 * wrapper; the closing-sam grid point (index 32) is kept, so raw
 * near the end reconstructs exactly; theka spacing includes groove
 * microtiming. Deterministic seeded generator, no network/wall clock.
 * This rewires existing generated cases; it is not a new fuzz round.
 */
import { describe, expect, it } from 'vitest';
import {
  COUNT_IN_MS,
  HALF_MATRA_MS,
  LAYER_MS,
  MATRA_MS,
  quantize,
} from '../src/audio/quantizer.ts';
import { HUMAN_TIMING_FACTOR, thekaInWindow, thekaOffsetMs } from '../src/audio/clock.ts';
import { buildPlaybackSchedule } from '../src/audio/schedule.ts';
import type { LayerEvent } from '../src/input/types.ts';

/** Deterministic LCG so property runs are reproducible. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

describe('quantizer invariants over generated inputs (real quantize)', () => {
  it('offset range, grid membership, reconstruction, idempotence', () => {
    const rand = seeded(0x51_15_11_a);
    for (let i = 0; i < 2000; i++) {
      const raw = rand() * LAYER_MS;
      const q = quantize(raw);
      if (!q) throw new Error(`in-window raw ${raw} must quantize`);
      const steps = q.t_ms / HALF_MATRA_MS;
      expect(Math.abs(steps - Math.round(steps))).toBeLessThanOrEqual(1e-9);
      expect(q.grid_index).toBe(Math.round(steps));
      expect(Math.abs(q.raw_offset_ms)).toBeLessThanOrEqual(MATRA_MS / 4 + 1e-9);
      expect(q.t_ms + q.raw_offset_ms).toBeCloseTo(raw, 9);
      // Idempotence inside the window; the closing-sam grid point
      // (t_ms = LAYER_MS) is storage-only and re-quantizes to null.
      if (q.t_ms < LAYER_MS) {
        expect(quantize(q.t_ms)?.t_ms).toBeCloseTo(q.t_ms, 9);
        expect(quantize(q.t_ms)?.raw_offset_ms).toBeCloseTo(0, 9);
      } else {
        expect(quantize(q.t_ms)).toBeNull();
      }
    }
  });

  it('monotonicity: raw order never reverses after quantization', () => {
    const rand = seeded(42);
    const raws = Array.from({ length: 500 }, () => rand() * LAYER_MS)
      .sort((a, b) => a - b);
    let prev = -Infinity;
    for (const raw of raws) {
      const q = quantize(raw);
      if (!q) throw new Error('in-window raw must quantize');
      expect(q.t_ms).toBeGreaterThanOrEqual(prev);
      prev = q.t_ms;
    }
  });

  it('layer-window behaviour: count-in and past-end hits are not recorded', () => {
    // Raw times are relative to layer sam; a take clock starts at
    // count-in, so subtract COUNT_IN_MS before quantizing.
    const fromTake = (ms: number) => quantize(ms - COUNT_IN_MS);
    expect(fromTake(0)).toBeNull();
    expect(fromTake(COUNT_IN_MS - 1)).toBeNull();
    expect(fromTake(COUNT_IN_MS)).not.toBeNull();
    expect(fromTake(COUNT_IN_MS + LAYER_MS)).toBeNull();
    expect(quantize(Number.NaN)).toBeNull();
    expect(quantize(-1)).toBeNull();
  });
});

describe('scheduler invariants with factor 0.5 (real buildPlaybackSchedule)', () => {
  it('scheduled times are monotonic in t_ms and exact at factor 0.5', () => {
    expect(HUMAN_TIMING_FACTOR).toBe(0.5);
    const rand = seeded(7);
    const events: LayerEvent[] = Array.from({ length: 200 }, () => {
      const step = Math.floor(rand() * 32);
      return {
        t_ms: step * HALF_MATRA_MS,
        role: 'dholak' as const,
        sound: 'Dha' as const,
        raw_offset_ms: (rand() * 2 - 1) * (MATRA_MS / 4),
      };
    }).sort((a, b) => a.t_ms - b.t_ms);
    const start = 123_456;
    const log = buildPlaybackSchedule([{ events }], start);
    expect(log).toHaveLength(events.length);
    for (const hit of log) {
      const match = events.some((e) =>
        Math.abs(hit.atMs - (start + e.t_ms + HUMAN_TIMING_FACTOR * e.raw_offset_ms)) < 1e-9);
      expect(match).toBe(true);
    }
    for (let i = 1; i < log.length; i++) {
      expect(log[i].atMs).toBeGreaterThanOrEqual(log[i - 1].atMs);
    }
    for (const e of events) {
      const deviation = HUMAN_TIMING_FACTOR * e.raw_offset_ms;
      expect(Math.abs(deviation)).toBeLessThanOrEqual(MATRA_MS / 8 + 1e-9);
    }
  });

  it('cycle alignment: same grid step in cycle 1 and 2 differs by one cycle', () => {
    const mk = (t_ms: number): LayerEvent[] => [
      { t_ms, role: 'taali', sound: 'taali', raw_offset_ms: 40 },
    ];
    const cycleMs = 8 * MATRA_MS;
    const a = buildPlaybackSchedule([{ events: mk(3 * HALF_MATRA_MS) }], 0);
    const b = buildPlaybackSchedule(
      [{ events: mk(3 * HALF_MATRA_MS + cycleMs) }], 0);
    expect(b[0].atMs - a[0].atMs).toBeCloseTo(cycleMs, 9);
    const sam = buildPlaybackSchedule(
      [{ events: [{ t_ms: 0, role: 'taali', sound: 'taali', raw_offset_ms: 0 }] }],
      999,
    );
    expect(sam[0].atMs).toBe(999);
  });

  it('take schedule: theka spacing is matra + groove delta, bounded', () => {
    const samSec = COUNT_IN_MS / 1000;
    const theka = thekaInWindow(samSec, 0, samSec + LAYER_MS / 1000, 4)
      .filter((h) => !h.countIn);
    expect(theka).toHaveLength(16);
    for (let k = 1; k < theka.length; k++) {
      const spacingMs = (theka[k].whenSec - theka[k - 1].whenSec) * 1000;
      const expected = MATRA_MS
        + thekaOffsetMs(theka[k].matraIndex)
        - thekaOffsetMs(theka[k - 1].matraIndex);
      expect(spacingMs).toBeCloseTo(expected, 6);
      expect(Math.abs(spacingMs - MATRA_MS)).toBeLessThanOrEqual(20);
    }
  });
});
