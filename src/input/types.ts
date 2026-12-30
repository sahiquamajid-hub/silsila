// Silsila — Worker 2 local mirror of shared types.
// Head's ruling (2026-12-30): canonical types live in src/shared/types.ts,
// owned by Head. Until the scaffold exists, Worker 2 mirrors them locally;
// at integration, replace imports of this file with src/shared/types.ts and
// delete this mirror. Do not diverge from Head's schema here.

export type Role = "dholak" | "harmonium" | "taali";

export type DholakSound = "Dha" | "Ge" | "Na";
export type HarmoniumSound = "Sa" | "Re" | "Ga" | "Pa";
export type Sound = DholakSound | HarmoniumSound | "taali";

/** Theka-only bols. Players never trigger these; the backing theka plays them. */
export type ThekaBol = DholakSound | "Ti" | "Ka" | "Dhi";

export interface GestureEvent {
  role: Role;
  sound: Sound;
  /**
   * Capture time on the performance.now() timebase, latency-corrected.
   * Camera: the video frame's timestamp, not when inference finished.
   * Tap: pointerdown / keydown event timeStamp.
   */
  capturedAtMs: number;
  source: "camera" | "tap";
  /** 0..1 strike strength if known. Coach/debug only; never stored. */
  velocity?: number;
}

/**
 * Stored layer event (Head's schema + ruled semantics):
 * - t_ms is the QUANTIZED time relative to layer sam, 0..10666.67 inclusive.
 *   Grid 32 (t_ms = layer duration) is a hit on the closing sam; playback
 *   lands it on the boundary sam. It is NOT wrapped to 0 in storage.
 * - raw_offset_ms = raw - quantized, so raw = t_ms + raw_offset_ms exactly.
 */
export interface LayerEvent {
  t_ms: number;
  role: Role;
  sound: Sound;
  raw_offset_ms: number;
}

export function roleForSound(sound: Sound): Role {
  if (sound === "taali") return "taali";
  if (sound === "Sa" || sound === "Re" || sound === "Ga" || sound === "Pa") return "harmonium";
  return "dholak";
}
