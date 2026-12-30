/**
 * Bundled example mehfil data — frontend fallback if the backend is
 * paused (Basic idle pause), so a judge always gets the example.
 * MUST match migrations/20261230120100_seed_example_mehfil.sql exactly:
 * same events, route Saddar -> Lyari -> North Nazimabad, same labelling.
 * verification/contract-audit.mjs checks the agreement mechanically.
 */
import { EXAMPLE_MEHFIL_ID } from "./example.ts";
import { withHumanMessage } from "./messages.ts";
import type { Mehfil } from "./types.ts";

export const EXAMPLE_MEHFIL: Mehfil = withHumanMessage({
  ok: true,
  id: EXAMPLE_MEHFIL_ID,
  status: "complete",
  version: 3,
  isExample: true,
  missingRoles: [],
  elder: null,
  createdAt: new Date(0).toISOString(),
  layers: [
    {
      position: 1,
      role: "dholak",
      playerName: "Misaal — Dholak (Example)",
      areaLabel: "Saddar",
      createdAt: new Date(0).toISOString(),
      events: [{"t_ms": 0, "role": "dholak", "sound": "dha", "raw_offset_ms": 0}, {"t_ms": 667, "role": "dholak", "sound": "ge", "raw_offset_ms": 0}, {"t_ms": 1333, "role": "dholak", "sound": "na", "raw_offset_ms": 0}, {"t_ms": 2667, "role": "dholak", "sound": "na", "raw_offset_ms": 0}, {"t_ms": 3333, "role": "dholak", "sound": "dha", "raw_offset_ms": 0}, {"t_ms": 4000, "role": "dholak", "sound": "ge", "raw_offset_ms": 0}, {"t_ms": 5333, "role": "dholak", "sound": "dha", "raw_offset_ms": 0}, {"t_ms": 6000, "role": "dholak", "sound": "ge", "raw_offset_ms": 0}, {"t_ms": 6667, "role": "dholak", "sound": "na", "raw_offset_ms": 0}, {"t_ms": 8000, "role": "dholak", "sound": "na", "raw_offset_ms": 0}, {"t_ms": 8667, "role": "dholak", "sound": "dha", "raw_offset_ms": 0}, {"t_ms": 9333, "role": "dholak", "sound": "ge", "raw_offset_ms": 0}],
    },
    {
      position: 2,
      role: "harmonium",
      playerName: "Misaal — Harmonium (Example)",
      areaLabel: "Lyari",
      createdAt: new Date(0).toISOString(),
      events: [{"t_ms": 0, "role": "harmonium", "sound": "sa", "raw_offset_ms": 0}, {"t_ms": 1333, "role": "harmonium", "sound": "re", "raw_offset_ms": 0}, {"t_ms": 2667, "role": "harmonium", "sound": "ga", "raw_offset_ms": 0}, {"t_ms": 4000, "role": "harmonium", "sound": "pa", "raw_offset_ms": 0}, {"t_ms": 5333, "role": "harmonium", "sound": "sa", "raw_offset_ms": 0}, {"t_ms": 6667, "role": "harmonium", "sound": "re", "raw_offset_ms": 0}, {"t_ms": 8000, "role": "harmonium", "sound": "ga", "raw_offset_ms": 0}, {"t_ms": 9333, "role": "harmonium", "sound": "pa", "raw_offset_ms": 0}],
    },
    {
      position: 3,
      role: "taali",
      playerName: "Misaal — Taali (Example)",
      areaLabel: "North Nazimabad",
      createdAt: new Date(0).toISOString(),
      events: [{"t_ms": 0, "role": "taali", "sound": "taali", "raw_offset_ms": 0}, {"t_ms": 2667, "role": "taali", "sound": "taali", "raw_offset_ms": 0}, {"t_ms": 5333, "role": "taali", "sound": "taali", "raw_offset_ms": 0}, {"t_ms": 8000, "role": "taali", "sound": "taali", "raw_offset_ms": 0}],
    },
  ],
});
