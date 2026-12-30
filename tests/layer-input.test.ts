import { describe, expect, it } from 'vitest';
// Integration: data/validation.ts validateLayerInput via
// real-adapter. Client mirror; server RPC authority BLOCKED (cloud).
import { validateLayerInput } from './support/reference-implementation.ts';

const good = {
  role: 'dholak', playerName: 'Ayesha', areaLabel: 'Saddar',
  events: [{ t_ms: 0, role: 'dholak', sound: 'dha', raw_offset_ms: 0 }],
};

describe('validateLayerInput composition (evidence)', () => {
  it('all four parts valid: accepted', () => {
    expect(validateLayerInput(good)).toEqual([]);
    expect(validateLayerInput({ ...good, role: 'taali' })).toEqual([]);
  });
  it('role outside ROLES fails the whole input', () => {
    expect(validateLayerInput({ ...good, role: 'tabla' }).length).toBeGreaterThan(0);
    expect(validateLayerInput({ ...good, role: '' }).length).toBeGreaterThan(0);
  });
  it('playerName failing validateText fails the whole input', () => {
    expect(validateLayerInput({ ...good, playerName: '' }).length).toBeGreaterThan(0);
    expect(validateLayerInput({ ...good, playerName: 'a'.repeat(41) }).length).toBeGreaterThan(0);
    expect(validateLayerInput({ ...good, playerName: 'a\u202Eb' }).length).toBeGreaterThan(0);
  });
  it('areaLabel failing validateText fails the whole input', () => {
    expect(validateLayerInput({ ...good, areaLabel: '  ' }).length).toBeGreaterThan(0);
    expect(validateLayerInput({ ...good, areaLabel: 'a'.repeat(41) }).length).toBeGreaterThan(0);
  });
  it('events failing validateEvents fails the whole input', () => {
    expect(validateLayerInput({ ...good, events: [] }).length).toBeGreaterThan(0);
    expect(validateLayerInput({ ...good, events: [{ t_ms: 10667, role: 'dholak', sound: 'dha', raw_offset_ms: 0 }] }).length).toBeGreaterThan(0);
  });
  it('multiple failures still reject (AND, no partial accept)', () => {
    const bad = { role: 'x', playerName: '', areaLabel: '', events: [] };
    expect(validateLayerInput(bad).length).toBeGreaterThan(1);
  });
});
