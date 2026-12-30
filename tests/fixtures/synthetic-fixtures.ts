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
 * Shapes follow the assumed test-facing interface in
 * tests/support/reference-implementation.ts (decision A5); at
 * integration Head swaps in the real shared types and these
 * fixtures are adjusted to match — the cases stay the same.
 * Times are on the half-matra grid at 90 BPM (matra = 666.666…ms),
 * layer = 2 keherwa cycles = 16 matras.
 */

// INTEGRATION POINT: replace with real shared types/constants.
import {
  HALF_MATRA_MS,
  MAX_EVENTS_PER_LAYER,
  MAX_NAME_CHARS,
  ROLE_SOUNDS,
  type Chain,
  type Layer,
  type LayerEvent,
  type Role,
} from '../support/reference-implementation.ts';

const SYNTHETIC_DATE = '2027-01-01T00:00:00.000Z'; // fixed, deterministic

/** Event on the half-matra grid: index 0..31 across the 2 cycles. */
export function gridEvent(role: Role, sound: string, halfMatraIndex: number,
  rawOffsetMs = 0): LayerEvent {
  return {
    t_ms: halfMatraIndex * HALF_MATRA_MS,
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
    events: [gridEvent('dholak', 'Dha', 0)],
    ...overrides,
  };
}

// --- Valid layers, one per role -------------------------------------------

export const syntheticDholakLayer: Layer = syntheticLayer({
  playerName: 'Synthetic Player One',
  areaLabel: 'Synthetic Test Area A',
  role: 'dholak',
  // Dha on sam, Ge, Na, Dha at khali, repeated in cycle 2 (offsets vary).
  events: [
    gridEvent('dholak', 'Dha', 0, 12),
    gridEvent('dholak', 'Ge', 2, -30),
    gridEvent('dholak', 'Na', 4, 0),
    gridEvent('dholak', 'Dha', 8, 45),
    gridEvent('dholak', 'Dha', 16, -12),
    gridEvent('dholak', 'Ge', 18, 20),
    gridEvent('dholak', 'Na', 20, 0),
    gridEvent('dholak', 'Dha', 24, -45),
  ],
});

export const syntheticHarmoniumLayer: Layer = syntheticLayer({
  playerName: 'Synthetic Player Two',
  areaLabel: 'Synthetic Test Area B',
  role: 'harmonium',
  events: [
    gridEvent('harmonium', 'Sa', 0),
    gridEvent('harmonium', 'Re', 4),
    gridEvent('harmonium', 'Ga', 8),
    gridEvent('harmonium', 'Pa', 12),
    gridEvent('harmonium', 'Sa', 16),
    gridEvent('harmonium', 'Ga', 24),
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
  events: [gridEvent('dholak', 'Dha', 0)],
});

/** One hit at the last half-matra of the layer. Valid. */
export const syntheticLastHitLayer: Layer = syntheticLayer({
  events: [gridEvent('dholak', 'Na', 31)],
});

/** Dense: a hit on every half-matra (32 events). Valid. */
export const syntheticDenseLayer: Layer = syntheticLayer({
  role: 'taali',
  events: Array.from({ length: 32 }, (_, i) => gridEvent('taali', 'taali', i)),
});

/** Duplicate timestamps (two hits, same grid point). Allowed (A7). */
export const syntheticDuplicateTimestampLayer: Layer = syntheticLayer({
  events: [gridEvent('dholak', 'Dha', 0), gridEvent('dholak', 'Ge', 0)],
});

/** Maximum-size layer at the decided cap (A7). Valid at the cap. */
export const syntheticMaxEventsLayer: Layer = syntheticLayer({
  role: 'taali',
  events: Array.from({ length: MAX_EVENTS_PER_LAYER }, (_, i) =>
    gridEvent('taali', 'taali', Math.floor(i / 16))),
});

/** One event over the decided cap. Must be rejected (A7). */
export const syntheticOverCapLayer: Layer = syntheticLayer({
  role: 'taali',
  events: Array.from({ length: MAX_EVENTS_PER_LAYER + 1 }, (_, i) =>
    gridEvent('taali', 'taali', Math.floor(i / 16))),
});

/** Unsorted events. Must be rejected, not silently reordered (A7). */
export const syntheticUnsortedLayer: Layer = syntheticLayer({
  events: [gridEvent('dholak', 'Ge', 4), gridEvent('dholak', 'Dha', 0)],
});

/** Event at/after layer end. Must be rejected (A3). */
export const syntheticPastEndLayer: Layer = syntheticLayer({
  events: [gridEvent('dholak', 'Dha', 32)],
});

/** Sound that does not belong to the role. Must be rejected. */
export const syntheticWrongSoundLayer: Layer = syntheticLayer({
  role: 'dholak',
  events: [gridEvent('dholak', 'Sa', 0)],
});

// --- Name / area edge cases (all synthetic) ---------------------------------

/** Same normalized name as layer 1, different spacing/case: consecutive
 *  add must be blocked (Head same-player decision). */
export const syntheticSameNameLayer: Layer = syntheticLayer({
  playerName: '  synthetic   player ONE ',
  role: 'harmonium',
  events: [gridEvent('harmonium', 'Sa', 0)],
});

/** Different name (same device is fine): consecutive add allowed. */
export const syntheticDifferentNameLayer: Layer = syntheticLayer({
  playerName: 'Synthetic Player Two',
  role: 'harmonium',
  events: [gridEvent('harmonium', 'Sa', 0)],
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
export const syntheticRoleSounds = ROLE_SOUNDS;
