// Silsila — backend validation reference fixture (Worker 2, src/audio)
// Executable form of BACKEND-VALIDATION-SPEC.md so Worker 3 can test
// against it. Reject, never silently repair. Pure functions, no I/O.

import { HALF_MATRA_MS, LAYER_MS } from "./quantizer.ts";
import type { LayerEvent, Role, Sound } from "../input/types.ts";

export interface LayerPayload {
  role: Role;
  playerName: string;
  areaLabel: string;
  events: LayerEvent[];
}

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

const ROLE_SOUNDS: Readonly<Record<Role, readonly Sound[]>> = {
  dholak: ["Dha", "Ge", "Na"],
  harmonium: ["Sa", "Re", "Ga", "Pa"],
  taali: ["taali"],
};

const LAYER_KEYS = new Set(["role", "playerName", "areaLabel", "events"]);
const EVENT_KEYS = new Set(["t_ms", "role", "sound", "raw_offset_ms"]);
const EPS = 1e-6;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function validateLayerPayload(payload: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isRecord(payload)) return { ok: false, errors: ["payload-not-object"] };
  for (const key of Object.keys(payload))
    if (!LAYER_KEYS.has(key)) errors.push(`unknown-field:${key}`);

  const role = payload.role;
  if (role !== "dholak" && role !== "harmonium" && role !== "taali")
    errors.push("invalid-role");
  for (const field of ["playerName", "areaLabel"] as const) {
    const value = payload[field];
    if (typeof value !== "string" || value.trim().length === 0)
      errors.push(`invalid-${field}`);
    else if (value.trim().length > 40) errors.push(`${field}-too-long`);
    else if (/^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/.test(value.trim()))
      errors.push(`${field}-looks-like-coordinates`);
    // Control characters in names/labels (Build 33 fuzz find).
    else if (/[\u0000-\u001f\u007f]/.test(value))
      errors.push(`invalid-${field}`);
    // Bidi override/isolate marks can spoof display order (Build 42);
    // plain Urdu/RTL text is welcome, overrides are not.
    else if (/[\u202a-\u202e\u2066-\u2069\ufeff]/.test(value))
      errors.push(`invalid-${field}`);
    // Zero-width-only names render as blank (Build 42).
    else if (value.replace(/[\u200b-\u200f\ufeff]/g, "").trim().length === 0)
      errors.push(`invalid-${field}`);
  }

  const events = payload.events;
  if (!Array.isArray(events) || events.length < 1 || events.length > 33) {
    errors.push("invalid-event-count");
    return { ok: false, errors };
  }

  const seenGrid = new Set<number>();
  let previousTMs = -Infinity;
  events.forEach((event, i) => {
    const at = `events[${i}]`;
    if (!isRecord(event)) {
      errors.push(`${at}-not-object`);
      return;
    }
    for (const key of Object.keys(event))
      if (!EVENT_KEYS.has(key)) errors.push(`${at}-unknown-field:${key}`);
    const { t_ms, role: eventRole, sound, raw_offset_ms } = event;
    if (eventRole !== role) errors.push(`${at}-role-mismatch`);
    if (
      typeof sound !== "string" ||
      (role === "dholak" || role === "harmonium" || role === "taali"
        ? !ROLE_SOUNDS[role].includes(sound as Sound)
        : true)
    )
      errors.push(`${at}-sound-not-in-role`);
    if (typeof t_ms !== "number" || !Number.isFinite(t_ms)) {
      errors.push(`${at}-t_ms-not-finite`);
    } else {
      if (t_ms < 0 || t_ms > LAYER_MS + EPS) errors.push(`${at}-t_ms-out-of-range`);
      const grid = t_ms / HALF_MATRA_MS;
      if (Math.abs(grid - Math.round(grid)) > 1e-6)
        errors.push(`${at}-t_ms-off-grid`);
      const gridIndex = Math.round(grid);
      if (seenGrid.has(gridIndex)) errors.push(`${at}-duplicate-grid`);
      seenGrid.add(gridIndex);
      if (t_ms < previousTMs) errors.push(`${at}-unsorted`);
      previousTMs = t_ms;
    }
    if (
      typeof raw_offset_ms !== "number" ||
      !Number.isFinite(raw_offset_ms) ||
      Math.abs(raw_offset_ms) > HALF_MATRA_MS / 2 + 0.01
    )
      errors.push(`${at}-raw_offset_ms-out-of-range`);
  });

  return { ok: errors.length === 0, errors };
}

/**
 * Product rules at layer-append (spec §5): missing role only, same player
 * cannot add two layers in a row, any area may answer any area.
 * `playerId` is whatever identity the product uses; no accounts invented.
 */
export function validateAppend(
  existing: readonly { role: Role; playerId: string }[],
  next: { role: Role; playerId: string },
): ValidationResult {
  const errors: string[] = [];
  if (existing.some((l) => l.role === next.role))
    errors.push("role-already-present");
  const previous = existing[existing.length - 1];
  if (previous && previous.playerId === next.playerId)
    errors.push("same-player-twice-in-a-row");
  if (existing.length >= 3) errors.push("mehfil-complete");
  return { ok: errors.length === 0, errors };
}
