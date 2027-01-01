import { describe, expect, it } from 'vitest';
// Real module (swapped from reference double 2027-01-01, Head-verified).
// Internal maths only; no public score/grade wording may be built on this.
// Real LayerEvent sounds are capitalised ('Dha'), so the fixture event
// below uses that shape; assertions are unchanged from the double suite.
// Note: loopPositionMs(10666) returned 10665.999…998 on the real module
// (double-mod float error) — fixed in quantizer.ts 2027-01-01.
import {
  isValidStoredTime, LAYER_MS, layerTimingSummary, loopPositionMs,
  timingBand, timingScore,
} from '../src/audio/quantizer.ts';
import type { LayerEvent } from '../src/input/types.ts';

const ev = (raw_offset_ms: number): LayerEvent =>
  ({ t_ms: 0, role: 'dholak', sound: 'Dha', raw_offset_ms });

describe('timingScore (evidence)', () => {
  it('1 at offset 0, 0 at quarter-matra and beyond, never below 0', () => {
    expect(timingScore(0)).toBe(1);
    expect(timingScore(166.67)).toBeCloseTo(0, 2);
    expect(timingScore(-166.67)).toBeCloseTo(0, 2);
    expect(timingScore(500)).toBe(0);
    expect(timingScore(-500)).toBe(0);
  });
});

describe('timingBand boundaries (evidence)', () => {
  it('50 sam-perfect, 51 in-the-taal; 100 in-the-taal, 101 close', () => {
    expect(timingBand(50)).toBe('sam-perfect');
    expect(timingBand(-50)).toBe('sam-perfect');
    expect(timingBand(51)).toBe('in-the-taal');
    expect(timingBand(100)).toBe('in-the-taal');
    expect(timingBand(-100)).toBe('in-the-taal');
    expect(timingBand(101)).toBe('close');
    expect(timingBand(0)).toBe('sam-perfect');
  });
});

describe('layerTimingSummary (evidence)', () => {
  it('empty layer: count 0, means null', () => {
    expect(layerTimingSummary([])).toEqual(
      { count: 0, meanScore: null, meanAbsOffsetMs: null });
  });
  it('two events: mean score and mean absolute offset', () => {
    const s = layerTimingSummary([ev(0), ev(100)]);
    expect(s.count).toBe(2);
    expect(s.meanAbsOffsetMs).toBe(50);
    expect(s.meanScore).toBeCloseTo((1 + timingScore(100)) / 2, 6);
  });
});

describe('loopPositionMs / isValidStoredTime (evidence)', () => {
  it('grid-32 closing sam maps to 0 for playback; other times unchanged', () => {
    expect(loopPositionMs(LAYER_MS)).toBe(0);
    expect(loopPositionMs(0)).toBe(0);
    expect(loopPositionMs(667)).toBe(667);
    expect(loopPositionMs(10666)).toBe(10666); // stored shape unchanged (BUG-002)
  });
  it('stored time valid 0..LAYER_MS inclusive only', () => {
    expect(isValidStoredTime(0)).toBe(true);
    expect(isValidStoredTime(LAYER_MS)).toBe(true);
    expect(isValidStoredTime(10666)).toBe(true);
    expect(isValidStoredTime(-1)).toBe(false);
    expect(isValidStoredTime(LAYER_MS + 1)).toBe(false);
  });
});
