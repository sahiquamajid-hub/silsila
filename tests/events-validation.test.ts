import { describe, expect, it } from 'vitest';
// INTEGRATION POINT: real data/validation.ts validateEvents via
// tests/support/real-adapter.ts. D29 evidence Head-supplied;
// MAX_T_MS 10666, grid tolerance 2ms, seen t_ms:sound, JSON cap
// 16384 — all Head-confirmed.
import { MAX_EVENTS_PER_LAYER, validateEvents } from './support/reference-implementation.ts';

const ev = (t_ms: number, raw_offset_ms = 0) =>
  ({ t_ms, role: 'dholak', sound: 'Dha', raw_offset_ms });

describe('validateEvents (D29 evidence)', () => {
  it('accepts 1 and 64 events, rejects 0 and 65', () => {
    expect(validateEvents([ev(0)])).toEqual([]);
    expect(validateEvents(Array.from({ length: 64 }, (_, i) =>
      ({ t_ms: Math.round(Math.floor(i / 2) * 333.333), role: 'dholak', sound: i % 2 ? 'Ge' : 'Dha', raw_offset_ms: 0 })))).toEqual([]);
    expect(validateEvents([]).length).toBeGreaterThan(0);
    expect(validateEvents(Array.from({ length: 65 }, (_, i) =>
      ({ t_ms: Math.round(Math.floor(i / 2) * 333.333), role: 'dholak', sound: i % 2 ? 'Ge' : 'Dha', raw_offset_ms: 0 }))).length).toBeGreaterThan(0);
  });
  it('exact keys only', () => {
    expect(validateEvents([{ ...ev(0), extra: 1 }]).length).toBeGreaterThan(0);
    const { sound, ...missing } = ev(0);
    expect(validateEvents([missing]).length).toBeGreaterThan(0);
  });
  it('integer t_ms and raw_offset_ms required', () => {
    expect(validateEvents([ev(0.5)]).length).toBeGreaterThan(0);
    expect(validateEvents([ev(0, 1.5)]).length).toBeGreaterThan(0);
  });
  it('raw offset abs <= 167', () => {
    expect(validateEvents([ev(0, 167)])).toEqual([]);
    expect(validateEvents([ev(0, -167)])).toEqual([]);
    expect(validateEvents([ev(0, 168)]).length).toBeGreaterThan(0);
  });
  it('unsorted rejected', () => {
    expect(validateEvents([ev(667), ev(0)]).join(' ')).toContain('sorted');
  });
  it('duplicate t_ms+sound rejected, same t_ms different sound accepted', () => {
    expect(validateEvents([ev(0), ev(0)]).length).toBeGreaterThan(0);
    expect(validateEvents([ev(0), { ...ev(0), sound: 'Ge' }])).toEqual([]);
  });
  it('t_ms boundary MAX_T_MS 10666', () => {
    expect(validateEvents([ev(10666)])).toEqual([]);
    expect(validateEvents([ev(10667)]).length).toBeGreaterThan(0);
  });
  it('grid tolerance 2ms boundary', () => {
    expect(validateEvents([ev(2)])).toEqual([]);
    expect(validateEvents([ev(3)]).length).toBeGreaterThan(0);
  });
  it('events JSON size cap 16384 bytes', () => {
    const big = Array.from({ length: 64 }, (_, i) => ({
      t_ms: Math.round(Math.floor(i / 2) * 333.333), role: 'dholak',
      sound: (i % 2 ? 'Ge' : 'Dha') + 'x'.repeat(300), raw_offset_ms: 0,
    }));
    expect(JSON.stringify(big).length).toBeGreaterThan(16384);
    expect(validateEvents(big).join(' ')).toContain('16384');
  });
  it('off half-matra grid rejected', () => {
    expect(validateEvents([ev(100)]).length).toBeGreaterThan(0);
  });
});

describe('MAX_EVENTS independent boundary (mutation strengthening)', () => {
  it('MAX_EVENTS is 64, and 34 events accepted (above audio-fixture 33, BUG-004)', () => {
    expect(MAX_EVENTS_PER_LAYER).toBe(64);
    const evs = Array.from({ length: 34 }, (_, i) =>
      ({ t_ms: Math.round(Math.floor(i / 2) * 333.333), role: 'dholak', sound: i % 2 ? 'Ge' : 'Dha', raw_offset_ms: 0 }));
    expect(validateEvents(evs)).toEqual([]);
  });
});
