import { describe, expect, it } from 'vitest';
// Real-module swap 2027-01-01 (QA batch 4): malformed-payload checks
// run on real validateLayerInput (src/data/validation.ts, the client
// mirror of the SQL authority), the real mock client, and real elder
// constants. Legitimate differences from the double:
// - createdAt is server-assigned, not an input field; extra top-level
//   fields (incl. elderVoiceLine/hitAudio) are stripped by the
//   client, never stored — event objects, by contrast, must carry
//   exactly the four stored keys.
// - stored sounds are lowercase; duplicate t_ms with different sounds
//   is allowed, duplicate t_ms+sound is rejected.
// - rejection is boolean / VALIDATION code, not prose error lists.
// QA batch 4 found validateLayerInput/validateText/validateEvents
// THREW TypeErrors on malformed runtime types (null payload, numeric
// name, null event); guards were added and are locked below.
import { validateLayerInput } from '../src/data/validation.ts';
import { createMockSilsilaClient } from '../src/data/mock.ts';
import {
  ELDER_CONTENT_TYPES,
  ELDER_MAX_BYTES,
  ELDER_MAX_DURATION_MS,
  MAX_EVENTS,
} from '../src/data/constants.ts';
import type { LayerInput } from '../src/data/types.ts';

function validPayload(): LayerInput {
  return {
    playerName: 'Ayesha',
    areaLabel: 'Nazimabad',
    role: 'dholak',
    events: [{ t_ms: 0, role: 'dholak', sound: 'dha', raw_offset_ms: 0 }],
  };
}

const asInput = (v: unknown) => v as LayerInput;

describe('malformed layer payloads are rejected, never throw (real validation)', () => {
  it('non-object payloads', () => {
    for (const bad of [null, undefined, 42, 'layer', [], true]) {
      expect(() => validateLayerInput(asInput(bad))).not.toThrow();
      expect(validateLayerInput(asInput(bad))).toBe(false);
    }
  });

  it('missing fields', () => {
    for (const field of ['playerName', 'areaLabel', 'role', 'events']) {
      const p: Record<string, unknown> = { ...validPayload() };
      delete p[field];
      expect(validateLayerInput(asInput(p))).toBe(false);
    }
    // createdAt is not an input field in the real contract.
    expect(validateLayerInput(validPayload())).toBe(true);
  });

  it('wrong types', () => {
    for (const bad of [
      { ...validPayload(), playerName: 123 },
      { ...validPayload(), areaLabel: null },
      { ...validPayload(), events: 'dha' },
      { ...validPayload(), events: [null] },
      { ...validPayload(), events: [{ t_ms: '0', role: 'dholak', sound: 'dha', raw_offset_ms: 0 }] },
      { ...validPayload(), events: [{ t_ms: Number.NaN, role: 'dholak', sound: 'dha', raw_offset_ms: 0 }] },
      { ...validPayload(), events: [{ t_ms: 0.5, role: 'dholak', sound: 'dha', raw_offset_ms: 0 }] },
    ]) {
      expect(() => validateLayerInput(asInput(bad))).not.toThrow();
      expect(validateLayerInput(asInput(bad))).toBe(false);
    }
  });

  it('unknown role and role-mismatched sound', () => {
    expect(validateLayerInput(asInput({ ...validPayload(), role: 'tabla' }))).toBe(false);
    expect(validateLayerInput({
      ...validPayload(),
      events: [{ t_ms: 0, role: 'dholak', sound: 'sa', raw_offset_ms: 0 }],
    })).toBe(false);
    expect(validateLayerInput({
      ...validPayload(),
      events: [{ t_ms: 0, role: 'taali', sound: 'taali', raw_offset_ms: 0 }],
    })).toBe(false);
    // Engine-case stored sound rejected: storage is lowercase.
    expect(validateLayerInput({
      ...validPayload(),
      events: [{ t_ms: 0, role: 'dholak', sound: 'Dha', raw_offset_ms: 0 }],
    })).toBe(false);
  });

  it('absurd event count is rejected (cap 64)', () => {
    expect(MAX_EVENTS).toBe(64);
    const events = Array.from({ length: MAX_EVENTS + 1 }, (_, i) => ({
      t_ms: Math.min(Math.floor(i / 2) * 333, 10333),
      role: 'dholak' as const,
      sound: i % 2 ? 'ge' : 'dha',
      raw_offset_ms: 0,
    }));
    expect(validateLayerInput({ ...validPayload(), events })).toBe(false);
  });

  it('duplicate timestamps allowed, duplicate t_ms+sound and unsorted rejected', () => {
    expect(validateLayerInput({
      ...validPayload(),
      events: [
        { t_ms: 0, role: 'dholak', sound: 'dha', raw_offset_ms: 0 },
        { t_ms: 0, role: 'dholak', sound: 'ge', raw_offset_ms: 5 },
      ],
    })).toBe(true);
    expect(validateLayerInput({
      ...validPayload(),
      events: [
        { t_ms: 0, role: 'dholak', sound: 'dha', raw_offset_ms: 0 },
        { t_ms: 0, role: 'dholak', sound: 'dha', raw_offset_ms: 5 },
      ],
    })).toBe(false);
    expect(validateLayerInput({
      ...validPayload(),
      events: [
        { t_ms: 667, role: 'dholak', sound: 'dha', raw_offset_ms: 0 },
        { t_ms: 0, role: 'dholak', sound: 'ge', raw_offset_ms: 0 },
      ],
    })).toBe(false);
  });

  it('extra event keys rejected; extra top-level fields stripped by client', async () => {
    expect(validateLayerInput(asInput({
      ...validPayload(),
      events: [{ t_ms: 0, role: 'dholak', sound: 'dha', raw_offset_ms: 0, latitude: 24.9 }],
    }))).toBe(false);
    const client = createMockSilsilaClient({
      storageKey: null, playerSecret: 'negative-a',
    });
    const created = await client.createMehfil(asInput({
      ...validPayload(), hitAudio: 'blob', elderVoiceLine: 'ref-123',
    }));
    if (!created.ok) throw new Error('setup failed');
    expect(JSON.stringify(created)).not.toContain('hitAudio');
    expect(JSON.stringify(created)).not.toContain('elderVoiceLine');
  });

  it('mock client refuses malformed payloads without storing anything', async () => {
    const client = createMockSilsilaClient({
      storageKey: null, playerSecret: 'negative-b',
    });
    const result = await client.createMehfil(asInput({ playerName: 'X' }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe('VALIDATION');
    const malformed = await client.createMehfil(asInput({
      ...validPayload(), playerName: 123,
    }));
    expect(malformed.ok).toBe(false);
  });
});

describe('playerName / areaLabel as data, never code', () => {
  const scripty = '<script>alert(1)</script>';

  it('script/HTML strings validate as plain text data', () => {
    expect(validateLayerInput({ ...validPayload(), playerName: scripty })).toBe(true);
    expect(validateLayerInput({ ...validPayload(), areaLabel: '<b>Lyari</b>' })).toBe(true);
  });

  it('stored value is untouched verbatim (display escaping is React text rendering)', async () => {
    const client = createMockSilsilaClient({
      storageKey: null, playerSecret: 'negative-c',
    });
    const created = await client.createMehfil({
      ...validPayload(), playerName: scripty,
    });
    if (!created.ok) throw new Error('setup failed');
    expect(created.layers[0].playerName).toBe(scripty);
  });

  it('spaces-only and over-long names/areas are rejected (1-40)', () => {
    expect(validateLayerInput({ ...validPayload(), playerName: '   ' })).toBe(false);
    expect(validateLayerInput({ ...validPayload(), areaLabel: '  ' })).toBe(false);
    expect(validateLayerInput({ ...validPayload(), playerName: 'x'.repeat(81) })).toBe(false);
    expect(validateLayerInput({ ...validPayload(), areaLabel: 'x'.repeat(41) })).toBe(false);
    expect(validateLayerInput({ ...validPayload(), playerName: 'x'.repeat(40) })).toBe(true);
  });
});

describe('name/area character rules (backend validation mirror)', () => {
  it('control, bidi and BOM characters are rejected', () => {
    expect(validateLayerInput({ ...validPayload(), playerName: 'A\u0007B' })).toBe(false);
    expect(validateLayerInput({ ...validPayload(), areaLabel: 'X\u202EY' })).toBe(false);
    expect(validateLayerInput({ ...validPayload(), playerName: 'A\uFEFFB' })).toBe(false);
    expect(validateLayerInput({ ...validPayload(), playerName: 'A'.repeat(40) })).toBe(true);
    expect(validateLayerInput({ ...validPayload(), playerName: 'A'.repeat(41) })).toBe(false);
  });
});

describe('elder voice line caps (locked)', () => {
  it('elder limits are the backend cap: 15 seconds, 512 KB, 3 types', () => {
    expect(ELDER_MAX_DURATION_MS).toBe(15_000);
    expect(ELDER_MAX_BYTES).toBe(512 * 1024);
    expect([...ELDER_CONTENT_TYPES])
      .toEqual(['audio/webm', 'audio/mp4', 'audio/ogg']);
  });
});
