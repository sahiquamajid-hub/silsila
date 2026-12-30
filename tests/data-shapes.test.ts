import { describe, expect, it } from 'vitest';
// Integration: data/types.ts via real-adapter. D27 evidence.
import {
  ELDER_AUDIO_KEYS, ELDER_INPUT_KEYS, MEHFIL_ELDER_KEYS, SILSILA_ERROR_CODES,
} from './support/reference-implementation.ts';

describe('data shapes (D27 evidence)', () => {
  it('ElderInput keys: audio, contentType, durationMs', () => {
    expect([...ELDER_INPUT_KEYS].sort()).toEqual(['audio', 'contentType', 'durationMs']);
  });
  it('MehfilElder state has no audio/audioBase64', () => {
    expect([...MEHFIL_ELDER_KEYS].sort()).toEqual(['bytes', 'contentType', 'durationMs']);
    expect(MEHFIL_ELDER_KEYS).not.toContain('audioBase64');
    expect(MEHFIL_ELDER_KEYS).not.toContain('audio');
  });
  it('ElderAudio adds ok, id, audioBase64 on top of elder state', () => {
    for (const k of MEHFIL_ELDER_KEYS) expect(ELDER_AUDIO_KEYS).toContain(k);
    expect(ELDER_AUDIO_KEYS).toContain('ok');
    expect(ELDER_AUDIO_KEYS).toContain('id');
    expect(ELDER_AUDIO_KEYS).toContain('audioBase64');
  });
  it('exactly seven SilsilaErrorCodes', () => {
    expect([...SILSILA_ERROR_CODES]).toEqual([
      'VALIDATION', 'NOT_FOUND', 'LAYER_TAKEN', 'VERSION_CONFLICT',
      'SAME_PLAYER', 'TRY_LATER', 'NETWORK',
    ]);
    expect(new Set(SILSILA_ERROR_CODES).size).toBe(7);
  });
});
