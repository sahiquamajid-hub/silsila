import { describe, expect, it } from 'vitest';
// Real module (swapped from reference double 2027-01-01, Head-verified).
// Real signature is async and takes a Blob; assertions keep the same
// cases the reference-double suite covered.
import { validateElderInput } from '../src/data/validation.ts';
import type { ElderInput } from '../src/data/types.ts';

const WEBM = [0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0];
const OGG = [...'OggS'].map((c) => c.charCodeAt(0)).concat([0, 0, 0, 0, 0, 0, 0, 0]);
const MP4 = [0, 0, 0, 24, ...[...'ftyp'].map((c) => c.charCodeAt(0)), 0, 0, 0, 0];

function elder(opts: {
  contentType?: string; sizeBytes?: number; durationMs?: number; head?: number[];
} = {}): ElderInput {
  const head = opts.head ?? WEBM;
  const size = opts.sizeBytes ?? 1000;
  const bytes = new Uint8Array(Math.max(size, 0));
  bytes.set(head.slice(0, Math.min(head.length, size)));
  return {
    audio: new Blob([bytes]),
    contentType: (opts.contentType ?? 'audio/webm') as ElderInput['contentType'],
    durationMs: opts.durationMs ?? 5000,
  };
}

describe('validateElderInput (real module)', () => {
  it('valid webm/ogg/mp4 with correct magic bytes accepted', async () => {
    expect(await validateElderInput(elder())).toBe(true);
    expect(await validateElderInput(elder({ contentType: 'audio/ogg', head: OGG }))).toBe(true);
    expect(await validateElderInput(elder({ contentType: 'audio/mp4', head: MP4 }))).toBe(true);
  });
  it('wrong magic bytes rejected, incl. type/bytes mismatch', async () => {
    expect(await validateElderInput(elder({ head: OGG }))).toBe(false);
    expect(await validateElderInput(elder({ head: [0, 0, 0, 0] }))).toBe(false);
    expect(await validateElderInput(elder({ contentType: 'audio/mp4', head: WEBM }))).toBe(false);
  });
  it('size 0 and over 512KB rejected; 512KB accepted', async () => {
    expect(await validateElderInput(elder({ sizeBytes: 0 }))).toBe(false);
    expect(await validateElderInput(elder({ sizeBytes: 512 * 1024 + 1 }))).toBe(false);
    expect(await validateElderInput(elder({ sizeBytes: 512 * 1024 }))).toBe(true);
  });
  it('duration 0, non-integer and over 15000 rejected; 1 and 15000 accepted', async () => {
    expect(await validateElderInput(elder({ durationMs: 0 }))).toBe(false);
    expect(await validateElderInput(elder({ durationMs: 15001 }))).toBe(false);
    expect(await validateElderInput(elder({ durationMs: 1.5 }))).toBe(false);
    expect(await validateElderInput(elder({ durationMs: 1 }))).toBe(true);
    expect(await validateElderInput(elder({ durationMs: 15000 }))).toBe(true);
  });
  it('codecs MIME normalised and accepted; other types rejected', async () => {
    expect(await validateElderInput(elder({ contentType: 'audio/webm;codecs=opus' }))).toBe(true);
    expect(await validateElderInput(elder({ contentType: ' AUDIO/WEBM ' }))).toBe(true);
    expect(await validateElderInput(elder({ contentType: 'audio/mpeg' }))).toBe(false);
  });
});
