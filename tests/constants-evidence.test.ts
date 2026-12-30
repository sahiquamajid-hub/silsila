import { describe, expect, it } from 'vitest';
// D27 Head evidence. Integration: data/constants.ts via real-adapter.
import { AREA_LABELS, SOUNDS_BY_ROLE } from './support/reference-implementation.ts';

describe('AREA_LABELS (18 chips)', () => {
  it('exactly 18, unique, includes Saddar/Lyari/Other', () => {
    expect(AREA_LABELS).toHaveLength(18);
    expect(new Set(AREA_LABELS).size).toBe(18);
    expect(AREA_LABELS).toContain('Saddar');
    expect(AREA_LABELS).toContain('Lyari');
    expect(AREA_LABELS).toContain('Other');
  });
  it('every chip fits free-text rule 1-40 chars, no control/bidi', () => {
    for (const label of AREA_LABELS) {
      expect(label.length).toBeGreaterThanOrEqual(1);
      expect(label.length).toBeLessThanOrEqual(40);
      expect(/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/.test(label)).toBe(false);
    }
  });
});

describe('SOUNDS_BY_ROLE stored case (BUG-003)', () => {
  it('stored sounds are lowercase; taali exactly "taali"', () => {
    expect(SOUNDS_BY_ROLE.dholak).toEqual(['dha', 'ge', 'na']);
    expect(SOUNDS_BY_ROLE.harmonium).toEqual(['sa', 're', 'ga', 'pa']);
    expect(SOUNDS_BY_ROLE.taali).toEqual(['taali']);
  });
  it('tihai Dha/Ge/Na case differs from stored dha/ge/na — reconciliation UNVERIFIED', () => {
    const tihai = ['Dha', 'Ge', 'Na'];
    expect(tihai.map((s) => s.toLowerCase())).toEqual([...SOUNDS_BY_ROLE.dholak]);
    expect(tihai).not.toEqual([...SOUNDS_BY_ROLE.dholak]);
  });
});

import { engineSound } from './support/reference-implementation.ts';

describe('case mapping stored -> engine (BUG-003 downgraded, real run UNVERIFIED)', () => {
  it('dholak dha/ge/na -> Dha/Ge/Na', () => {
    expect(['dha', 'ge', 'na'].map(engineSound)).toEqual(['Dha', 'Ge', 'Na']);
  });
  it('taali unchanged, always lowercase', () => {
    expect(engineSound('taali')).toBe('taali');
  });
  it('harmonium sa/re/ga/pa -> Sa/Re/Ga/Pa', () => {
    expect(['sa', 're', 'ga', 'pa'].map(engineSound)).toEqual(['Sa', 'Re', 'Ga', 'Pa']);
  });
});
