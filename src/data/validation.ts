/**
 * Client-side mirror of the SQL validation in
 * migrations/20261230120000_create_silsila_mehfils.sql.
 * UX only — the RPCs are the authority and re-validate everything.
 */
import {
  ELDER_CONTENT_TYPES,
  ELDER_MAX_BYTES,
  ELDER_MAX_DURATION_MS,
  GRID_TOLERANCE_MS,
  HALF_MATRA_MS,
  MAX_EVENTS,
  MAX_EVENTS_BYTES,
  MAX_NAME_CHARS,
  MAX_RAW_OFFSET_MS,
  MAX_T_MS,
  ROLES,
  SOUNDS_BY_ROLE,
} from "./constants.ts";
import type {
  ElderContentType,
  ElderInput,
  LayerEvent,
  LayerInput,
  Role,
} from "./types.ts";

export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

export function validateText(value: string): boolean {
  // Runtime guard: untrusted/corrupt payloads must reject, never throw
  // (QA batch 4 real-module swap found TypeErrors on malformed types).
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if ([...trimmed].length < 1 || [...trimmed].length > MAX_NAME_CHARS) {
    return false;
  }
  for (const ch of trimmed) {
    const code = ch.codePointAt(0) ?? 0;
    if (
      code < 32 ||
      code === 127 ||
      code === 0xfeff || // BOM / zero-width no-break space
      (code >= 8234 && code <= 8238) || // bidi overrides
      (code >= 8294 && code <= 8297) // bidi isolates
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Nearest half-matra grid point for a raw time in the layer window.
 * Clamped to the window: the final grid point is 10666.7 ms, which rounds
 * to 10667 and would fail the server t_ms <= 10666 check, so it clamps to
 * 10666 (within the server's ±2 ms grid tolerance).
 */
export function quantizeToHalfMatra(tMs: number): number {
  const grid = Math.round(Math.round(tMs / HALF_MATRA_MS) * HALF_MATRA_MS);
  return Math.min(Math.max(grid, 0), MAX_T_MS);
}

/**
 * Build a stored event from a raw played time: quantized t_ms plus the
 * raw offset, clamped to the server-accepted ±167 ms.
 */
export function buildEvent(
  role: Role,
  sound: string,
  rawTMs: number,
): LayerEvent {
  const t_ms = quantizeToHalfMatra(rawTMs);
  const raw_offset_ms = Math.max(
    -MAX_RAW_OFFSET_MS,
    Math.min(MAX_RAW_OFFSET_MS, Math.round(rawTMs - t_ms)),
  );
  return { t_ms, role, sound, raw_offset_ms };
}

/**
 * MediaRecorder mimeTypes carry codecs, e.g. "audio/webm;codecs=opus".
 * Normalise to the bare type the server allowlist accepts.
 */
export function normalizeElderContentType(
  mimeType: string,
): ElderContentType | null {
  const bare = mimeType.split(";")[0].trim().toLowerCase();
  return (ELDER_CONTENT_TYPES as readonly string[]).includes(bare)
    ? (bare as ElderContentType)
    : null;
}

export function isOnHalfMatraGrid(tMs: number): boolean {
  const grid = Math.round(tMs / HALF_MATRA_MS) * HALF_MATRA_MS;
  return Math.abs(tMs - grid) <= GRID_TOLERANCE_MS;
}

export function validateEvents(
  role: LayerInput["role"],
  events: LayerEvent[],
): boolean {
  if (!Array.isArray(events) || events.length < 1 || events.length > MAX_EVENTS) {
    return false;
  }
  if (new TextEncoder().encode(JSON.stringify(events)).length > MAX_EVENTS_BYTES) {
    return false;
  }
  const sounds = SOUNDS_BY_ROLE[role];
  const seen = new Set<string>();
  let prevT = -1;
  for (const event of events) {
    if (!event || typeof event !== "object" || Array.isArray(event)) {
      return false;
    }
    if (Object.keys(event).sort().join(",") !== "raw_offset_ms,role,sound,t_ms") {
      return false;
    }
    if (event.role !== role || !sounds.includes(event.sound)) return false;
    if (!Number.isInteger(event.t_ms) || !Number.isInteger(event.raw_offset_ms)) {
      return false;
    }
    if (event.t_ms < 0 || event.t_ms > MAX_T_MS) return false;
    if (Math.abs(event.raw_offset_ms) > MAX_RAW_OFFSET_MS) return false;
    if (!isOnHalfMatraGrid(event.t_ms)) return false;
    if (event.t_ms < prevT) return false;
    prevT = event.t_ms;
    const key = `${event.t_ms}:${event.sound}`;
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

export function validateLayerInput(input: LayerInput): boolean {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return false;
  }
  return (
    (ROLES as readonly string[]).includes(input.role) &&
    validateText(input.playerName) &&
    // Suggested labels are in AREA_LABELS; reasonable free-text labels are
    // also accepted (1-40 chars, no control/bidi chars). Label only,
    // never exact location.
    validateText(input.areaLabel) &&
    validateEvents(input.role, input.events)
  );
}

const MAGIC: Record<string, (bytes: Uint8Array) => boolean> = {
  "audio/webm": (b) =>
    b.length >= 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3,
  "audio/ogg": (b) =>
    b.length >= 4 && String.fromCharCode(...b.slice(0, 4)) === "OggS",
  "audio/mp4": (b) =>
    b.length >= 8 && String.fromCharCode(...b.slice(4, 8)) === "ftyp",
};

export async function validateElderInput(
  elder: ElderInput,
  maxBytes: number = ELDER_MAX_BYTES,
): Promise<boolean> {
  // Match the SQL authority: lower(btrim(split_part(type, ';', 1))).
  // MediaRecorder commonly reports e.g. "audio/webm;codecs=opus".
  const bareType = elder.contentType.split(";")[0].trim().toLowerCase();
  if (!(ELDER_CONTENT_TYPES as readonly string[]).includes(bareType)) {
    return false;
  }
  if (elder.audio.size < 1 || elder.audio.size > maxBytes) return false;
  if (
    !Number.isInteger(elder.durationMs) ||
    elder.durationMs < 1 ||
    elder.durationMs > ELDER_MAX_DURATION_MS
  ) {
    return false;
  }
  const head = new Uint8Array(await elder.audio.slice(0, 12).arrayBuffer());
  return MAGIC[bareType](head);
}
