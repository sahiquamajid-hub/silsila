import { describe, expect, it } from 'vitest';
// INTEGRATION POINT: replace this import with the real payload/validation
// modules, and feed these tests a real stored-layer payload fixture.
import {
  eventFieldNames,
  findPrivacyViolations,
  type Layer,
} from './support/reference-implementation.ts';

/**
 * Privacy claims that code can check (claims matrix rows 1, 2, 6, 15).
 * These do NOT verify network behaviour, server logs, link entropy or
 * referrer leakage — those stay manual/cloud checks, UNVERIFIED here.
 */

const storedLayer: Layer = {
  id: 'internal-id-123', // internal fields are allowed
  chainId: 'internal-chain-ref',
  playerName: 'Ayesha',
  areaLabel: 'Nazimabad',
  createdAt: '2026-12-30T00:00:00.000Z',
  role: 'dholak',
  events: [
    { t_ms: 0, role: 'dholak', sound: 'Dha', raw_offset_ms: 12 },
    { t_ms: 666.67, role: 'dholak', sound: 'Ge', raw_offset_ms: -30 },
  ],
};

describe('privacy claims checkable in code', () => {
  it('row 2: no coordinates/address/location fields in stored payload', () => {
    expect(findPrivacyViolations(storedLayer)).toEqual([]);
    expect(findPrivacyViolations({ ...storedLayer, latitude: 24.9 })).not.toEqual([]);
    expect(findPrivacyViolations({ ...storedLayer, address: 'somewhere' })).not.toEqual([]);
  });

  it('row 1 (payload half): no image/frame/video fields are stored', () => {
    expect(findPrivacyViolations({ ...storedLayer, frame: 'base64...' })).not.toEqual([]);
    expect(findPrivacyViolations({ ...storedLayer, image: '...' })).not.toEqual([]);
  });

  it('row 6: only elder voice line may be an audio field', () => {
    expect(findPrivacyViolations({ ...storedLayer, elderVoiceLine: 'ref' })).toEqual([]);
    expect(findPrivacyViolations({ ...storedLayer, hitAudio: 'blob' })).not.toEqual([]);
  });

  it('L6: events have exactly {t_ms, role, sound, raw_offset_ms}', () => {
    for (const event of storedLayer.events) {
      expect(eventFieldNames(event)).toEqual(
        ['raw_offset_ms', 'role', 'sound', 't_ms'],
      );
    }
  });

  it('area label is a coarse typed label, payload carries nothing finer', () => {
    const keys = Object.keys(storedLayer);
    expect(keys).toContain('areaLabel');
    for (const forbidden of ['latitude', 'longitude', 'coordinates', 'address']) {
      expect(keys).not.toContain(forbidden);
    }
  });
});
