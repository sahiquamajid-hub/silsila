/**
 * Property/invariant tests for quantizer + scheduler (Worker 4).
 *
 * Locked rule asserted as decided: playback scheduled time =
 * cycle start + t_ms + 0.5 * raw_offset_ms (human timing factor
 * 0.5 FINAL). Everything depending on unconfirmed contracts stays
 * pending/UNVERIFIED and is labelled as double behaviour only:
 * tie direction (D24), t_ms/origin convention (D23), layer window
 * (D25), scheduler interface (D33). No assumption is claimed as
 * the real contract.
 *
 * Deterministic seeded generator: same inputs every run, no
 * network, no wall clock.
 */
import { describe, expect, it } from 'vitest';

// INTEGRATION POINT: replace with real quantizer/scheduler modules.
import {
  HALF_MATRA_MS,
  HUMAN_TIMING_FACTOR,
  LAYER_MS,
  MATRA_MS,
  createScheduler,
  quantizeHit,
  quantizeLayerHit,
  type Chain,
} from './support/reference-implementation.ts';

/** Deterministic LCG so property runs are reproducible. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

describe('quantizer invariants over generated inputs', () => {
  it('offset range, grid membership, reconstruction, idempotence', () => {
    const rand = seeded(0x51_15_11_a);
    for (let i = 0; i < 2000; i++) {
      const raw = rand() * LAYER_MS;
      const q = quantizeHit(raw);
      // Grid membership: t_ms is a half-matra multiple.
      const steps = q.t_ms / HALF_MATRA_MS;
      expect(Math.abs(steps - Math.round(steps))).toBeLessThanOrEqual(1e-9);
      // Offset range: |raw_offset| <= quarter matra (nearest grid).
      expect(Math.abs(q.raw_offset_ms)).toBeLessThanOrEqual(MATRA_MS / 4 + 1e-9);
      // Reconstruction under the double's convention (D23 pending):
      // t_ms + raw_offset_ms == raw.
      expect(q.t_ms + q.raw_offset_ms).toBeCloseTo(raw, 9);
      // Idempotence: quantizing a grid point changes nothing.
      expect(quantizeHit(q.t_ms).t_ms).toBeCloseTo(q.t_ms, 9);
      expect(quantizeHit(q.t_ms).raw_offset_ms).toBeCloseTo(0, 9);
    }
  });

  it('monotonicity: raw order never reverses after quantization', () => {
    const rand = seeded(42);
    const raws = Array.from({ length: 500 }, () => rand() * LAYER_MS)
      .sort((a, b) => a - b);
    let prev = -Infinity;
    for (const raw of raws) {
      const { t_ms } = quantizeHit(raw);
      expect(t_ms).toBeGreaterThanOrEqual(prev);
      prev = t_ms;
    }
  });

  it('layer-window behaviour of the double (D25 pending, not claimed)', () => {
    // Count-in hits and past-end hits return null in the double.
    // Real window rule awaits Worker 2 contract evidence.
    expect(quantizeLayerHit(0)).toBeNull();
    expect(quantizeLayerHit(4 * MATRA_MS - 1)).toBeNull();
    expect(quantizeLayerHit(4 * MATRA_MS)).not.toBeNull();
    expect(quantizeLayerHit(4 * MATRA_MS + LAYER_MS)).toBeNull();
  });
});

describe('scheduler invariants with factor 0.5 (locked)', () => {
  it('scheduled times are monotonic in t_ms and exact at factor 0.5', () => {
    const rand = seeded(7);
    const events = Array.from({ length: 200 }, (_, i) => {
      const step = Math.floor(rand() * 32);
      return {
        t_ms: step * HALF_MATRA_MS,
        role: 'dholak' as const,
        sound: 'Dha',
        raw_offset_ms: (rand() * 2 - 1) * (MATRA_MS / 4),
        _i: i,
      };
    }).sort((a, b) => a.t_ms - b.t_ms);
    const chain: Chain = {
      layers: [{
        playerName: 'Synthetic', areaLabel: 'Synthetic',
        createdAt: '2026-12-30', role: 'dholak',
        events: events.map(({ _i, ...e }) => e),
      }],
    };
    const start = 123_456;
    const log = createScheduler({ nowMs: () => start }).schedulePlayback(chain);
    expect(log).toHaveLength(events.length);
    // Every scheduled time equals start + t_ms + 0.5*offset for some event.
    for (const hit of log) {
      const match = events.some((e) =>
        Math.abs(hit.atMs - (start + e.t_ms + HUMAN_TIMING_FACTOR * e.raw_offset_ms)) < 1e-9);
      expect(match).toBe(true);
    }
    // Log is sorted; scheduled deviation from grid is exactly half offset.
    for (let i = 1; i < log.length; i++) {
      expect(log[i].atMs).toBeGreaterThanOrEqual(log[i - 1].atMs);
    }
    for (const e of events) {
      const deviation = HUMAN_TIMING_FACTOR * e.raw_offset_ms;
      expect(Math.abs(deviation)).toBeLessThanOrEqual(MATRA_MS / 8 + 1e-9);
    }
  });

  it('cycle alignment: same grid step in cycle 1 and 2 differs by one cycle', () => {
    const mk = (t_ms: number) => ({
      playerName: 'Synthetic', areaLabel: 'Synthetic',
      createdAt: '2026-12-30', role: 'taali' as const,
      events: [{ t_ms, role: 'taali' as const, sound: 'taali', raw_offset_ms: 40 }],
    });
    const cycleMs = 8 * MATRA_MS;
    const a = createScheduler({ nowMs: () => 0 })
      .schedulePlayback({ layers: [mk(3 * HALF_MATRA_MS)] });
    const b = createScheduler({ nowMs: () => 0 })
      .schedulePlayback({ layers: [mk(3 * HALF_MATRA_MS + cycleMs)] });
    expect(b[0].atMs - a[0].atMs).toBeCloseTo(cycleMs, 9);
    // Sam alignment: t_ms 0 with zero offset schedules at cycle start.
    const sam = createScheduler({ nowMs: () => 999 }).schedulePlayback({
      layers: [{ ...mk(0), events: [{ t_ms: 0, role: 'taali', sound: 'taali', raw_offset_ms: 0 }] }],
    });
    expect(sam[0].atMs).toBe(999);
  });

  it('take schedule: count-in and theka spacing invariant (interface pending D33)', () => {
    const log = createScheduler({ nowMs: () => 0 }).scheduleTake();
    const theka = log.filter((h) => h.role === 'theka');
    for (let k = 1; k < theka.length; k++) {
      expect(theka[k].atMs - theka[k - 1].atMs).toBeCloseTo(MATRA_MS, 9);
    }
  });
});
