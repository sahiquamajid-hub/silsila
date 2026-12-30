/**
 * Synthetic-fixture checks (Worker 4). Verifies the fixtures in
 * tests/fixtures/synthetic-fixtures.ts behave as labelled against
 * the reference double, so regression runs can trust them.
 * All fixture data is synthetic — never real chain/tester data.
 */
import { describe, expect, it } from 'vitest';

// INTEGRATION POINT: replace with real modules at integration.
import {
  addLayer,
  escapeForDisplay,
  findPrivacyViolations,
  validateLayerPayload,
} from './support/reference-implementation.ts';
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

describe('synthetic fixtures are labelled and valid where claimed', () => {
  it('complete synthetic chain: 3 roles, each layer valid, no privacy violations', () => {
    expect(syntheticCompleteChain.layers.map((l) => l.role))
      .toEqual(['dholak', 'harmonium', 'taali']);
    for (const layer of syntheticCompleteChain.layers) {
      expect(validateLayerPayload(layer)).toEqual([]);
      expect(findPrivacyViolations(layer)).toEqual([]);
    }
  });

  it('example chain is labelled as an example', () => {
    expect(syntheticExampleChain.isExample).toBe(true);
  });

  it('valid edge layers pass validation', () => {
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
      expect(validateLayerPayload(layer)).toEqual([]);
    }
  });

  it('invalid edge layers are rejected', () => {
    for (const layer of [
      syntheticEmptyLayer,
      syntheticOverCapLayer,
      syntheticUnsortedLayer,
      syntheticPastEndLayer,
      syntheticWrongSoundLayer,
      syntheticTooLongNameLayer,
      syntheticBlankNameLayer,
    ]) {
      expect(validateLayerPayload(layer).length).toBeGreaterThan(0);
    }
  });

  it('same normalized name cannot add consecutively; different name can', () => {
    const chain = { layers: [syntheticCompleteChain.layers[0]] };
    expect(addLayer(chain, syntheticSameNameLayer).ok).toBe(false);
    expect(addLayer(chain, syntheticDifferentNameLayer).ok).toBe(true);
  });

  it('HTML-like synthetic name is escaped for display, stored verbatim', () => {
    expect(syntheticHtmlNameLayer.playerName).toContain('<script>');
    expect(escapeForDisplay(syntheticHtmlNameLayer.playerName))
      .not.toContain('<script>');
  });
});
