import { describe, expect, it } from 'vitest';
// Real module (swapped from reference double 2027-01-01, Head-verified).
// Real validateAppend returns { ok, errors } with the same locked error
// names the reference-double suite covered.
import { validateAppend } from '../src/audio/validator.ts';
import type { Role } from '../src/input/types.ts';

const layer = (role: Role, playerId: string) => ({ role, playerId });

describe('validateAppend error names (real module)', () => {
  it('valid append accepted', () => {
    expect(validateAppend([], layer('dholak', 'a'))).toEqual({ ok: true, errors: [] });
    expect(validateAppend(
      [layer('dholak', 'a')],
      layer('taali', 'b'))).toEqual({ ok: true, errors: [] });
  });
  it('role-already-present', () => {
    const result = validateAppend([layer('dholak', 'a')], layer('dholak', 'b'));
    expect(result.ok).toBe(false);
    expect(result.errors).toContain('role-already-present');
  });
  it('same-player-twice-in-a-row', () => {
    const result = validateAppend([layer('dholak', 'a')], layer('taali', 'a'));
    expect(result.ok).toBe(false);
    expect(result.errors).toContain('same-player-twice-in-a-row');
  });
  it('same player again after someone else is allowed', () => {
    expect(validateAppend(
      [layer('dholak', 'a'), layer('harmonium', 'b')],
      layer('taali', 'a'))).toEqual({ ok: true, errors: [] });
  });
  it('mehfil-complete at three layers', () => {
    const full = [layer('dholak', 'a'), layer('harmonium', 'b'), layer('taali', 'c')];
    const result = validateAppend(full, layer('taali', 'd'));
    expect(result.ok).toBe(false);
    expect(result.errors).toContain('mehfil-complete');
  });
});
