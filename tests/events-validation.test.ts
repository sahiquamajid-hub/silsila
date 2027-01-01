import { describe, expect, it } from 'vitest';
// Real module (swapped from reference double 2027-01-01, Head-verified).
// Real validateEvents(role, events) returns boolean and checks the
// event role/sound against the layer role (stored sounds are lowercase:
// dha/ge/na); cases are the same locked D29 contract as the double suite.
import { MAX_EVENTS, MAX_EVENTS_BYTES } from '../src/data/constants.ts';
import { validateEvents } from '../src/data/validation.ts';
import type { LayerEvent } from '../src/data/types.ts';

const ev = (t_ms: number, raw_offset_ms = 0): LayerEvent =>
  ({ t_ms, role: 'dholak', sound: 'dha', raw_offset_ms });
const many = (n: number): LayerEvent[] =>
  Array.from({ length: n }, (_, i) => ({
    t_ms: Math.round(Math.floor(i / 2) * 333.333),
    role: 'dholak' as const,
    sound: i % 2 ? 'ge' : 'dha',
    raw_offset_ms: 0,
  }));

describe('validateEvents (real module, D29 contract)', () => {
  it('accepts 1 and 64 events, rejects 0 and 65', () => {
    expect(validateEvents('dholak', [ev(0)])).toBe(true);
    expect(validateEvents('dholak', many(64))).toBe(true);
    expect(validateEvents('dholak', [])).toBe(false);
    expect(validateEvents('dholak', many(65))).toBe(false);
  });
  it('exact keys only', () => {
    expect(validateEvents('dholak', [{ ...ev(0), extra: 1 } as LayerEvent])).toBe(false);
    const { sound, ...missing } = ev(0);
    expect(validateEvents('dholak', [missing as LayerEvent])).toBe(false);
  });
  it('integer t_ms and raw_offset_ms required', () => {
    expect(validateEvents('dholak', [ev(0.5)])).toBe(false);
    expect(validateEvents('dholak', [ev(0, 1.5)])).toBe(false);
  });
  it('raw offset abs <= 167', () => {
    expect(validateEvents('dholak', [ev(0, 167)])).toBe(true);
    expect(validateEvents('dholak', [ev(0, -167)])).toBe(true);
    expect(validateEvents('dholak', [ev(0, 168)])).toBe(false);
    expect(validateEvents('dholak', [ev(0, -168)])).toBe(false);
  });
  it('unsorted rejected', () => {
    expect(validateEvents('dholak', [ev(667), ev(0)])).toBe(false);
  });
  it('duplicate t_ms+sound rejected, same t_ms different sound accepted', () => {
    expect(validateEvents('dholak', [ev(0), ev(0)])).toBe(false);
    expect(validateEvents('dholak', [ev(0), { ...ev(0), sound: 'ge' }])).toBe(true);
  });
  it('t_ms boundary MAX_T_MS 10666', () => {
    expect(validateEvents('dholak', [ev(10666)])).toBe(true);
    expect(validateEvents('dholak', [ev(10667)])).toBe(false);
  });
  it('grid tolerance 2ms boundary', () => {
    expect(validateEvents('dholak', [ev(2)])).toBe(true);
    expect(validateEvents('dholak', [ev(3)])).toBe(false);
  });
  it('events JSON size cap 16384 bytes', () => {
    // Cap pinned directly: with valid keys/sounds a 64-event payload is
    // far below 16384 bytes, so the cap is defence-in-depth and cannot
    // be isolated through otherwise-valid events in the real module.
    expect(MAX_EVENTS_BYTES).toBe(16384);
    const big = Array.from({ length: 64 }, (_, i) => ({
      t_ms: Math.round(Math.floor(i / 2) * 333.333), role: 'dholak' as const,
      sound: (i % 2 ? 'ge' : 'dha') + 'x'.repeat(300), raw_offset_ms: 0,
    }));
    expect(JSON.stringify(big).length).toBeGreaterThan(16384);
    expect(validateEvents('dholak', big)).toBe(false);
  });
  it('off half-matra grid rejected', () => {
    expect(validateEvents('dholak', [ev(100)])).toBe(false);
  });
});

describe('MAX_EVENTS independent boundary (mutation strengthening)', () => {
  it('MAX_EVENTS is 64, and 34 events accepted (above audio-fixture 33, BUG-004)', () => {
    expect(MAX_EVENTS).toBe(64);
    expect(validateEvents('dholak', many(34))).toBe(true);
  });
});
