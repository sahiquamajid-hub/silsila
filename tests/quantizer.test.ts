import { describe, expect, it } from 'vitest';
// Real-module swap 2027-01-01 (batch 3): real quantize from
// src/audio/quantizer.ts. Legitimate differences from the double,
// kept explicit: real quantize returns null outside [0, LAYER_MS)
// instead of throwing (null = not recorded), and a hit late in the
// last half-matra snaps to grid 32, the closing sam, which is kept
// (Head ruling) rather than rejected; storage clamps it to 10666 in
// buildEvent (see d23-d26-evidence). quantizeLayerHit is quantize
// on time relative to layer sam, i.e. raw minus count-in.
import {
  COUNT_IN_MS,
  HALF_MATRA_MS,
  LAYER_MS,
  MATRA_MS,
  quantize,
} from '../src/audio/quantizer.ts';

const quantizeHit = (rawMs: number) => {
  const q = quantize(rawMs);
  if (!q) throw new Error(`expected in-window hit, got null for ${rawMs}`);
  return q;
};
const quantizeLayerHit = (rawMs: number) => quantize(rawMs - COUNT_IN_MS);

describe('quantizer (90 BPM, nearest half matra)', () => {
  it('derives matra from BPM, not a rounded constant', () => {
    expect(MATRA_MS).toBeCloseTo(60000 / 90, 10);
    expect(HALF_MATRA_MS).toBeCloseTo(60000 / 180, 10);
  });

  it('Q1/Q2: hits on matras and half-matras stay, offset 0', () => {
    for (let half = 0; half < 16; half++) {
      const raw = half * HALF_MATRA_MS;
      const q = quantizeHit(raw);
      expect(q.t_ms).toBeCloseTo(raw, 6);
      expect(q.raw_offset_ms).toBeCloseTo(0, 6);
    }
  });

  it('Q3/Q4: 1ms off a grid point snaps back, offset keeps the sign', () => {
    // Head decision A1: raw_offset_ms = raw - quantized
    expect(quantizeHit(2 * MATRA_MS + 1).raw_offset_ms).toBeCloseTo(1, 6);
    expect(quantizeHit(2 * MATRA_MS - 1).raw_offset_ms).toBeCloseTo(-1, 6);
    expect(quantizeHit(2 * MATRA_MS + 1).t_ms).toBeCloseTo(2 * MATRA_MS, 6);
  });

  it('Q5: exact quarter-matra tie snaps to the later point (Head decision A2)', () => {
    const tie = MATRA_MS + HALF_MATRA_MS / 2;
    expect(quantizeHit(tie).t_ms).toBeCloseTo(MATRA_MS + HALF_MATRA_MS, 6);
  });

  it('Q6: just inside/outside the halfway point snaps to the nearer point', () => {
    const mid = MATRA_MS + HALF_MATRA_MS / 2;
    expect(quantizeHit(mid - 1).t_ms).toBeCloseTo(MATRA_MS, 6);
    expect(quantizeHit(mid + 1).t_ms).toBeCloseTo(MATRA_MS + HALF_MATRA_MS, 6);
  });

  it('Q16: t_ms + raw_offset_ms reconstructs the raw hit', () => {
    for (const raw of [0, 123, 999, 3333, 7777, 10500]) {
      const q = quantizeHit(raw);
      expect(q.t_ms + q.raw_offset_ms).toBeCloseTo(raw, 6);
    }
  });

  it('properties: grid multiple, bounded offset, idempotent, order preserved', () => {
    let prevQuantized = -Infinity;
    for (let raw = 0; raw < LAYER_MS; raw += 37) {
      const q = quantizeHit(raw);
      expect(q.t_ms / HALF_MATRA_MS).toBeCloseTo(Math.round(q.t_ms / HALF_MATRA_MS), 6);
      expect(Math.abs(q.raw_offset_ms)).toBeLessThanOrEqual(HALF_MATRA_MS / 2 + 1e-9);
      // Idempotent inside the window; grid 32 (closing sam) is the
      // boundary itself, outside the half-open recording window.
      if (q.t_ms < LAYER_MS) {
        expect(quantizeHit(q.t_ms).t_ms).toBeCloseTo(q.t_ms, 6);
      } else {
        expect(q.grid_index).toBe(32);
        expect(quantize(q.t_ms)).toBeNull();
      }
      expect(q.t_ms).toBeGreaterThanOrEqual(prevQuantized);
      prevQuantized = q.t_ms;
    }
  });

  it('Q17: invalid times are rejected (null), never stored', () => {
    expect(quantize(-1)).toBeNull();
    expect(quantize(Number.NaN)).toBeNull();
    expect(quantize(Number.POSITIVE_INFINITY)).toBeNull();
  });

  it('Q18: deterministic', () => {
    expect(quantizeHit(1234)).toEqual(quantizeHit(1234));
  });
});

describe('quantizeLayerHit (count-in + 2 cycles)', () => {
  it('Q7: hits during count-in are rejected (Head decision A3)', () => {
    expect(quantizeLayerHit(0)).toBeNull();
    expect(quantizeLayerHit(COUNT_IN_MS - 1)).toBeNull();
  });

  it('Q8: boundary hit belongs to matra 1 of cycle 1', () => {
    const q = quantizeLayerHit(COUNT_IN_MS);
    expect(q?.t_ms).toBeCloseTo(0, 6);
  });

  it('Q9: cycle-2 hits quantize inside cycle 2, no wrap', () => {
    const raw = COUNT_IN_MS + 9 * MATRA_MS + 10;
    const q = quantizeLayerHit(raw);
    expect(q?.t_ms).toBeCloseTo(9 * MATRA_MS, 6);
  });

  it('Q10/Q11: hits at/after the end are rejected; last half-matra snaps to closing sam (grid 32, kept)', () => {
    expect(quantizeLayerHit(COUNT_IN_MS + LAYER_MS)).toBeNull();
    expect(quantizeLayerHit(COUNT_IN_MS + LAYER_MS + 5000)).toBeNull();
    // Late in the last half-matra: snaps to grid 32 closing sam,
    // kept per Head ruling (storage clamps to 10666 in buildEvent).
    const closing = quantizeLayerHit(COUNT_IN_MS + LAYER_MS - 10);
    expect(closing?.grid_index).toBe(32);
    expect(closing?.t_ms).toBeCloseTo(LAYER_MS, 6);
    // last in-window grid point itself is fine
    expect(quantizeLayerHit(COUNT_IN_MS + LAYER_MS - HALF_MATRA_MS)).not.toBeNull();
  });
});
