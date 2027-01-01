/**
 * SYNTHETIC TEST FIXTURES ONLY — Worker 4, for regression testing.
 *
 * Every name, area, timestamp and event pattern below is invented
 * test data. This is NOT a real chain, NOT real tester data, and
 * must never be presented as either (article, demo, screenshots,
 * proof-gap evidence). Names carry a "Synthetic" marker and areas
 * are labelled test areas so a fixture can never be mistaken for a
 * real participant, even out of context.
 *
 * Real-module swap 2027-01-01 (QA batch 4): shapes follow the real
 * data layer (src/data/types.ts LayerInput + createdAt label);
 * stored sounds are lowercase, taali exact; t_ms is the stored
 * integer grid time (rounded half-matra, closing point clamped by
 * the data layer to 10666 — index 32 here is 10667, past-end).
 */

import {
  HALF_MATRA_MS,
  MAX_EVENTS,
  MAX_NAME_CHARS,
  SOUNDS_BY_ROLE,
  type Role,
} from '../../src/data/constants.ts';
import type { LayerEvent, LayerInput } from '../../src/data/types.ts';

export type { LayerEvent, Role };

/** Stored-layer fixture shape: real LayerInput plus label fields the
 *  data layer itself assigns/strips (createdAt, elder reference). */
export interface Layer extends LayerInput {
  createdAt: string;
  elderVoiceLine?: string | null;
  [internal: string]: unknown;
}

export interface Chain {
  layers: Layer[];
  isExample?: boolean;
}

const SYNTHETIC_DATE = '2027-01-01T00:00:00.000Z'; // fixed, deterministic

/** Event on the half-matra grid: index 0..31 across the 2 cycles. */
export function gridEvent(role: Role, sound: string, halfMatraIndex: number,
  rawOffsetMs = 0): LayerEvent {
  return {
    t_ms: Math.round(halfMatraIndex * HALF_MATRA_MS),
    role,
    sound,
    raw_offset_ms: rawOffsetMs,
  };
}

export function syntheticLayer(overrides: Partial<Layer> = {}): Layer {
  return {
    playerName: 'Synthetic Player One',
    areaLabel: 'Synthetic Test Area A',
    createdAt: SYNTHETIC_DATE,
    role: 'dholak',
    events: [gridEvent('dholak', 'dha', 0)],
    ...overrides,
  };
}

// --- Valid layers, one per role -------------------------------------------

export const syntheticDholakLayer: Layer = syntheticLayer({
  playerName: 'Synthetic Player One',
  areaLabel: 'Synthetic Test Area A',
  role: 'dholak',
  // dha on sam, ge, na, dha at khali, repeated in cycle 2 (offsets vary).
  events: [
    gridEvent('dholak', 'dha', 0, 12),
    gridEvent('dholak', 'ge', 2, -30),
    gridEvent('dholak', 'na', 4, 0),
    gridEvent('dholak', 'dha', 8, 45),
    gridEvent('dholak', 'dha', 16, -12),
    gridEvent('dholak', 'ge', 18, 20),
    gridEvent('dholak', 'na', 20, 0),
    gridEvent('dholak', 'dha', 24, -45),
  ],
});

export const syntheticHarmoniumLayer: Layer = syntheticLayer({
  playerName: 'Synthetic Player Two',
  areaLabel: 'Synthetic Test Area B',
  role: 'harmonium',
  events: [
    gridEvent('harmonium', 'sa', 0),
    gridEvent('harmonium', 're', 4),
    gridEvent('harmonium', 'ga', 8),
    gridEvent('harmonium', 'pa', 12),
    gridEvent('harmonium', 'sa', 16),
    gridEvent('harmonium', 'ga', 24),
  ],
});

export const syntheticTaaliLayer: Layer = syntheticLayer({
  playerName: 'Synthetic Player Three',
  // Same area as layer 1 on purpose: any area may answer any area.
  areaLabel: 'Synthetic Test Area A',
  role: 'taali',
  // Taali sound is exactly "taali" (Head decision).
  events: [0, 4, 8, 12, 16, 20, 24, 28].map((i) => gridEvent('taali', 'taali', i)),
});

/** Complete synthetic 3-layer chain. NOT a real chain. Tihai storage
 * shape is PENDING (D34) - no tihai field is invented here until
 * Worker 2/3 contracts / shared types v1 confirm the real shape. */
export const syntheticCompleteChain: Chain = {
  layers: [syntheticDholakLayer, syntheticHarmoniumLayer, syntheticTaaliLayer],
};

/** Labelled example-mehfil shape. Synthetic; must stay labelled. */
export const syntheticExampleChain: Chain = {
  isExample: true,
  layers: [syntheticDholakLayer, syntheticHarmoniumLayer, syntheticTaaliLayer],
};

// --- Edge-case layers -------------------------------------------------------

/** Empty layer: must be rejected ("play something first", Head decision). */
export const syntheticEmptyLayer: Layer = syntheticLayer({ events: [] });

/** Exactly one hit, on sam. Valid. */
export const syntheticOneHitLayer: Layer = syntheticLayer({
  events: [gridEvent('dholak', 'dha', 0)],
});

/** One hit at the last half-matra of the layer. Valid. */
export const syntheticLastHitLayer: Layer = syntheticLayer({
  events: [gridEvent('dholak', 'na', 31)],
});

/** Dense: a hit on every half-matra (32 events). Valid. */
export const syntheticDenseLayer: Layer = syntheticLayer({
  role: 'taali',
  events: Array.from({ length: 32 }, (_, i) => gridEvent('taali', 'taali', i)),
});

/** Duplicate timestamps (two hits, same grid point). Allowed (A7). */
export const syntheticDuplicateTimestampLayer: Layer = syntheticLayer({
  events: [gridEvent('dholak', 'dha', 0), gridEvent('dholak', 'ge', 0)],
});

/** Maximum-size layer at the decided cap (A7). Valid at the cap. */
export const syntheticMaxEventsLayer: Layer = syntheticLayer({
  role: 'dholak',
  events: Array.from({ length: MAX_EVENTS / 2 }, (_, i) => [
    gridEvent('dholak', 'dha', i),
    gridEvent('dholak', 'ge', i),
  ]).flat(),
});

/** One event over the decided cap. Must be rejected (A7). */
export const syntheticOverCapLayer: Layer = syntheticLayer({
  role: 'dholak',
  events: [
    ...syntheticMaxEventsLayer.events,
    gridEvent('dholak', 'na', 31),
  ],
});

/** Unsorted events. Must be rejected, not silently reordered (A7). */
export const syntheticUnsortedLayer: Layer = syntheticLayer({
  events: [gridEvent('dholak', 'ge', 4), gridEvent('dholak', 'dha', 0)],
});

/** Event at/after layer end. Must be rejected (A3). */
export const syntheticPastEndLayer: Layer = syntheticLayer({
  events: [gridEvent('dholak', 'dha', 32)],
});

/** Sound that does not belong to the role. Must be rejected. */
export const syntheticWrongSoundLayer: Layer = syntheticLayer({
  role: 'dholak',
  events: [gridEvent('dholak', 'sa', 0)],
});

// --- Name / area edge cases (all synthetic) ---------------------------------

/** Same normalized name as layer 1, different spacing/case: consecutive
 *  add must be blocked (Head same-player decision). */
export const syntheticSameNameLayer: Layer = syntheticLayer({
  playerName: '  synthetic   player ONE ',
  role: 'harmonium',
  events: [gridEvent('harmonium', 'sa', 0)],
});

/** Different name (same device is fine): consecutive add allowed. */
export const syntheticDifferentNameLayer: Layer = syntheticLayer({
  playerName: 'Synthetic Player Two',
  role: 'harmonium',
  events: [gridEvent('harmonium', 'sa', 0)],
});

/** Name exactly at the decided cap (A6). Valid. */
export const syntheticLongNameLayer: Layer = syntheticLayer({
  playerName: 'S'.repeat(MAX_NAME_CHARS),
});

/** Name one char over the decided cap (A6). Must be rejected. */
export const syntheticTooLongNameLayer: Layer = syntheticLayer({
  playerName: 'S'.repeat(MAX_NAME_CHARS + 1),
});

/** Spaces-only name. Must be rejected (A6). */
export const syntheticBlankNameLayer: Layer = syntheticLayer({
  playerName: '   ',
});

/** Urdu-script synthetic name: stored verbatim, displayed as-is. */
export const syntheticUrduNameLayer: Layer = syntheticLayer({
  playerName: 'مصنوعی کھلاڑی',
  areaLabel: 'مصنوعی علاقہ',
});

/** HTML-like synthetic name: stored verbatim as data, escaped at
 *  display, never executed (A6). */
export const syntheticHtmlNameLayer: Layer = syntheticLayer({
  playerName: '<script>synthetic</script>',
});

// --- Elder voice line ---------------------------------------------------------
// Only the elder voice line is an audio file; backend cap max 15
// seconds / 512 KB, types webm/mp4/ogg (A8). Fixtures carry a
// reference-or-null only — no audio
// data, and never a synthetic voice presented as a real elder.

export const syntheticNoElderLayer: Layer = syntheticLayer({
  elderVoiceLine: null,
});

export const syntheticElderRefLayer: Layer = syntheticLayer({
  elderVoiceLine: 'synthetic-elder-ref-not-a-real-recording',
});

/** Every role's allowed sounds, for table-driven checks. */
export const syntheticRoleSounds = SOUNDS_BY_ROLE;
