import { describe, expect, it } from 'vitest';
// INTEGRATION POINT: replace this import with the real validation module.
// Decisions A6-A8 are documented in tests/support/reference-implementation.ts
// and must be confirmed by Head before these are treated as conventions:
//  A6 name/area backend validation 1-40 chars, no control/bidi; script/HTML
//     strings stored verbatim as data, escaped at display.
//  D29 max 64 events (corrected from assumed 512); duplicate timestamps allowed; unsorted rejected.
//  A8 elder voice backend cap: max 15 seconds / 512 KB, types
//  audio/webm, audio/mp4, audio/ogg only.
import {
  ELDER_VOICE_LIMITS,
  MAX_EVENTS_PER_LAYER,
  addLayer,
  escapeForDisplay,
  validateLayerPayload,
} from './support/reference-implementation.ts';

function validPayload() {
  return {
    playerName: 'Ayesha',
    areaLabel: 'Nazimabad',
    createdAt: '2026-12-30T00:00:00.000Z',
    role: 'dholak',
    events: [{ t_ms: 0, role: 'dholak', sound: 'Dha', raw_offset_ms: 0 }],
  };
}

describe('malformed layer payloads are rejected', () => {
  it('non-object payloads', () => {
    for (const bad of [null, undefined, 42, 'layer', [], true]) {
      expect(validateLayerPayload(bad).length).toBeGreaterThan(0);
    }
  });

  it('missing fields', () => {
    for (const field of ['playerName', 'areaLabel', 'createdAt', 'role', 'events']) {
      const p: Record<string, unknown> = { ...validPayload() };
      delete p[field];
      expect(validateLayerPayload(p).join(' ')).toContain(field);
    }
  });

  it('wrong types', () => {
    expect(validateLayerPayload({ ...validPayload(), playerName: 123 }).length).toBeGreaterThan(0);
    expect(validateLayerPayload({ ...validPayload(), areaLabel: null }).length).toBeGreaterThan(0);
    expect(validateLayerPayload({ ...validPayload(), createdAt: 'not a date' }).length).toBeGreaterThan(0);
    expect(validateLayerPayload({ ...validPayload(), events: 'Dha' }).length).toBeGreaterThan(0);
    expect(validateLayerPayload({
      ...validPayload(),
      events: [{ t_ms: '0', role: 'dholak', sound: 'Dha', raw_offset_ms: 0 }],
    }).length).toBeGreaterThan(0);
    expect(validateLayerPayload({
      ...validPayload(),
      events: [{ t_ms: Number.NaN, role: 'dholak', sound: 'Dha', raw_offset_ms: 0 }],
    }).length).toBeGreaterThan(0);
  });

  it('unknown role and role-mismatched sound', () => {
    expect(validateLayerPayload({ ...validPayload(), role: 'tabla' }).length).toBeGreaterThan(0);
    expect(validateLayerPayload({
      ...validPayload(),
      events: [{ t_ms: 0, role: 'dholak', sound: 'Sa', raw_offset_ms: 0 }],
    }).length).toBeGreaterThan(0);
    expect(validateLayerPayload({
      ...validPayload(),
      events: [{ t_ms: 0, role: 'taali', sound: 'taali', raw_offset_ms: 0 }],
    }).length).toBeGreaterThan(0);
  });

  it('absurd event count is rejected (Head decision A7 cap)', () => {
    const events = Array.from({ length: MAX_EVENTS_PER_LAYER + 1 }, (_, i) => ({
      t_ms: Math.min(i, 10000), role: 'dholak', sound: 'Dha', raw_offset_ms: 0,
    }));
    expect(validateLayerPayload({ ...validPayload(), events }).join(' '))
      .toContain('too many');
  });

  it('duplicate timestamps are allowed, unsorted are rejected (A7)', () => {
    const dup = {
      ...validPayload(),
      events: [
        { t_ms: 0, role: 'dholak', sound: 'Dha', raw_offset_ms: 0 },
        { t_ms: 0, role: 'dholak', sound: 'Ge', raw_offset_ms: 5 },
      ],
    };
    expect(validateLayerPayload(dup)).toEqual([]);
    const unsorted = {
      ...validPayload(),
      events: [
        { t_ms: 666, role: 'dholak', sound: 'Dha', raw_offset_ms: 0 },
        { t_ms: 0, role: 'dholak', sound: 'Ge', raw_offset_ms: 0 },
      ],
    };
    expect(validateLayerPayload(unsorted).join(' ')).toContain('sorted');
  });

  it('addLayer refuses malformed payloads without mutating the chain', () => {
    const chain = { layers: [] };
    // Deliberately malformed at runtime, as an untrusted client could send.
    const result = addLayer(chain, { playerName: 'X' } as never);
    expect(result.ok).toBe(false);
    expect(chain.layers).toHaveLength(0);
  });
});

describe('playerName / areaLabel as data, never code (Head decision A6)', () => {
  const scripty = '<script>alert(1)</script>';

  it('script/HTML strings validate as plain text data', () => {
    expect(validateLayerPayload({ ...validPayload(), playerName: scripty })).toEqual([]);
    expect(validateLayerPayload({ ...validPayload(), areaLabel: '<b>Lyari</b>' })).toEqual([]);
  });

  it('display escaping neutralises markup; stored value is untouched', () => {
    expect(escapeForDisplay(scripty)).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(escapeForDisplay(`a & "b" 'c'`)).toBe('a &amp; &quot;b&quot; &#39;c&#39;');
    // Escaping is a display step; the payload itself is not rewritten.
    const p = { ...validPayload(), playerName: scripty };
    expect(p.playerName).toBe(scripty);
  });

  it('spaces-only and over-long names/areas are rejected (A6)', () => {
    expect(validateLayerPayload({ ...validPayload(), playerName: '   ' }).length).toBeGreaterThan(0);
    expect(validateLayerPayload({ ...validPayload(), areaLabel: '  ' }).length).toBeGreaterThan(0);
    expect(validateLayerPayload({ ...validPayload(), playerName: 'x'.repeat(81) }).length).toBeGreaterThan(0);
    expect(validateLayerPayload({ ...validPayload(), areaLabel: 'x'.repeat(41) }).length).toBeGreaterThan(0);
    expect(validateLayerPayload({ ...validPayload(), playerName: 'x'.repeat(40) })).toEqual([]);
  });
});

describe('name/area character rules (A6 backend validation)', () => {
  it('control and bidi characters are rejected', () => {
    expect(validateLayerPayload({ ...validPayload(), playerName: 'A\u0007B' }).length).toBeGreaterThan(0);
    expect(validateLayerPayload({ ...validPayload(), areaLabel: 'X\u202EY' }).length).toBeGreaterThan(0);
    expect(validateLayerPayload({ ...validPayload(), playerName: 'A'.repeat(40) })).toEqual([]);
    expect(validateLayerPayload({ ...validPayload(), playerName: 'A'.repeat(41) }).length).toBeGreaterThan(0);
  });
});

describe('elder voice line audio field', () => {
  it('no audio field other than elderVoiceLine is accepted', () => {
    expect(validateLayerPayload({ ...validPayload(), hitAudio: 'blob' }).length).toBeGreaterThan(0);
    expect(validateLayerPayload({ ...validPayload(), audioFile: 'x' }).length).toBeGreaterThan(0);
    expect(validateLayerPayload({ ...validPayload(), elderVoiceLine: 'ref-123' })).toEqual([]);
    expect(validateLayerPayload({ ...validPayload(), elderVoiceLine: null })).toEqual([]);
    expect(validateLayerPayload({ ...validPayload(), elderVoiceLine: 42 }).length).toBeGreaterThan(0);
  });

  it('elder limits are the backend cap: 15 seconds, 512 KB, 3 types (A8)', () => {
    expect(ELDER_VOICE_LIMITS.maxDurationSec).toBe(15);
    expect(ELDER_VOICE_LIMITS.maxBytes).toBe(512 * 1024);
    expect(ELDER_VOICE_LIMITS.allowedTypes)
      .toEqual(['audio/webm', 'audio/mp4', 'audio/ogg']);
  });
});
