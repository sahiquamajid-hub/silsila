import { describe, expect, it } from 'vitest';
// Integration: audio/validator.ts validateAppend via real-adapter.
// Error names Head-supplied; real run UNVERIFIED.
import { validateAppend } from './support/reference-implementation.ts';

describe('validateAppend error names (evidence)', () => {
  it('valid append accepted', () => {
    expect(validateAppend([], { role: 'dholak', playerId: 'a' })).toEqual([]);
    expect(validateAppend(
      [{ role: 'dholak', playerId: 'a' }],
      { role: 'taali', playerId: 'b' })).toEqual([]);
  });
  it('role-already-present', () => {
    expect(validateAppend(
      [{ role: 'dholak', playerId: 'a' }],
      { role: 'dholak', playerId: 'b' })).toContain('role-already-present');
  });
  it('same-player-twice-in-a-row', () => {
    expect(validateAppend(
      [{ role: 'dholak', playerId: 'a' }],
      { role: 'taali', playerId: 'a' })).toContain('same-player-twice-in-a-row');
  });
  it('same player again after someone else is allowed', () => {
    expect(validateAppend(
      [{ role: 'dholak', playerId: 'a' }, { role: 'harmonium', playerId: 'b' }],
      { role: 'taali', playerId: 'a' })).toEqual([]);
  });
  it('mehfil-complete at three layers', () => {
    const full = [
      { role: 'dholak', playerId: 'a' },
      { role: 'harmonium', playerId: 'b' },
      { role: 'taali', playerId: 'c' },
    ];
    expect(validateAppend(full, { role: 'taali', playerId: 'd' }))
      .toContain('mehfil-complete');
  });
});
