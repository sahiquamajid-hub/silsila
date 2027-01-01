import { describe, expect, it } from 'vitest';
// Real-module swap 2027-01-01 (batch 3): THEKA/isSam/isKhali from
// src/audio/clock.ts, tihaiExpected/TIHAI_SPACING_MS from
// src/audio/tihai.ts. Legitimate differences from the double, kept
// explicit: real isSam/isKhali take a 0-based matra index and wrap
// (count-in matras before sam must agree with groove lookups), so
// there is no throw outside 1..8; real tihai starts ON sam with one
// hit per matra, so the ninth hit lands on the NEXT sam (Head ruling
// in tihai.ts), and spacing is fixed at one matra, not parametric.
import { THEKA, isKhali, isSam } from '../src/audio/clock.ts';
import { TIHAI_SPACING_MS, tihaiExpected } from '../src/audio/tihai.ts';
import { MATRA_MS } from '../src/audio/quantizer.ts';

describe('theka / score', () => {
  it('S1: keherwa theka is Dha Ge Na Ti | Na Ka Dhi Na', () => {
    expect([...THEKA]).toEqual(['Dha', 'Ge', 'Na', 'Ti', 'Na', 'Ka', 'Dhi', 'Na']);
  });

  it('S2: sam is matra 1 only, khali is matra 5 only', () => {
    const matras = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(matras.filter((m) => isSam(m - 1))).toEqual([1]);
    expect(matras.filter((m) => isKhali(m - 1))).toEqual([5]);
  });

  it('indices wrap by design (count-in), THEKA itself has exactly 8 bols', () => {
    expect(THEKA).toHaveLength(8);
    expect(isSam(-8)).toBe(true); // one cycle before sam is sam
    expect(isKhali(-4)).toBe(true); // khali before sam agrees with groove
    expect(isSam(8)).toBe(true); // next cycle sam
  });
});

describe('guided tihai', () => {
  const sam = 16 * MATRA_MS; // sam the tihai starts on, for example

  it('T1: exactly Dha Ge Na three times (9 hits)', () => {
    const hits = tihaiExpected(sam);
    expect(hits).toHaveLength(9);
    expect(hits.map((h) => h.sound)).toEqual([
      'Dha', 'Ge', 'Na', 'Dha', 'Ge', 'Na', 'Dha', 'Ge', 'Na',
    ]);
  });

  it('T2: first hit on sam, ninth hit lands exactly on next sam', () => {
    const hits = tihaiExpected(sam);
    expect(hits[0].t_ms).toBeCloseTo(sam, 6);
    expect(hits[8].t_ms).toBeCloseTo(sam + 8 * MATRA_MS, 6);
  });

  it('T3 parametric: any start sam, ninth hit still lands on next sam', () => {
    for (const start of [0, MATRA_MS, 16 * MATRA_MS, 100000]) {
      const hits = tihaiExpected(start);
      expect(hits[0].t_ms).toBeCloseTo(start, 6);
      expect(hits[8].t_ms).toBeCloseTo(start + 8 * MATRA_MS, 6);
    }
  });

  it('T3: even spacing, fixed at one matra (Head decision A4)', () => {
    expect(TIHAI_SPACING_MS).toBeCloseTo(MATRA_MS, 6);
    const hits = tihaiExpected(sam);
    for (let i = 1; i < hits.length; i++) {
      expect(hits[i].t_ms - hits[i - 1].t_ms).toBeCloseTo(MATRA_MS, 6);
    }
  });
});
