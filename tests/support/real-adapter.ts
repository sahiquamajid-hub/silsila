/**
 * INTEGRATION-ONLY adapter (Worker 4). Not run against the double.
 * Maps real integrated-app exports (Head-supplied signatures) to the
 * names/shapes the QA suite asserts, so assertions stay unchanged.
 * Assumed layout: tests/ at app root, real code under src/.
 * Head adjusts the relative prefix at integration if needed;
 * export names below are Head-supplied verbatim, not invented.
 */
export {
  BPM, MATRA_MS, HALF_MATRA_MS, CYCLE_MS, LAYER_MS,
  COUNT_IN_MATRAS, COUNT_IN_MS, isValidStoredTime,
} from '../../src/audio/quantizer.ts';
import { quantize, toLayerEvent } from '../../src/audio/quantizer.ts';
export { THEKA, THEKA_GROOVE } from '../../src/audio/clock.ts';
export {
  TIHAI_SEQUENCE, TIHAI_SPACING_MS, tihaiExpected, checkTihai,
} from '../../src/audio/tihai.ts';
export {
  buildPlaybackSchedule, panForLayer, type ScheduledHit,
} from '../../src/audio/schedule.ts';
export { validateLayerPayload, validateAppend } from '../../src/audio/validator.ts';
export type {
  LayerEvent, LayerInput, MehfilLayer, Mehfil, SilsilaError,
} from '../../src/data/types.ts';
export {
  normalizeName, validateText, validateEvents, validateLayerInput,
  validateElderInput, isOnHalfMatraGrid,
} from '../../src/data/validation.ts';
export {
  ROLES, SOUNDS_BY_ROLE, AREA_LABELS, MAX_EVENTS, MAX_NAME_CHARS,
  ELDER_MAX_BYTES, ELDER_MAX_DURATION_MS, ELDER_CONTENT_TYPES,
} from '../../src/data/constants.ts';

/** quantizeHit: real quantize returns Quantized | null.
 *  Suite asserts non-null inside [0, LAYER_MS); null outside is
 *  the D25 rejection signal. Adapter preserves both. */
export const quantizeHit = quantize;
export { toLayerEvent };
/** D29 decided cap. */
export const MAX_EVENTS_PER_LAYER = 64;

/**
 * D23 stored shape, stated plainly: audio quantize produces float
 * grid t_ms; data buildEvent produces integer grid t_ms with integer
 * raw_offset_ms clamped -167..167. validateEvents accepts integer
 * t_ms 0..10666. Closing-sam grid 32 rounds to integer 10667, which
 * is above MAX_T_MS 10666 — Head to confirm whether closing-sam is
 * stored at all or exempt; Worker 4 does not invent the resolution.
 */

/**
 * BUG-003 case mapping, explicit: stored SOUNDS_BY_ROLE values are
 * lowercase (dha/ge/na, sa/re/ga/pa, taali); TIHAI_SEQUENCE is
 * Dha/Ge/Na. Adapter consumers must lower-case tihai sounds before
 * comparing with stored events until Head confirms real-path case
 * handling. Impact UNVERIFIED.
 */
