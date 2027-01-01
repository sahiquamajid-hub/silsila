import { describe, expect, it } from 'vitest';
// Real-module swap 2027-01-01 (QA batch 4): layer rules now run on the
// real mock client (createMehfil/addLayer, same interface and error
// codes as the Amplify client) + real normalizeName. Legitimate
// differences from the double, assertions kept at contract strength:
// - stored sounds are lowercase (dha/sa/pa); taali is exactly "taali".
// - only a MISSING role can be added, so consecutive layers differ in
//   role (the double allowed three dholak layers in a row).
// - same-player is enforced by device secret hash OR normalized name:
//   a different name on the SAME device secret is still blocked; the
//   shared-family-phone case passes only with a different secret.
//   (Double checked name only.)
// - rejection reasons are error codes (VALIDATION / SAME_PLAYER /
//   LAYER_TAKEN / VERSION_CONFLICT), not prose strings.
import { createMockSilsilaClient } from '../src/data/mock.ts';
import { EXAMPLE_MEHFIL_ID } from '../src/data/example.ts';
import { normalizeName } from '../src/data/validation.ts';
import type { LayerInput, Mehfil, Role } from '../src/data/types.ts';

let secretSeq = 0;
function client() {
  secretSeq += 1;
  return createMockSilsilaClient({
    storageKey: null,
    playerSecret: `layer-rules-${secretSeq}`,
  });
}

function layer(overrides: Partial<LayerInput> = {}): LayerInput {
  return {
    playerName: 'Ayesha',
    areaLabel: 'Nazimabad',
    role: 'dholak',
    events: [{ t_ms: 0, role: 'dholak', sound: 'dha', raw_offset_ms: 12 }],
    ...overrides,
  };
}

function roleLayer(role: Role, playerName: string, areaLabel = 'Nazimabad'): LayerInput {
  const sound = role === 'dholak' ? 'dha' : role === 'harmonium' ? 'sa' : 'taali';
  return layer({
    role,
    playerName,
    areaLabel,
    events: [{ t_ms: 0, role, sound, raw_offset_ms: 0 }],
  });
}

async function created(c: ReturnType<typeof client>, input = layer()): Promise<Mehfil> {
  const result = await c.createMehfil(input);
  if (!result.ok) throw new Error('setup failed');
  return result;
}

describe('layer rules (real mock client)', () => {
  it('accepts a valid first layer', async () => {
    const result = await client().createMehfil(layer());
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.layers).toHaveLength(1);
  });

  it('Q15: empty layer cannot be saved/shared', async () => {
    const result = await client().createMehfil(layer({ events: [] }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe('VALIDATION');
  });

  it('role sound sets are enforced, taali is exactly "taali", stored lowercase', async () => {
    const c = client();
    expect((await c.createMehfil(roleLayer('taali', 'Ayesha'))).ok).toBe(true);
    expect((await client().createMehfil(layer({
      role: 'taali',
      events: [{ t_ms: 0, role: 'taali', sound: 'clap', raw_offset_ms: 0 }],
    }))).ok).toBe(false);
    // Engine-case stored sound is rejected: storage is lowercase.
    expect((await client().createMehfil(layer({
      events: [{ t_ms: 0, role: 'dholak', sound: 'Dha', raw_offset_ms: 0 }],
    }))).ok).toBe(false);
    expect((await client().createMehfil(layer({
      events: [{ t_ms: 0, role: 'dholak', sound: 'sa', raw_offset_ms: 0 }],
    }))).ok).toBe(false);
    expect((await client().createMehfil(roleLayer('harmonium', 'Ayesha'))).ok).toBe(true);
  });

  it('single role per layer: mixed-role events are rejected', async () => {
    const result = await client().createMehfil(layer({
      events: [
        { t_ms: 0, role: 'dholak', sound: 'dha', raw_offset_ms: 0 },
        { t_ms: 667, role: 'taali', sound: 'taali', raw_offset_ms: 0 },
      ],
    }));
    expect(result.ok).toBe(false);
  });
});

describe('same-player rule (secret hash or normalized playerName)', () => {
  it('L1: same normalized name cannot add twice in a row', async () => {
    const c = client();
    const first = await created(c);
    c.setPlayerSecret('someone-else-device');
    const second = await c.addLayer(first.id, first.version,
      roleLayer('taali', '  ayesha '));
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.error).toBe('SAME_PLAYER');
    expect(normalizeName('  Ayesha  Khan ')).toBe('ayesha khan');
  });

  it('L1: same device secret cannot add twice even under a different name', async () => {
    const c = client();
    const first = await created(c);
    const second = await c.addLayer(first.id, first.version,
      roleLayer('taali', 'Bilal'));
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.error).toBe('SAME_PLAYER');
  });

  it('L1: different player (different secret + name) CAN add', async () => {
    const c = client();
    const first = await created(c);
    c.setPlayerSecret('bilal-device');
    const second = await c.addLayer(first.id, first.version,
      roleLayer('taali', 'Bilal'));
    expect(second.ok).toBe(true);
  });

  it('L2: A -> B -> A is allowed (roles differ each step)', async () => {
    const c = client();
    let mehfil = await created(c, roleLayer('dholak', 'Ayesha'));
    c.setPlayerSecret('bilal-device');
    const second = await c.addLayer(mehfil.id, mehfil.version,
      roleLayer('taali', 'Bilal'));
    if (!second.ok) throw new Error('expected Bilal to be allowed');
    mehfil = second;
    c.setPlayerSecret('ayesha-device-2');
    const third = await c.addLayer(mehfil.id, mehfil.version,
      roleLayer('harmonium', 'Ayesha'));
    if (!third.ok) throw new Error('expected Ayesha again to be allowed');
    expect(third.layers).toHaveLength(3);
    expect(third.status).toBe('complete');
  });
});

describe('locked earlier layers + concurrent adds', () => {
  it('L3: adding a layer never mutates earlier layers', async () => {
    const c = client();
    const first = await created(c);
    const snapshot = structuredClone(first.layers[0]);
    c.setPlayerSecret('bilal-device');
    const second = await c.addLayer(first.id, first.version,
      roleLayer('taali', 'Bilal'));
    expect(second.ok).toBe(true);
    if (second.ok) expect(second.layers[0]).toEqual(snapshot);
    const fetched = await c.getMehfil(first.id);
    if (fetched.ok) expect(fetched.layers[0]).toEqual(snapshot);
  });

  it('L14: concurrent add — first accepted wins, second gets LAYER_TAKEN', async () => {
    const c = client();
    const first = await created(c);
    c.setPlayerSecret('bilal-device');
    const winner = await c.addLayer(first.id, first.version,
      roleLayer('taali', 'Bilal'));
    if (!winner.ok) throw new Error('setup failed');
    // Second person based their taali layer on the same stale version.
    c.setPlayerSecret('chacha-device');
    const loser = await c.addLayer(first.id, first.version,
      roleLayer('taali', 'Chacha'));
    expect(loser.ok).toBe(false);
    if (!loser.ok) expect(loser.error).toBe('LAYER_TAKEN');
    const fetched = await c.getMehfil(first.id);
    if (fetched.ok) expect(fetched.layers).toHaveLength(2);
  });

  it('L4: any area can answer any area, including the same area', async () => {
    const c = client();
    let mehfil = await created(c, roleLayer('dholak', 'Ayesha', 'Nazimabad'));
    const steps: [string, Role, string][] = [
      ['Bilal', 'taali', 'Nazimabad'],
      ['Chacha', 'harmonium', 'Lyari'],
    ];
    for (const [playerName, role, areaLabel] of steps) {
      c.setPlayerSecret(`${playerName}-device`);
      const result = await c.addLayer(mehfil.id, mehfil.version,
        roleLayer(role, playerName, areaLabel));
      if (!result.ok) throw new Error(`expected ${areaLabel} to be allowed`);
      mehfil = result;
    }
    expect(mehfil.layers.map((l) => l.areaLabel))
      .toEqual(['Nazimabad', 'Nazimabad', 'Lyari']);
  });
});

describe('example mehfil is non-destructive', () => {
  it('playing/mutating a fetched example does not change the stored example', async () => {
    const c = client();
    const example = await c.getMehfil(EXAMPLE_MEHFIL_ID);
    if (!example.ok) throw new Error('setup failed');
    expect(example.isExample).toBe(true);
    const snapshot = structuredClone(example.layers);
    example.layers.push({
      position: 4, role: 'taali', playerName: 'Intruder',
      areaLabel: 'Nowhere', events: [], createdAt: '2027-01-01',
    });
    const refetched = await c.getMehfil(EXAMPLE_MEHFIL_ID);
    if (!refetched.ok) throw new Error('setup failed');
    expect(refetched.layers).toEqual(snapshot);
  });

  it('example cannot be added to or deleted; own chain starts separate', async () => {
    const c = client();
    const add = await c.addLayer(EXAMPLE_MEHFIL_ID, 3,
      roleLayer('taali', 'Ayesha'));
    expect(add.ok).toBe(false);
    const del = await c.deleteMehfil(EXAMPLE_MEHFIL_ID, 'any-token');
    expect(del.ok).toBe(false);
    if (!del.ok) expect(del.error).toBe('NOT_FOUND');
    const own = await created(c);
    expect(own.id).not.toBe(EXAMPLE_MEHFIL_ID);
    expect(own.layers).toHaveLength(1);
    const example = await c.getMehfil(EXAMPLE_MEHFIL_ID);
    if (example.ok) expect(example.layers).toHaveLength(3);
  });
});
