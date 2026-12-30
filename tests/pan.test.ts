import { describe, expect, it } from 'vitest';
// INTEGRATION POINT: replace with real audio/schedule.ts panForLayer
// via tests/support/real-adapter.ts. Behaviour Head-stated:
// layerCount <= 1 -> 0; else linear map -0.35..+0.35.
import { panForLayer } from './support/reference-implementation.ts';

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
