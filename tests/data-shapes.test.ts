import { describe, expect, it } from 'vitest';
// Real-module swap 2027-01-01 (batch 3): shapes are exercised against
// the real local client (src/data/mock.ts) runtime objects and the real
// ERROR_MESSAGES record (src/data/messages.ts, typed
// Record<SilsilaErrorCode, ...>), instead of key lists copied into the
// reference double. MehfilElder/ElderAudio keys come from real
// responses; cloud RPC shapes stay UNVERIFIED until AWS activation.
import { createMockSilsilaClient } from '../src/data/mock.ts';
import { ERROR_MESSAGES } from '../src/data/messages.ts';
import type { ElderInput } from '../src/data/types.ts';

const layer = {
  role: 'dholak' as const,
  playerName: 'Rafiq Bhai',
  areaLabel: 'Saddar',
  events: [{ t_ms: 0, role: 'dholak' as const, sound: 'dha', raw_offset_ms: 5 }],
};
const elder: ElderInput = {
  // Real EBML magic bytes: validateElderInput sniffs the header, so a
  // placeholder blob is (correctly) rejected.
  audio: new Blob([new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0])], { type: 'audio/webm' }),
  contentType: 'audio/webm',
  durationMs: 3000,
};

async function createdWithElder() {
  const c = createMockSilsilaClient({ storageKey: null, playerSecret: 'p1' });
  const m = await c.createMehfil(layer, elder);
  expect(m.ok).toBe(true);
  if (!m.ok) throw new Error('create failed');
  return { c, m };
}

describe('data shapes (real client runtime)', () => {
  it('ElderInput keys: audio, contentType, durationMs', () => {
    expect(Object.keys(elder).sort()).toEqual(['audio', 'contentType', 'durationMs']);
  });

  it('MehfilElder state has no audio/audioBase64', async () => {
    const { m } = await createdWithElder();
    expect(m.elder).not.toBeNull();
    const elderKeys = Object.keys(m.elder ?? {}).sort();
    expect(elderKeys).toEqual(['bytes', 'contentType', 'durationMs']);
    expect(elderKeys).not.toContain('audioBase64');
    expect(elderKeys).not.toContain('audio');
  });

  it('ElderAudio adds ok, id, audioBase64 on top of elder state', async () => {
    const { c, m } = await createdWithElder();
    const audio = await c.getElderAudio(m.id);
    expect(audio.ok).toBe(true);
    if (!audio.ok) return;
    const audioKeys = Object.keys(audio);
    for (const k of ['bytes', 'contentType', 'durationMs']) {
      expect(audioKeys).toContain(k);
    }
    expect(audioKeys).toContain('ok');
    expect(audioKeys).toContain('id');
    expect(audioKeys).toContain('audioBase64');
  });

  it('exactly seven SilsilaErrorCodes, each with a human message', () => {
    expect(Object.keys(ERROR_MESSAGES)).toEqual([
      'VALIDATION', 'NOT_FOUND', 'LAYER_TAKEN', 'VERSION_CONFLICT',
      'SAME_PLAYER', 'TRY_LATER', 'NETWORK',
    ]);
    expect(new Set(Object.keys(ERROR_MESSAGES)).size).toBe(7);
  });
});
