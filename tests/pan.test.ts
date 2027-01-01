import { describe, expect, it } from 'vitest';
// Real module (swapped from reference double 2027-01-01, Head-verified).
import { panForLayer } from '../src/audio/schedule.ts';

describe('panForLayer (Head-stated behaviour)', () => {
  it('single layer pans centre', () => {
    expect(panForLayer(0, 1)).toBe(0);
    expect(panForLayer(0, 0)).toBe(0);
  });
  it('three layers span -0.35, 0, +0.35', () => {
    expect(panForLayer(0, 3)).toBeCloseTo(-0.35);
    expect(panForLayer(1, 3)).toBeCloseTo(0);
    expect(panForLayer(2, 3)).toBeCloseTo(0.35);
  });
  it('two layers are the extremes', () => {
    expect(panForLayer(0, 2)).toBeCloseTo(-0.35);
    expect(panForLayer(1, 2)).toBeCloseTo(0.35);
  });
  it('pan is monotonic in layer index', () => {
    const pans = [0, 1, 2, 3].map((i) => panForLayer(i, 4));
    expect(pans).toEqual([...pans].sort((a, b) => a - b));
  });
});
