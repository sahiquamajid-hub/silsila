/**
 * Silsila backend constants — Worker 3.
 * Mirrored server-side in migrations/20261230120000_create_silsila_mehfils.sql.
 * Client checks are UX only; the RPCs re-validate everything.
 */

export const ROLES = ["dholak", "harmonium", "taali"] as const;
export type Role = (typeof ROLES)[number];


export const SOUNDS_BY_ROLE: Record<Role, readonly string[]> = {
  dholak: ["dha", "ge", "na"],
  harmonium: ["sa", "re", "ga", "pa"],
  taali: ["taali"],
};

/**
 * Suggested Karachi area labels for the picker (Head decision, final).
 * Free-text area labels are also accepted by validation: a label only,
 * never an exact location/address. UI copy must say so.
 */
export const AREA_LABELS = [
  "Clifton",
  "DHA",
  "Saddar",
  "PECHS",
  "Bahadurabad",
  "Gulshan-e-Iqbal",
  "Gulistan-e-Johar",
  "North Nazimabad",
  "Nazimabad",
  "Lyari",
  "Korangi",
  "Landhi",
  "Malir",
  "Shah Faisal",
  "Orangi",
  "Kemari",
  "Karachi se bahar",
  "Other",
] as const;

// Keherwa at 90 BPM: 8 matras per cycle, a layer is 2 cycles after count-in.
export const BPM = 90;
export const MATRAS_PER_CYCLE = 8;
export const CYCLES_PER_LAYER = 2;
export const MATRA_MS = 60_000 / BPM; // 666.666...
export const HALF_MATRA_MS = MATRA_MS / 2; // 333.333...
export const LAYER_WINDOW_MS = MATRA_MS * MATRAS_PER_CYCLE * CYCLES_PER_LAYER; // 10666.666...
export const MAX_T_MS = Math.floor(LAYER_WINDOW_MS); // 10666
export const MAX_RAW_OFFSET_MS = 167;
export const GRID_TOLERANCE_MS = 2;

export const MAX_EVENTS = 64;
export const MAX_EVENTS_BYTES = 16_384;
export const MAX_NAME_CHARS = 40;

export const ELDER_MAX_BYTES = 512 * 1024;
/** Ready-to-apply fallback if Data API body limit bites (see
 *  verification/elder-cap-fallback.md): switch client + SQL together. */
export const ELDER_FALLBACK_MAX_BYTES = 256 * 1024;
export const ELDER_MAX_DURATION_MS = 15_000;
export const ELDER_CONTENT_TYPES = [
  "audio/webm",
  "audio/mp4",
  "audio/ogg",
] as const;
export type ElderContentType = (typeof ELDER_CONTENT_TYPES)[number];
