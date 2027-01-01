/**
 * Adversarial boundary tests (Worker 4) — real-module swap
 * 2027-01-01 (QA batch 4). Existing boundary cases rewired to real
 * validateElderInput / validateLayerInput / constants; no new fuzz
 * execution (long soak/fuzz rounds paused by owner).
 * Locked contracts: elder max 15s / 512 KB, types
 * audio/webm|audio/mp4|audio/ogg only (codec suffix/case/space
 * normalised, magic bytes checked); name/area 1-40 code points, no
 * control/bidi/BOM. Legitimate differences from the double: elder
 * duration is integer ms, extra top-level fields are stripped by the
 * client rather than rejected, and display safety is React text
 * rendering instead of an escape helper.
 */
import { describe, expect, it } from 'vitest';
import {
  validateElderInput,
  validateLayerInput,
} from '../src/data/validation.ts';
import {
  ELDER_CONTENT_TYPES,
  ELDER_MAX_BYTES,
  ELDER_MAX_DURATION_MS,
  MAX_NAME_CHARS,
} from '../src/data/constants.ts';
import type { ElderInput, LayerInput } from '../src/data/types.ts';

function validPayload(): LayerInput {
  return {
    playerName: 'Synthetic Player',
    areaLabel: 'Synthetic Area',
    role: 'dholak',
    events: [{ t_ms: 0, role: 'dholak', sound: 'dha', raw_offset_ms: 0 }],
  };
}

const MAGIC: Record<string, number[]> = {
  'audio/webm': [0x1a, 0x45, 0xdf, 0xa3],
  'audio/ogg': [0x4f, 0x67, 0x67, 0x53], // OggS
  'audio/mp4': [0, 0, 0, 0, 0x66, 0x74, 0x79, 0x70], // ....ftyp
};

function elderBlob(type: string, bytes: number): Blob {
  const bare = type.split(';')[0].trim().toLowerCase();
  const head = MAGIC[bare] ?? [1, 2, 3, 4];
  const data = new Uint8Array(Math.max(bytes, 0));
  data.set(head.slice(0, data.length));
  return new Blob([data]);
}

function elderAccepted(
  durationMs: number, bytes: number, type: string,
): Promise<boolean> {
  return validateElderInput({
    audio: elderBlob(type, bytes),
    contentType: type as ElderInput['contentType'],
    durationMs,
  });
}

describe('elder voice exact boundaries (locked: 15s / 512 KB / 3 types)', () => {
  const KB = 1024;
  it('caps constants are the locked values', () => {
    expect(ELDER_MAX_DURATION_MS).toBe(15_000);
    expect(ELDER_MAX_BYTES).toBe(512 * KB);
    expect([...ELDER_CONTENT_TYPES])
      .toEqual(['audio/webm', 'audio/mp4', 'audio/ogg']);
  });

  it('at-limit accepted, just-over rejected, for duration and size', async () => {
    await expect(elderAccepted(15_000, 512 * KB, 'audio/webm')).resolves.toBe(true);
    await expect(elderAccepted(15_001, 512 * KB, 'audio/webm')).resolves.toBe(false);
    await expect(elderAccepted(15_000, 512 * KB + 1, 'audio/webm')).resolves.toBe(false);
    await expect(elderAccepted(0, 0, 'audio/ogg')).resolves.toBe(false);
    await expect(elderAccepted(-1000, 100, 'audio/ogg')).resolves.toBe(false);
    // Duration must be integer ms in the real contract.
    await expect(elderAccepted(1500.5, 100, 'audio/ogg')).resolves.toBe(false);
  });

  it('only webm/mp4/ogg accepted; lookalikes and wrong magic rejected', async () => {
    for (const t of ['audio/webm', 'audio/mp4', 'audio/ogg']) {
      await expect(elderAccepted(10_000, 100 * KB, t)).resolves.toBe(true);
    }
    for (const t of ['audio/webm;codecs=opus', 'AUDIO/WEBM', ' audio/webm ']) {
      await expect(elderAccepted(10_000, 100 * KB, t)).resolves.toBe(true);
    }
    for (const t of ['audio/mpeg', 'audio/wav', '', 'video/mp4']) {
      await expect(elderAccepted(10_000, 100 * KB, t)).resolves.toBe(false);
    }
    // Right type, wrong magic bytes: rejected.
    await expect(validateElderInput({
      audio: new Blob([new Uint8Array([9, 9, 9, 9, 9, 9, 9, 9])]),
      contentType: 'audio/webm',
      durationMs: 10_000,
    })).resolves.toBe(false);
  });
});

describe('name/area boundaries (locked: 1-40, no control/bidi)', () => {
  it('length boundaries counted in code points', () => {
    expect(MAX_NAME_CHARS).toBe(40);
    expect(validateLayerInput({ ...validPayload(), playerName: 'A' })).toBe(true);
    expect(validateLayerInput({ ...validPayload(), playerName: 'A'.repeat(40) })).toBe(true);
    expect(validateLayerInput({ ...validPayload(), playerName: 'A'.repeat(41) })).toBe(false);
    expect(validateLayerInput({ ...validPayload(), areaLabel: '' })).toBe(false);
    expect(validateLayerInput({ ...validPayload(), areaLabel: '   ' })).toBe(false);
  });

  it('control and bidi characters rejected anywhere in the string', () => {
    for (const bad of ['A\u0000B', 'A\u001FB', 'A\u007FB', 'A\u202AB', 'A\u202EB',
      'A\u2066B', 'A\u2069B', '\u202Eevil', 'trailing\u202C', 'A\uFEFFB']) {
      expect(validateLayerInput({ ...validPayload(), playerName: bad })).toBe(false);
      expect(validateLayerInput({ ...validPayload(), areaLabel: bad })).toBe(false);
    }
  });

  it('Unicode names: Urdu, combining marks, emoji, ZWJ/ZWNJ', () => {
    for (const ok of ['احمد', 'محمد علی', 'A\u0301', '🎀', 'a\u200Db', 'a\u200Cb']) {
      expect(validateLayerInput({ ...validPayload(), playerName: ok })).toBe(true);
    }
    // Lone surrogate: real validation currently accepts (1 code point,
    // no forbidden range); backend behaviour UNVERIFIED — recorded.
    expect(validateLayerInput({ ...validPayload(), playerName: '\uD800' })).toBe(true);
  });

  it('HTML/script-like names are plain data, stored verbatim', () => {
    const name = '<script>alert(1)</script>';
    const payload = { ...validPayload(), playerName: name };
    expect(validateLayerInput(payload)).toBe(true);
    expect(payload.playerName).toBe(name);
  });
});

describe('malformed event payloads (real validation, never throws)', () => {
  it('non-object / wrong-type payloads rejected without throwing', () => {
    for (const bad of [null, undefined, 42, 'x', [], { events: 'no' },
      { ...validPayload(), events: [null] },
      { ...validPayload(), events: [{ t_ms: '0', role: 'dholak', sound: 'dha', raw_offset_ms: 0 }] },
      { ...validPayload(), events: [{ t_ms: Number.NaN, role: 'dholak', sound: 'dha', raw_offset_ms: 0 }] },
      { ...validPayload(), role: 'tabla' },
      { ...validPayload(), events: [{ t_ms: 0, role: 'dholak', sound: 'ti', raw_offset_ms: 0 }] },
    ]) {
      expect(() => validateLayerInput(bad as LayerInput)).not.toThrow();
      expect(validateLayerInput(bad as LayerInput)).toBe(false);
    }
  });

  it('extra unknown top-level fields tolerated here, stripped by client', () => {
    expect(validateLayerInput(
      { ...validPayload(), futureField: 1 } as LayerInput)).toBe(true);
  });
});
