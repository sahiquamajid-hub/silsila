import { describe, expect, it } from 'vitest';
// Real-module swap 2027-01-01 (batch 3): AREA_LABELS/SOUNDS_BY_ROLE from
// src/data/constants.ts; engine-case evidence from real TIHAI_SEQUENCE
// (src/audio/tihai.ts) and PRACTICE_PATTERNS (src/audio/coach.ts).
// The stored->engine capitalize mapping itself lives inline in
// src/integration/realAdapters.ts (not exported; importing it pulls the
// audio engine), so this file verifies the two real vocabularies
// reconcile under that rule — the adapter line itself stays UNVERIFIED.
import { AREA_LABELS, SOUNDS_BY_ROLE } from '../src/data/constants.ts';
import { TIHAI_SEQUENCE } from '../src/audio/tihai.ts';
import { PRACTICE_PATTERNS } from '../src/audio/coach.ts';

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
  it('real TIHAI_SEQUENCE Dha/Ge/Na lowercases to stored dha/ge/na', () => {
    const tihai = [...new Set(TIHAI_SEQUENCE)];
    expect(tihai).toEqual(['Dha', 'Ge', 'Na']);
    expect(tihai.map((s) => s.toLowerCase())).toEqual([...SOUNDS_BY_ROLE.dholak]);
    expect(tihai).not.toEqual([...SOUNDS_BY_ROLE.dholak]);
  });
});

// The adapter rule (realAdapters.ts): taali stays lowercase, every other
// stored sound is first-letter capitalized for the engine.
const engineSound = (s: string) =>
  s === 'taali' ? 'taali' : s.charAt(0).toUpperCase() + s.slice(1);

describe('case mapping stored -> engine (BUG-003, real vocabularies)', () => {
  it('dholak dha/ge/na -> Dha/Ge/Na, matching real engine patterns', () => {
    expect(SOUNDS_BY_ROLE.dholak.map(engineSound)).toEqual(['Dha', 'Ge', 'Na']);
    const engineDholak = [...new Set(PRACTICE_PATTERNS.dholak.filter(Boolean))];
    expect(engineDholak).toEqual(['Dha', 'Ge', 'Na']);
  });
  it('taali unchanged, always lowercase', () => {
    expect(engineSound('taali')).toBe('taali');
    expect([...new Set(PRACTICE_PATTERNS.taali.filter(Boolean))]).toEqual(['taali']);
  });
  it('harmonium sa/re/ga/pa -> Sa/Re/Ga/Pa, matching real engine patterns', () => {
    expect(SOUNDS_BY_ROLE.harmonium.map(engineSound)).toEqual(['Sa', 'Re', 'Ga', 'Pa']);
    const engineHarmonium = [...new Set(PRACTICE_PATTERNS.harmonium.filter(Boolean))];
    expect(engineHarmonium).toEqual(['Sa', 'Re', 'Ga', 'Pa']);
  });
});
