// Silsila — example mehfil (Worker 2, src/audio)
// The clearly-labelled first-visitor example from the brief: three stored
// layers (dholak, harmonium, taali) that fit the keherwa, plus its tihai.
// Simple and singable, not showy. This is authored example data, not a
// recording of a real player — isExample/label say so, and the UI must
// keep that label visible wherever it is shown.

import {
  HALF_MATRA_MS,
  LAYER_MS,
  MATRA_MS,
  isValidStoredTime,
} from "./quantizer.ts";
import { checkTihai, TIHAI_SEQUENCE } from "./tihai.ts";
import { roleForSound } from "../input/types.ts";
import type { LayerEvent, Role, Sound } from "../input/types.ts";

export interface ExampleLayer {
  role: Role;
  playerName: string;
  areaLabel: string;
  /** Null: example data has no real creation moment. UI labels it example. */
  createdAt: null;
  events: LayerEvent[];
}

export interface ExampleMehfil {
  isExample: true;
  label: string;
  layers: ExampleLayer[];
  /** Tihai hits relative to its own sam (the sam after the 2 layer cycles). */
  tihai: { events: LayerEvent[] };
}

/** Build an event on a matra grid position with a plausible human offset. */
function at(
  cycle: number,
  matra: number, // 1..8
  sound: Sound,
  rawOffsetMs: number,
): LayerEvent {
  return {
    t_ms: cycle * 8 * MATRA_MS + (matra - 1) * MATRA_MS,
    role: roleForSound(sound),
    sound,
    raw_offset_ms: rawOffsetMs,
  };
}

export const EXAMPLE_MEHFIL: ExampleMehfil = {
  isExample: true,
  label: "Example mehfil",
  layers: [
    {
      role: "dholak",
      playerName: "Example — Dholak",
      areaLabel: "Example",
      createdAt: null,
      events: [
        // Cycle 1: Dha Ge Na, breathe, Na on khali, Dha Na home.
        at(0, 1, "Dha", -18),
        at(0, 2, "Ge", 24),
        at(0, 3, "Na", 9),
        at(0, 5, "Na", -27),
        at(0, 7, "Dha", 31),
        at(0, 8, "Na", -12),
        // Cycle 2: same shape, a Ge answer on matra 4.
        at(1, 1, "Dha", 14),
        at(1, 2, "Ge", -21),
        at(1, 3, "Na", 36),
        at(1, 4, "Ge", -8),
        at(1, 5, "Na", 19),
        at(1, 7, "Dha", -33),
        at(1, 8, "Na", 11),
      ],
    },
    {
      role: "harmonium",
      playerName: "Example — Harmonium",
      areaLabel: "Example",
      createdAt: null,
      events: [
        // Cycle 1: Sa up to Pa on khali, settle back.
        at(0, 1, "Sa", 22),
        at(0, 3, "Ga", -15),
        at(0, 5, "Pa", 28),
        at(0, 7, "Ga", -24),
        // Cycle 2: Sa Re Ga, home to Sa for the tihai.
        at(1, 1, "Sa", -10),
        at(1, 2, "Re", 17),
        at(1, 3, "Ga", -29),
        at(1, 5, "Sa", 13),
      ],
    },
    {
      role: "taali",
      playerName: "Example — Taali",
      areaLabel: "Example",
      createdAt: null,
      events: [
        // Sam and khali, both cycles. The heartbeat everyone can join.
        at(0, 1, "taali", 8),
        at(0, 5, "taali", -19),
        at(1, 1, "taali", -14),
        at(1, 5, "taali", 26),
      ],
    },
  ],
  tihai: {
    // Dha Ge Na x3, one hit per matra from sam; ninth Na on the next sam
    // (t_ms = one cycle). Offsets small and human; final hit near sam.
    events: TIHAI_SEQUENCE.map((sound, i) => ({
      t_ms: i * MATRA_MS,
      role: "dholak" as const,
      sound,
      raw_offset_ms: [-16, 21, 7, -25, 18, -9, 29, -13, 12][i],
    })),
  },
};

/**
 * Validate the example against the quantizer/schema rules.
 * Returns a list of issues; empty means valid. Used by tests, and safe to
 * run at app start in dev so a hand-edit can't silently break the example.
 */
export function validateExampleMehfil(
  mehfil: ExampleMehfil = EXAMPLE_MEHFIL,
): string[] {
  const issues: string[] = [];
  if (!mehfil.isExample || !mehfil.label) issues.push("example must be labelled");
  const roles = mehfil.layers.map((l) => l.role);
  for (const role of ["dholak", "harmonium", "taali"] as Role[]) {
    if (!roles.includes(role)) issues.push(`missing ${role} layer`);
  }

  for (const layer of mehfil.layers) {
    if (!layer.playerName || !layer.areaLabel)
      issues.push(`${layer.role} layer missing playerName/areaLabel`);
    const seenGrid = new Set<number>();
    for (const event of layer.events) {
      if (event.role !== layer.role)
        issues.push(`${layer.role} layer holds ${event.role} event`);
      if (roleForSound(event.sound) !== event.role)
        issues.push(`${event.sound} does not belong to role ${event.role}`);
      if (!isValidStoredTime(event.t_ms))
        issues.push(`${event.sound} t_ms ${event.t_ms} outside layer range`);
      const grid = event.t_ms / HALF_MATRA_MS;
      if (Math.abs(grid - Math.round(grid)) > 1e-6)
        issues.push(`${event.sound} t_ms ${event.t_ms} off half-matra grid`);
      if (Math.abs(event.raw_offset_ms) > HALF_MATRA_MS / 2)
        issues.push(`${event.sound} raw_offset_ms implausible: ${event.raw_offset_ms}`);
      if (seenGrid.has(event.t_ms))
        issues.push(`${layer.role} duplicate grid position ${event.t_ms}`);
      seenGrid.add(event.t_ms);
    }
    const sorted = [...layer.events].sort((a, b) => a.t_ms - b.t_ms);
    if (JSON.stringify(sorted) !== JSON.stringify(layer.events))
      issues.push(`${layer.role} events not sorted by t_ms`);
  }

  // Tihai: sequence, spacing, completion under Head's rule.
  const tihaiHits = mehfil.tihai.events.map((e) => ({
    sound: e.sound,
    t_ms: e.t_ms + e.raw_offset_ms, // raw time, as played
  }));
  if (mehfil.tihai.events.length !== 9) issues.push("tihai must have 9 hits");
  mehfil.tihai.events.forEach((event, i) => {
    if (event.sound !== TIHAI_SEQUENCE[i])
      issues.push(`tihai hit ${i} is ${event.sound}, expected ${TIHAI_SEQUENCE[i]}`);
  });
  const result = checkTihai(tihaiHits, 0);
  if (!result.complete) issues.push("example tihai does not complete");
  if (!result.finalOnSam) issues.push("example tihai final hit not on sam");

  if (LAYER_MS <= 0) issues.push("layer duration invalid");
  return issues;
}
