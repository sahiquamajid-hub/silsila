import type { ElderContentType, Role } from "./constants.ts";

export type { ElderContentType, Role };

/** Fixed layer event shape. No extra keys are accepted server-side. */
export interface LayerEvent {
  t_ms: number;
  role: Role;
  sound: string;
  raw_offset_ms: number;
}

export interface LayerInput {
  role: Role;
  playerName: string;
  areaLabel: string;
  events: LayerEvent[];
}

export interface ElderInput {
  audio: Blob;
  contentType: ElderContentType;
  /** Declared duration; server enforces the byte cap, duration is UNVERIFIED. */
  durationMs: number;
}

export interface MehfilLayer {
  position: number;
  role: Role;
  playerName: string;
  areaLabel: string;
  events: LayerEvent[];
  createdAt: string;
}

export interface MehfilElder {
  contentType: ElderContentType;
  durationMs: number;
  bytes: number;
  // Audio itself is fetched separately via getElderAudio so join/state
  // responses stay small.
}

export interface ElderAudio extends MehfilElder {
  ok: true;
  id: string;
  audioBase64: string;
}

export type ElderAudioResult = ElderAudio | SilsilaError;

export interface Mehfil {
  ok: true;
  id: string;
  status: "collecting" | "complete" | "deleted";
  version: number;
  isExample: boolean;
  missingRoles: Role[];
  elder: MehfilElder | null;
  layers: MehfilLayer[];
  createdAt: string;
  /** Present when an idempotent retry returned the already-accepted layer. */
  duplicate?: boolean;
  /** Warm human message + next step, attached by client/mock. Show these. */
  title?: string;
  message?: string;
  nextStep?: string;
}

export type SilsilaErrorCode =
  | "VALIDATION"
  | "NOT_FOUND"
  | "LAYER_TAKEN"
  | "VERSION_CONFLICT"
  | "SAME_PLAYER"
  | "TRY_LATER"
  | "NETWORK";

export interface SilsilaError {
  ok: false;
  error: SilsilaErrorCode;
  version?: number;
  missingRoles?: Role[];
  /** Warm human message + next step, attached by client/mock. Show these,
   *  never the raw error code. */
  title?: string;
  message?: string;
  nextStep?: string;
}

export type MehfilResult = Mehfil | SilsilaError;
