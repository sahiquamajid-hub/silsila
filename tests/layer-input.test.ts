import { describe, expect, it } from 'vitest';
// Real module (swapped from reference double 2027-01-01, Head-verified).
// Real validateLayerInput returns boolean (AND of role in ROLES,
// validateText(playerName), validateText(areaLabel),
// validateEvents(role, events)); cases keep the double suite's contract.
// Note: the real module also checks each event's role/sound against the
// layer role, so the taali variant below carries a taali event (the
// double accepted a dholak event under a taali layer).
import { validateLayerInput } from '../src/data/validation.ts';
import type { LayerInput } from '../src/data/types.ts';

const good: LayerInput = {
  role: 'dholak', playerName: 'Ayesha', areaLabel: 'Saddar',
  events: [{ t_ms: 0, role: 'dholak', sound: 'dha', raw_offset_ms: 0 }],
};

describe('validateLayerInput composition (real module)', () => {
  it('all four parts valid: accepted', () => {
    expect(validateLayerInput(good)).toBe(true);
    expect(validateLayerInput({
      ...good, role: 'taali',
      events: [{ t_ms: 0, role: 'taali', sound: 'taali', raw_offset_ms: 0 }],
    })).toBe(true);
  });
  it('role outside ROLES fails the whole input', () => {
    expect(validateLayerInput({ ...good, role: 'tabla' as LayerInput['role'] })).toBe(false);
    expect(validateLayerInput({ ...good, role: '' as LayerInput['role'] })).toBe(false);
  });
  it('playerName failing validateText fails the whole input', () => {
    expect(validateLayerInput({ ...good, playerName: '' })).toBe(false);
    expect(validateLayerInput({ ...good, playerName: 'a'.repeat(41) })).toBe(false);
    expect(validateLayerInput({
      ...good, playerName: 'a' + String.fromCodePoint(0x202e) + 'b',
    })).toBe(false);
  });
  it('areaLabel failing validateText fails the whole input', () => {
    expect(validateLayerInput({ ...good, areaLabel: '  ' })).toBe(false);
    expect(validateLayerInput({ ...good, areaLabel: 'a'.repeat(41) })).toBe(false);
  });
  it('events failing validateEvents fails the whole input', () => {
    expect(validateLayerInput({ ...good, events: [] })).toBe(false);
    expect(validateLayerInput({
      ...good,
      events: [{ t_ms: 10667, role: 'dholak', sound: 'dha', raw_offset_ms: 0 }],
    })).toBe(false);
  });
  it('multiple failures still reject (AND, no partial accept)', () => {
    // Real module returns a single boolean, so this asserts rejection
    // rather than the double's error count.
    const bad = {
      role: 'x', playerName: '', areaLabel: '', events: [],
    } as unknown as LayerInput;
    expect(validateLayerInput(bad)).toBe(false);
  });
});
