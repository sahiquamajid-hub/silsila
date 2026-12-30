import { describe, expect, it } from 'vitest';
// INTEGRATION POINT: replace this import with the real quantizer module.
import {
  COUNT_IN_MS,
  HALF_MATRA_MS,
  LAYER_MS,
  MATRA_MS,
  quantizeHit,
  quantizeLayerHit,
} from './support/reference-implementation.ts';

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
      expect(quantizeHit(q.t_ms).t_ms).toBeCloseTo(q.t_ms, 6);
      expect(q.t_ms).toBeGreaterThanOrEqual(prevQuantized);
      prevQuantized = q.t_ms;
    }
  });

  it('Q17: invalid times are rejected, never stored', () => {
    expect(() => quantizeHit(-1)).toThrow();
    expect(() => quantizeHit(Number.NaN)).toThrow();
    expect(() => quantizeHit(Number.POSITIVE_INFINITY)).toThrow();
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

  it('Q10/Q11: hits at/after the end, or snapping past it, are rejected (A3)', () => {
    expect(quantizeLayerHit(COUNT_IN_MS + LAYER_MS)).toBeNull();
    expect(quantizeLayerHit(COUNT_IN_MS + LAYER_MS + 5000)).toBeNull();
    // last half-matra, late enough to snap past the end
    expect(quantizeLayerHit(COUNT_IN_MS + LAYER_MS - 10)).toBeNull();
    // last grid point itself is fine
    expect(quantizeLayerHit(COUNT_IN_MS + LAYER_MS - HALF_MATRA_MS)).not.toBeNull();
  });
});
