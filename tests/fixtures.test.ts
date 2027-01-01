/**
 * Synthetic-fixture checks (Worker 4) — real-module swap 2027-01-01
 * (QA batch 4). Fixtures in tests/fixtures/synthetic-fixtures.ts now
 * use real data-layer shapes (lowercase stored sounds, integer t_ms)
 * and are checked against real validateLayerInput + the real mock
 * client, so regression runs can trust them. All fixture data is
 * synthetic — never real chain/tester data.
 * Legitimate differences: elderVoiceLine is a label only (the real
 * layer has no such field; the client strips it), and HTML-like
 * names are stored verbatim with display safety from React text
 * rendering (no dangerouslySetInnerHTML anywhere in src/).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { validateLayerInput } from '../src/data/validation.ts';
import { createMockSilsilaClient } from '../src/data/mock.ts';
import {
  syntheticBlankNameLayer,
  syntheticCompleteChain,
  syntheticDenseLayer,
  syntheticDifferentNameLayer,
  syntheticDuplicateTimestampLayer,
  syntheticElderRefLayer,
  syntheticEmptyLayer,
  syntheticExampleChain,
  syntheticHtmlNameLayer,
  syntheticLastHitLayer,
  syntheticLongNameLayer,
  syntheticMaxEventsLayer,
  syntheticNoElderLayer,
  syntheticOneHitLayer,
  syntheticOverCapLayer,
  syntheticPastEndLayer,
  syntheticSameNameLayer,
  syntheticTooLongNameLayer,
  syntheticUnsortedLayer,
  syntheticUrduNameLayer,
  syntheticWrongSoundLayer,
} from './fixtures/synthetic-fixtures.ts';

describe('synthetic fixtures are labelled and valid where claimed (real modules)', () => {
  it('complete synthetic chain: 3 roles, each layer valid, no forbidden fields', () => {
    expect(syntheticCompleteChain.layers.map((l) => l.role))
      .toEqual(['dholak', 'harmonium', 'taali']);
    for (const layer of syntheticCompleteChain.layers) {
      expect(validateLayerInput(layer)).toBe(true);
      for (const key of Object.keys(layer)) {
        expect(['latitude', 'longitude', 'address', 'image', 'frame'])
          .not.toContain(key);
      }
    }
  });

  it('example chain is labelled as an example', () => {
    expect(syntheticExampleChain.isExample).toBe(true);
  });

  it('valid edge layers pass real validation', () => {
    for (const layer of [
      syntheticOneHitLayer,
      syntheticLastHitLayer,
      syntheticDenseLayer,
      syntheticDuplicateTimestampLayer,
      syntheticMaxEventsLayer,
      syntheticLongNameLayer,
      syntheticUrduNameLayer,
      syntheticHtmlNameLayer,
      syntheticNoElderLayer,
      syntheticElderRefLayer,
    ]) {
      expect(validateLayerInput(layer)).toBe(true);
    }
    expect(syntheticMaxEventsLayer.events).toHaveLength(64);
  });

  it('invalid edge layers are rejected by real validation', () => {
    for (const layer of [
      syntheticEmptyLayer,
      syntheticOverCapLayer,
      syntheticUnsortedLayer,
      syntheticPastEndLayer,
      syntheticWrongSoundLayer,
      syntheticTooLongNameLayer,
      syntheticBlankNameLayer,
    ]) {
      expect(validateLayerInput(layer)).toBe(false);
    }
    expect(syntheticOverCapLayer.events).toHaveLength(65);
  });

  it('same normalized name cannot add consecutively; different name can', async () => {
    const client = createMockSilsilaClient({
      storageKey: null, playerSecret: 'fixtures-a',
    });
    const created = await client.createMehfil(syntheticCompleteChain.layers[0]);
    if (!created.ok) throw new Error('setup failed');
    client.setPlayerSecret('fixtures-b');
    const same = await client.addLayer(
      created.id, created.version, syntheticSameNameLayer);
    expect(same.ok).toBe(false);
    if (!same.ok) expect(same.error).toBe('SAME_PLAYER');
    const different = await client.addLayer(
      created.id, created.version, syntheticDifferentNameLayer);
    expect(different.ok).toBe(true);
  });

  it('HTML-like synthetic name is stored verbatim; no raw-HTML rendering in src', async () => {
    expect(syntheticHtmlNameLayer.playerName).toContain('<script>');
    const client = createMockSilsilaClient({
      storageKey: null, playerSecret: 'fixtures-c',
    });
    const created = await client.createMehfil(syntheticHtmlNameLayer);
    if (!created.ok) throw new Error('setup failed');
    expect(created.layers[0].playerName).toBe('<script>synthetic</script>');
    const srcFiles = readdirSync('src', { recursive: true })
      .filter((f) => /\.(ts|tsx)$/.test(String(f)));
    for (const file of srcFiles) {
      expect(readFileSync(`src/${file}`, 'utf8'))
        .not.toContain('dangerouslySetInnerHTML');
    }
  });
});
