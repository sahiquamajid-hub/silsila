import { describe, expect, it } from 'vitest';
// Integration: audio/clock.ts via real-adapter. Internal quality
// only; exact non-sam/khali groove values UNVERIFIED.
import {
  isKhaliIndex, isSamIndex, THEKA, THEKA_GROOVE, thekaOffsetMs, thekaVelocity,
} from './support/reference-implementation.ts';

describe('theka groove (evidence)', () => {
  it('THEKA is the eight keherwa bols', () => {
    expect([...THEKA]).toEqual(['Dha', 'Ge', 'Na', 'Ti', 'Na', 'Ka', 'Dhi', 'Na']);
  });
  it('sam loudest at 1.0, khali lightest at 0.55, both offset 0', () => {
    expect(thekaVelocity(0)).toBe(1.0);
    expect(thekaVelocity(4)).toBe(0.55);
    expect(thekaOffsetMs(0)).toBe(0);
    expect(thekaOffsetMs(4)).toBe(0);
    const vs = THEKA_GROOVE.map((g) => g.velocity);
    expect(Math.max(...vs)).toBe(1.0);
    expect(Math.min(...vs)).toBe(0.55);
  });
  it('other velocities 0.6..0.85, all offsets within -4..+10ms', () => {
    THEKA_GROOVE.forEach((g, i) => {
      if (i !== 0 && i !== 4) {
        expect(g.velocity).toBeGreaterThanOrEqual(0.6);
        expect(g.velocity).toBeLessThanOrEqual(0.85);
      }
      expect(g.offsetMs).toBeGreaterThanOrEqual(-4);
      expect(g.offsetMs).toBeLessThanOrEqual(10);
    });
  });
  it('isSam/isKhali by index mod 8 (double: isSamIndex/isKhaliIndex; adapter bridges matra-based names)', () => {
    expect(isSamIndex(0)).toBe(true); expect(isSamIndex(8)).toBe(true);
    expect(isSamIndex(4)).toBe(false);
    expect(isKhaliIndex(4)).toBe(true); expect(isKhaliIndex(12)).toBe(true);
    expect(isKhaliIndex(0)).toBe(false);
  });
  it('negative and large indices wrap', () => {
    expect(thekaVelocity(-8)).toBe(1.0);
    expect(thekaVelocity(-4)).toBe(0.55);
    expect(thekaOffsetMs(-1)).toBe(thekaOffsetMs(7));
    expect(thekaVelocity(16)).toBe(1.0);
    expect(isSamIndex(-8)).toBe(true);
    expect(isKhaliIndex(-4)).toBe(true);
  });
});
