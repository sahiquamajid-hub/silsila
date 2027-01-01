import { describe, expect, it } from 'vitest';
// Real-module swap 2027-01-01 (QA batch 4): claims are checked against
// the real mock client (same interface/error codes as the Amplify
// client) and the real stored shapes in src/data/types.ts, instead of
// the reference double's findPrivacyViolations walker. Legitimate
// difference: the real layer carries no id/chainId/elderVoiceLine
// fields at all — extra injected fields are stripped by the client,
// never stored, which is the stronger form of the same claim.
import { createMockSilsilaClient } from '../src/data/mock.ts';
import { EXAMPLE_MEHFIL_ID } from '../src/data/example.ts';
import type { LayerInput } from '../src/data/types.ts';

/**
 * Privacy claims that code can check (claims matrix rows 1, 2, 6, 15).
 * These do NOT verify network behaviour, server logs, link entropy or
 * referrer leakage — those stay manual/cloud checks, UNVERIFIED here.
 */

const FORBIDDEN = [
  'latitude', 'longitude', 'lat', 'lng', 'coordinates', 'address',
  'exactLocation', 'image', 'frame', 'video', 'photo',
];

function forbiddenKeysIn(node: unknown): string[] {
  if (Array.isArray(node)) return node.flatMap(forbiddenKeysIn);
  if (node && typeof node === 'object') {
    return Object.entries(node as Record<string, unknown>).flatMap(
      ([key, value]) => [
        ...(FORBIDDEN.includes(key) ? [key] : []),
        ...forbiddenKeysIn(value),
      ],
    );
  }
  return [];
}

const layerInput: LayerInput = {
  role: 'dholak',
  playerName: 'Ayesha',
  areaLabel: 'Nazimabad',
  events: [
    { t_ms: 0, role: 'dholak', sound: 'dha', raw_offset_ms: 12 },
    { t_ms: 667, role: 'dholak', sound: 'ge', raw_offset_ms: -30 },
  ],
};

describe('privacy claims checkable in code (real mock client)', () => {
  it('row 2: stored payload carries no coordinates/address/location fields', async () => {
    const client = createMockSilsilaClient({ storageKey: null, playerSecret: 'privacy-a' });
    const created = await client.createMehfil(layerInput);
    if (!created.ok) throw new Error('setup failed');
    expect(forbiddenKeysIn(created)).toEqual([]);
    expect(Object.keys(created.layers[0]).sort()).toEqual(
      ['areaLabel', 'createdAt', 'events', 'playerName', 'position', 'role'],
    );
  });

  it('rows 1+2: injected location/image/audio fields are stripped, never stored', async () => {
    const client = createMockSilsilaClient({ storageKey: null, playerSecret: 'privacy-b' });
    const injected = {
      ...layerInput,
      latitude: 24.9,
      address: 'somewhere',
      frame: 'base64...',
      image: '...',
      hitAudio: 'blob',
    } as LayerInput;
    const created = await client.createMehfil(injected);
    if (!created.ok) throw new Error('setup failed');
    expect(forbiddenKeysIn(created)).toEqual([]);
    expect(JSON.stringify(created)).not.toContain('hitAudio');
    const fetched = await client.getMehfil(created.id);
    expect(forbiddenKeysIn(fetched)).toEqual([]);
  });

  it('row 6: elder is the only audio, fetched separately, metadata only in state', async () => {
    const client = createMockSilsilaClient({ storageKey: null, playerSecret: 'privacy-c' });
    const example = await client.getMehfil(EXAMPLE_MEHFIL_ID);
    if (!example.ok) throw new Error('setup failed');
    // State responses carry elder metadata (or null), never audio bytes.
    expect(example.elder).toBeNull();
    expect(JSON.stringify(example)).not.toContain('audioBase64');
  });

  it('L6: events have exactly {t_ms, role, sound, raw_offset_ms}', async () => {
    const client = createMockSilsilaClient({ storageKey: null, playerSecret: 'privacy-d' });
    const created = await client.createMehfil(layerInput);
    if (!created.ok) throw new Error('setup failed');
    for (const event of created.layers[0].events) {
      expect(Object.keys(event).sort()).toEqual(
        ['raw_offset_ms', 'role', 'sound', 't_ms'],
      );
    }
  });

  it('area label is a coarse typed label, payload carries nothing finer', async () => {
    const client = createMockSilsilaClient({ storageKey: null, playerSecret: 'privacy-e' });
    const created = await client.createMehfil(layerInput);
    if (!created.ok) throw new Error('setup failed');
    expect(created.layers[0].areaLabel).toBe('Nazimabad');
    for (const forbidden of ['latitude', 'longitude', 'coordinates', 'address']) {
      expect(Object.keys(created.layers[0])).not.toContain(forbidden);
    }
  });
});
