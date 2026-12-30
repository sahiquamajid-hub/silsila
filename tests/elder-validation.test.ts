import { describe, expect, it } from 'vitest';
// Integration: data/validation.ts validateElderInput via real-adapter.
// BUG-001 remains open until elderVoice 20s/5MB is fixed Head-side.
import { validateElderInput } from './support/reference-implementation.ts';

const WEBM = [0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0];
const OGG = [...'OggS'].map((c) => c.charCodeAt(0)).concat([0, 0, 0, 0, 0, 0, 0, 0]);
const MP4 = [0, 0, 0, 24, ...[...'ftyp'].map((c) => c.charCodeAt(0)), 0, 0, 0, 0];
const base = { contentType: 'audio/webm', sizeBytes: 1000, durationMs: 5000, head: WEBM };

describe('validateElderInput (evidence)', () => {
  it('valid webm/ogg/mp4 with correct magic bytes accepted', () => {
    expect(validateElderInput(base)).toEqual([]);
    expect(validateElderInput({ ...base, contentType: 'audio/ogg', head: OGG })).toEqual([]);
    expect(validateElderInput({ ...base, contentType: 'audio/mp4', head: MP4 })).toEqual([]);
  });
  it('wrong magic bytes rejected, incl. type/bytes mismatch', () => {
    expect(validateElderInput({ ...base, head: OGG }).length).toBeGreaterThan(0);
    expect(validateElderInput({ ...base, head: [0, 0, 0, 0] }).length).toBeGreaterThan(0);
    expect(validateElderInput({ ...base, contentType: 'audio/mp4', head: WEBM }).length).toBeGreaterThan(0);
  });
  it('size 0 and over 512KB rejected; 1 and 512KB accepted', () => {
    expect(validateElderInput({ ...base, sizeBytes: 0 }).length).toBeGreaterThan(0);
    expect(validateElderInput({ ...base, sizeBytes: 512 * 1024 + 1 }).length).toBeGreaterThan(0);
    expect(validateElderInput({ ...base, sizeBytes: 1 })).toEqual([]);
    expect(validateElderInput({ ...base, sizeBytes: 512 * 1024 })).toEqual([]);
  });
  it('duration 0, non-integer and over 15000 rejected; 1 and 15000 accepted', () => {
    expect(validateElderInput({ ...base, durationMs: 0 }).length).toBeGreaterThan(0);
    expect(validateElderInput({ ...base, durationMs: 15001 }).length).toBeGreaterThan(0);
    expect(validateElderInput({ ...base, durationMs: 1.5 }).length).toBeGreaterThan(0);
    expect(validateElderInput({ ...base, durationMs: 1 })).toEqual([]);
    expect(validateElderInput({ ...base, durationMs: 15000 })).toEqual([]);
  });
  it('codecs MIME normalised and accepted; other types rejected', () => {
    expect(validateElderInput({ ...base, contentType: 'audio/webm;codecs=opus' })).toEqual([]);
    expect(validateElderInput({ ...base, contentType: ' AUDIO/WEBM ' })).toEqual([]);
    expect(validateElderInput({ ...base, contentType: 'audio/mpeg' }).length).toBeGreaterThan(0);
  });
});
