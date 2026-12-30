import { describe, expect, it } from 'vitest';
// INTEGRATION POINT: replace this import with the real score/tihai modules.
import {
  HALF_MATRA_MS,
  MATRA_MS,
  isKhali,
  isSam,
  thekaAt,
  tihaiSchedule,
} from './support/reference-implementation.ts';

describe('theka / score', () => {
  it('S1: keherwa theka is Dha Ge Na Ti | Na Ka Dhi Na', () => {
    const pattern = [1, 2, 3, 4, 5, 6, 7, 8].map(thekaAt);
    expect(pattern).toEqual(['Dha', 'Ge', 'Na', 'Ti', 'Na', 'Ka', 'Dhi', 'Na']);
  });

  it('S2: sam is matra 1 only, khali is matra 5 only', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8].filter(isSam)).toEqual([1]);
    expect([1, 2, 3, 4, 5, 6, 7, 8].filter(isKhali)).toEqual([5]);
  });

  it('rejects matras outside 1..8', () => {
    expect(() => thekaAt(0)).toThrow();
    expect(() => thekaAt(9)).toThrow();
  });
});

describe('guided tihai', () => {
  const sam = 16 * MATRA_MS; // sam after a 2-cycle layer, for example

  it('T1: exactly Dha Ge Na three times (9 hits)', () => {
    const hits = tihaiSchedule(sam);
    expect(hits).toHaveLength(9);
    expect(hits.map((h) => h.sound)).toEqual([
      'Dha', 'Ge', 'Na', 'Dha', 'Ge', 'Na', 'Dha', 'Ge', 'Na',
    ]);
  });

  it('T2: ninth hit lands exactly on sam', () => {
    const hits = tihaiSchedule(sam);
    expect(hits[8].t_ms).toBeCloseTo(sam, 6);
  });

  it('T3: even spacing counting back from sam (Head decision A4: one matra)', () => {
    const hits = tihaiSchedule(sam);
    for (let i = 1; i < hits.length; i++) {
      expect(hits[i].t_ms - hits[i - 1].t_ms).toBeCloseTo(MATRA_MS, 6);
    }
  });

  it('T3 parametric: any Head-chosen spacing still lands hit 9 on sam', () => {
    for (const spacing of [HALF_MATRA_MS, MATRA_MS, MATRA_MS * 1.5]) {
      const hits = tihaiSchedule(sam, spacing);
      expect(hits[8].t_ms).toBeCloseTo(sam, 6);
      expect(hits[0].t_ms).toBeCloseTo(sam - 8 * spacing, 6);
    }
  });
});
