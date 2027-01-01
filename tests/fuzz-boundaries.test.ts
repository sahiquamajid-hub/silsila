/**
 * Adversarial boundary/fuzz tests (Worker 4).
 *
 * Locked contracts under test: elder voice max 15 seconds, max
 * 512 KB, types audio/webm|audio/mp4|audio/ogg only; name/area
 * 1-40 chars, no control/bidi chars, text-only display.
 * Everything without contract evidence stays pending/UNVERIFIED:
 * event-count cap, duplicates, sorted order (D29), t_ms convention
 * (D23) and elder upload error shape are NOT asserted as decided
 * here beyond the reference double's current behaviour, labelled
 * as such. No shape is invented for the real backend.
 */
import { describe, expect, it } from 'vitest';

// INTEGRATION POINT: replace with real validation modules.
import {
  ELDER_VOICE_LIMITS,
  MAX_NAME_CHARS,
  escapeForDisplay,
  validateLayerPayload,
} from './support/reference-implementation.ts';

function validPayload() {
  return {
    playerName: 'Synthetic Player',
    areaLabel: 'Synthetic Area',
    createdAt: '2026-12-30T00:00:00.000Z',
    role: 'dholak',
    events: [{ t_ms: 0, role: 'dholak', sound: 'Dha', raw_offset_ms: 0 }],
  };
}

/** Elder upload boundary check against the locked caps. The real
 * backend's error shape is pending evidence; only accept/reject
 * against the caps is asserted. */
function elderAccepted(durationSec: number, bytes: number, type: string): boolean {
  // Evidence: MIME normalised (codecs stripped, trim, lowercase);
  // size 1..512KB, duration 1..15000ms. Magic bytes tested separately.
  const bare = type.split(';')[0].trim().toLowerCase();
  return durationSec > 0 && durationSec <= ELDER_VOICE_LIMITS.maxDurationSec
    && bytes >= 1 && bytes <= ELDER_VOICE_LIMITS.maxBytes
    && ELDER_VOICE_LIMITS.allowedTypes.includes(bare);
}

describe('elder voice exact boundaries (locked: 15s / 512 KB / 3 types)', () => {
  const KB = 1024;
  it('at-limit accepted, just-over rejected, for duration and size', () => {
    expect(elderAccepted(15, 512 * KB, 'audio/webm')).toBe(true);
    expect(elderAccepted(15.001, 512 * KB, 'audio/webm')).toBe(false);
    expect(elderAccepted(15, 512 * KB + 1, 'audio/webm')).toBe(false);
    expect(elderAccepted(0, 0, 'audio/ogg')).toBe(false); // size/duration 0 rejected (evidence)
    expect(elderAccepted(-1, 100, 'audio/ogg')).toBe(false);
  });

  it('only webm/mp4/ogg accepted; lookalikes rejected', () => {
    for (const t of ['audio/webm', 'audio/mp4', 'audio/ogg']) {
      expect(elderAccepted(10, 100 * KB, t)).toBe(true);
    }
    for (const t of ['audio/webm;codecs=opus', 'AUDIO/WEBM', ' audio/webm ']) {
      expect(elderAccepted(10, 100 * KB, t)).toBe(true); // normalised (evidence)
    }
    for (const t of ['audio/mpeg', 'audio/wav', '', 'video/mp4']) {
      expect(elderAccepted(10, 100 * KB, t)).toBe(false);
    }
  });
});

describe('name/area boundaries (locked: 1-40, no control/bidi)', () => {
  it('length boundaries in code units as the double counts them', () => {
    expect(MAX_NAME_CHARS).toBe(40);
    expect(validateLayerPayload({ ...validPayload(), playerName: 'A' })).toEqual([]);
    expect(validateLayerPayload({ ...validPayload(), playerName: 'A'.repeat(40) })).toEqual([]);
    expect(validateLayerPayload({ ...validPayload(), playerName: 'A'.repeat(41) }).length).toBeGreaterThan(0);
    expect(validateLayerPayload({ ...validPayload(), areaLabel: '' }).length).toBeGreaterThan(0);
    expect(validateLayerPayload({ ...validPayload(), areaLabel: '   ' }).length).toBeGreaterThan(0);
  });

  it('control and bidi characters rejected anywhere in the string', () => {
    for (const bad of ['A\u0000B', 'A\u001FB', 'A\u007FB', 'A\u202AB', 'A\u202EB',
      'A\u2066B', 'A\u2069B', '\u202Eevil', 'trailing\u202C']) {
      expect(validateLayerPayload({ ...validPayload(), playerName: bad }).length).toBeGreaterThan(0);
      expect(validateLayerPayload({ ...validPayload(), areaLabel: bad }).length).toBeGreaterThan(0);
    }
  });

  it('Unicode names: Urdu, combining marks, emoji, ZWJ/ZWNJ', () => {
    // Accepted as data (display-escaped); exact backend counting of
    // graphemes vs code units is UNVERIFIED pending contract evidence.
    for (const ok of ['احمد', 'محمد علی', 'A\u0301', '🎀', 'a\u200Db', 'a\u200Cb']) {
      expect(validateLayerPayload({ ...validPayload(), playerName: ok })).toEqual([]);
    }
    // Lone surrogate / replacement char: double currently accepts;
    // real backend behaviour UNVERIFIED — recorded, not claimed.
    expect(validateLayerPayload({ ...validPayload(), playerName: '\uD800' })).toEqual([]);
  });

  it('HTML/script-like names stored as data, escaped at display', () => {
    const name = '<script>alert(1)</script>';
    expect(validateLayerPayload({ ...validPayload(), playerName: name })).toEqual([]);
    expect(escapeForDisplay(name)).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(escapeForDisplay(`"'><&`)).toBe('&quot;&#39;&gt;&lt;&amp;');
  });
});

describe('malformed event payloads (double behaviour; contract pending)', () => {
  it('non-object / wrong-type payloads rejected without throwing', () => {
    for (const bad of [null, undefined, 42, 'x', [], { events: 'no' },
      { ...validPayload(), events: [null] },
      { ...validPayload(), events: [{ t_ms: '0', role: 'dholak', sound: 'Dha', raw_offset_ms: 0 }] },
      { ...validPayload(), events: [{ t_ms: Number.NaN, role: 'dholak', sound: 'Dha', raw_offset_ms: 0 }] },
      { ...validPayload(), role: 'tabla' },
      { ...validPayload(), events: [{ t_ms: 0, role: 'dholak', sound: 'Ti', raw_offset_ms: 0 }] },
    ]) {
      expect(() => validateLayerPayload(bad)).not.toThrow();
      expect(validateLayerPayload(bad).length).toBeGreaterThan(0);
    }
  });

  it('extra unknown fields: double tolerates; backend stance UNVERIFIED (D27)', () => {
    expect(validateLayerPayload({ ...validPayload(), futureField: 1 })).toEqual([]);
  });
});
