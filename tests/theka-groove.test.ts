import { describe, expect, it } from 'vitest';
// Real module (swapped from reference double 2027-01-01, Head-verified).
// Internal quality only. Real clock.ts names are isSam/isKhali (index
// based, mod 8); assertions are unchanged from the double suite.
// Note: isKhali(-4) was false on the real module while
// thekaVelocity(-4) already wrapped to khali — fixed in clock.ts
// 2027-01-01 so negative (count-in) indices wrap consistently.
import {
  isKhali, isSam, THEKA, THEKA_GROOVE, thekaOffsetMs, thekaVelocity,
} from '../src/audio/clock.ts';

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
  it('isSam/isKhali by index mod 8', () => {
    expect(isSam(0)).toBe(true); expect(isSam(8)).toBe(true);
    expect(isSam(4)).toBe(false);
    expect(isKhali(4)).toBe(true); expect(isKhali(12)).toBe(true);
    expect(isKhali(0)).toBe(false);
  });
  it('negative and large indices wrap', () => {
    expect(thekaVelocity(-8)).toBe(1.0);
    expect(thekaVelocity(-4)).toBe(0.55);
    expect(thekaOffsetMs(-1)).toBe(thekaOffsetMs(7));
    expect(thekaVelocity(16)).toBe(1.0);
    expect(isSam(-8)).toBe(true);
    expect(isKhali(-4)).toBe(true);
  });
});
