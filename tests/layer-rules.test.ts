import { describe, expect, it } from 'vitest';
// INTEGRATION POINT: replace this import with the real layer/chain modules.
import {
  addLayer,
  normalizePlayerName,
  playExample,
  startOwnChainFromExample,
  type Chain,
  type Layer,
} from './support/reference-implementation.ts';

function layer(overrides: Partial<Layer> = {}): Layer {
  return {
    playerName: 'Ayesha',
    areaLabel: 'Nazimabad',
    createdAt: '2026-12-30T00:00:00.000Z',
    role: 'dholak',
    events: [{ t_ms: 0, role: 'dholak', sound: 'Dha', raw_offset_ms: 12 }],
    ...overrides,
  };
}

describe('layer rules', () => {
  it('accepts a valid first layer', () => {
    const result = addLayer({ layers: [] }, layer());
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.chain.layers).toHaveLength(1);
  });

  it('Q15: empty layer cannot be saved/shared', () => {
    const result = addLayer({ layers: [] }, layer({ events: [] }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain('empty');
  });

  it('role sound sets are enforced, taali is exactly "taali"', () => {
    expect(addLayer({ layers: [] }, layer({
      role: 'taali',
      events: [{ t_ms: 0, role: 'taali', sound: 'taali', raw_offset_ms: 0 }],
    })).ok).toBe(true);
    expect(addLayer({ layers: [] }, layer({
      role: 'taali',
      events: [{ t_ms: 0, role: 'taali', sound: 'clap', raw_offset_ms: 0 }],
    })).ok).toBe(false);
    expect(addLayer({ layers: [] }, layer({
      events: [{ t_ms: 0, role: 'dholak', sound: 'Sa', raw_offset_ms: 0 }],
    })).ok).toBe(false);
    expect(addLayer({ layers: [] }, layer({
      role: 'harmonium',
      events: [{ t_ms: 0, role: 'harmonium', sound: 'Pa', raw_offset_ms: 0 }],
    })).ok).toBe(true);
  });

  it('single role per layer: mixed-role events are rejected', () => {
    const result = addLayer({ layers: [] }, layer({
      events: [
        { t_ms: 0, role: 'dholak', sound: 'Dha', raw_offset_ms: 0 },
        { t_ms: 666, role: 'taali', sound: 'taali', raw_offset_ms: 0 },
      ],
    }));
    expect(result.ok).toBe(false);
  });
});

describe('same-player rule (best-effort, by normalized playerName)', () => {
  it('L1: same normalized name cannot add twice in a row', () => {
    const first = addLayer({ layers: [] }, layer());
    if (!first.ok) throw new Error('setup failed');
    const second = addLayer(first.chain, layer({ playerName: '  ayesha ' }));
    expect(second.ok).toBe(false);
    expect(normalizePlayerName('  Ayesha  Khan ')).toBe('ayesha khan');
  });

  it('L1: different name on the same device CAN add (shared family phone)', () => {
    const first = addLayer({ layers: [] }, layer());
    if (!first.ok) throw new Error('setup failed');
    const second = addLayer(first.chain, layer({
      playerName: 'Bilal',
      role: 'taali',
      events: [{ t_ms: 0, role: 'taali', sound: 'taali', raw_offset_ms: 0 }],
    }));
    expect(second.ok).toBe(true);
  });

  it('L2: A -> B -> A is allowed', () => {
    let chain: Chain = { layers: [] };
    for (const name of ['Ayesha', 'Bilal', 'Ayesha']) {
      const result = addLayer(chain, layer({ playerName: name }));
      if (!result.ok) throw new Error(`expected ${name} to be allowed`);
      chain = result.chain;
    }
    expect(chain.layers).toHaveLength(3);
  });
});

describe('locked earlier layers + concurrent adds', () => {
  it('L3: adding a layer never mutates earlier layers or the input chain', () => {
    const first = addLayer({ layers: [] }, layer());
    if (!first.ok) throw new Error('setup failed');
    const snapshot = structuredClone(first.chain);
    const second = addLayer(first.chain, layer({ playerName: 'Bilal' }));
    expect(second.ok).toBe(true);
    expect(first.chain).toEqual(snapshot);
    if (second.ok) expect(second.chain.layers[0]).toEqual(snapshot.layers[0]);
  });

  it('L14: concurrent add — first accepted wins, second gets a clear rejection', () => {
    const base: Chain = { layers: [] };
    const first = addLayer(base, layer({ playerName: 'Ayesha' }), 0);
    if (!first.ok) throw new Error('setup failed');
    // Second person based their layer on the same stale count (0).
    const second = addLayer(first.chain, layer({ playerName: 'Bilal' }), 0);
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.reason).toContain('already taken');
    expect(first.chain.layers).toHaveLength(1);
  });

  it('L4: any area can answer any area, including the same area', () => {
    let chain: Chain = { layers: [] };
    const areas: [string, string][] = [
      ['Ayesha', 'Nazimabad'],
      ['Bilal', 'Nazimabad'],
      ['Chacha', 'Lyari'],
    ];
    for (const [playerName, areaLabel] of areas) {
      const result = addLayer(chain, layer({ playerName, areaLabel }));
      if (!result.ok) throw new Error(`expected ${areaLabel} to be allowed`);
      chain = result.chain;
    }
    expect(chain.layers.map((l) => l.areaLabel)).toEqual(['Nazimabad', 'Nazimabad', 'Lyari']);
  });
});

describe('example mehfil is non-destructive', () => {
  const example: Chain = {
    isExample: true,
    layers: [layer({ playerName: 'Example' })],
  };

  it('playing the example does not mutate it', () => {
    const snapshot = structuredClone(example);
    const played = playExample(example);
    played.layers.push(layer({ playerName: 'Intruder' }));
    expect(example).toEqual(snapshot);
  });

  it('starting your own chain from the example leaves it untouched', () => {
    const snapshot = structuredClone(example);
    const own = startOwnChainFromExample(example);
    expect(own.layers).toHaveLength(0);
    expect(example).toEqual(snapshot);
  });
});
