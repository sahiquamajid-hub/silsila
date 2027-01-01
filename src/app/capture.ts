import { MS_PER_MATRA, ROLE_SOUNDS, type Layer, type LayerEvent, type Role, type Sound } from "./types-proposed";

/**
 * Capture ownership (integration contract, clarified v14):
 * - Tap mode: App/UI records hits during the record pass — guaranteed,
 *   even if the audio adapter captures nothing.
 * - Camera/gesture mode: Worker 2 records hits and returns them from
 *   capturedEvents(). Non-empty adapter events are authoritative.
 * Layer = 2 cycles after the 4-beat count-in: t_ms in [0, 16 matras).
 */

export const LAYER_MS = MS_PER_MATRA * 16;

/** Quantize a raw hit time to the nearest half matra; keep signed raw offset. */
export function quantizeHit(rawMs: number, role: Role, sound: Sound): LayerEvent | null {
  if (!Number.isFinite(rawMs) || rawMs < 0 || rawMs >= LAYER_MS) return null;
  if (!ROLE_SOUNDS[role].includes(sound)) return null;
  const half = MS_PER_MATRA / 2;
  const quantized = Math.min(Math.round(rawMs / half) * half, LAYER_MS - half);
  return {
    t_ms: Math.round(quantized),
    role,
    sound,
    raw_offset_ms: Math.round(rawMs - quantized),
  };
}

/** Drop invalid/out-of-range/wrong-role events; sort by time. Never throws. */
export function sanitizeEvents(events: unknown, role: Role): LayerEvent[] {
  if (!Array.isArray(events)) return [];
  const out: LayerEvent[] = [];
  for (const e of events as Partial<LayerEvent>[]) {
    if (!e || typeof e.t_ms !== "number" || typeof e.sound !== "string") continue;
    const q = quantizeHit(e.t_ms, role, e.sound as Sound);
    if (!q) continue;
    // Preserve a sane adapter-supplied raw offset when present.
    if (typeof e.raw_offset_ms === "number" && Number.isFinite(e.raw_offset_ms)) {
      q.raw_offset_ms = Math.round(e.raw_offset_ms);
    }
    out.push(q);
  }
  return out.sort((a, b) => a.t_ms - b.t_ms);
}

/** Adapter (gesture) events win when present; otherwise the UI tap take. */
export function resolveTakeEvents(adapterEvents: unknown, tapEvents: LayerEvent[], role: Role): LayerEvent[] {
  const fromAdapter = sanitizeEvents(adapterEvents, role);
  return fromAdapter.length > 0 ? fromAdapter : sanitizeEvents(tapEvents, role);
}

/**
 * Append-only layer merge: earlier layers are locked.
 * Rejects a duplicate role, a fourth layer, and the same player twice in a row.
 */
export function appendLayerLocked(layers: Layer[], layer: Layer): Layer[] {
  if (layers.length >= 3) throw new Error("mehfil already complete");
  if (layers.some((l) => l.role === layer.role)) throw new Error("role already locked");
  const last = layers[layers.length - 1];
  if (last && last.playerName.trim().toLowerCase() === layer.playerName.trim().toLowerCase()) {
    throw new Error("same player cannot add two layers in a row");
  }
  return [...layers, { ...layer, events: sanitizeEvents(layer.events, layer.role) }];
}
