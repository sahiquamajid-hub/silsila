/**
 * Shared types v1 — approved by Head as the working contract.
 * Worker 2 (gesture/audio) and Worker 3 (backend) interfaces are not final.
 * Any change to these types goes through Head first. Server-only fields stay on Worker 3's side.
 * Field names for Layer/LayerEvent follow the fixed rules in the brief.
 */

export type Role = "dholak" | "harmonium" | "taali";

export type DholakSound = "dha" | "ge" | "na";
export type HarmoniumSound = "sa" | "re" | "ga" | "pa";
export type TaaliSound = "taali";
export type Sound = DholakSound | HarmoniumSound | TaaliSound;

export type PlayMode = "camera" | "tap";

export interface LayerEvent {
  /** Milliseconds from the start of the 2-cycle layer (after count-in). */
  t_ms: number;
  role: Role;
  sound: Sound;
  /** Signed offset from the quantized half-matra grid, kept raw. */
  raw_offset_ms: number;
}

export interface Layer {
  role: Role;
  events: LayerEvent[];
  playerName: string;
  /** Area label only — never exact location. */
  areaLabel: string;
  createdAt: string; // ISO 8601
}

export interface Mehfil {
  id: string;
  layers: Layer[]; // 0–3, earlier layers locked
  /** Single elder voice line, creator flow only. Only audio file in the system. */
  elderLineUrl?: string;
  isExample?: boolean;
  createdAt: string;
}

export const ROLE_SOUNDS: Record<Role, Sound[]> = {
  dholak: ["dha", "ge", "na"],
  harmonium: ["sa", "re", "ga", "pa"],
  taali: ["taali"],
};

export const ROLE_LABELS: Record<Role, string> = {
  dholak: "Dholak",
  harmonium: "Harmonium",
  taali: "Taali",
};

/** Keherwa: 8 matras, sam = 1 (index 0), khali = 5 (index 4), 90 BPM. */
export const KEHERWA_BOLS = ["Dha", "Ge", "Na", "Ti", "Na", "Ka", "Dhi", "Na"] as const;
export const BPM = 90;
export const MS_PER_MATRA = 60000 / BPM; // 666.7ms
export const COUNT_IN_BEATS = 4;
export const LAYER_CYCLES = 2;
