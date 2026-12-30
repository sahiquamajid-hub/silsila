// Silsila — local resilience data model (Worker 2, src/audio)
// Karachi networks drop; a recorded mehfil must not. Storage-agnostic
// semantics for Worker 1/backend: draft saved locally before any upload,
// restored on return, cleared only on confirmed save or explicit delete.
// Privacy: no camera frames, no exact location — area label only.

import type { RecoveryStateId } from "./recovery.ts";
import { validateLayerPayload, type LayerPayload } from "./validator.ts";

export type DraftStatus =
  | "recording"
  | "draft-saved"
  | "uploading"
  | "confirmed"
  | "conflict"
  | "deleted"
  | "expired";

/** Elder line reference in a draft: metadata only, audio stays local
 *  until upload; never frames, never location. */
export interface ElderDraftRef {
  mimeType: string;
  durationMs: number;
  sizeBytes: number;
  /** Local storage key for the audio blob (Worker 1 owns storage). */
  localKey: string;
}

export interface LayerDraft {
  /** Idempotency key: stable across retries, never a duplicate layer. */
  idempotencyKey: string;
  mehfilId: string;
  payload: LayerPayload;
  elder: ElderDraftRef | null;
  status: DraftStatus;
  createdAtMs: number;
  updatedAtMs: number;
  attempts: number;
}

/** Exact field allowlist — tests assert nothing extra sneaks in. */
export const DRAFT_FIELDS: readonly string[] = [
  "idempotencyKey", "mehfilId", "payload", "elder", "status",
  "createdAtMs", "updatedAtMs", "attempts",
];
export const ELDER_DRAFT_FIELDS: readonly string[] = [
  "mimeType", "durationMs", "sizeBytes", "localKey",
];

/** Drafts expire after 7 days unconfirmed (documented, gentle). */
export const DRAFT_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;

export function createDraft(
  mehfilId: string,
  payload: LayerPayload,
  elder: ElderDraftRef | null,
  nowMs: number,
  idempotencyKey: string,
): LayerDraft {
  return {
    idempotencyKey,
    mehfilId,
    payload,
    elder,
    status: "draft-saved", // saved locally before any upload attempt
    createdAtMs: nowMs,
    updatedAtMs: nowMs,
    attempts: 0,
  };
}

/** Privacy + validity gate before a draft is persisted or uploaded. */
export function validateDraft(draft: unknown): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  if (typeof draft !== "object" || draft === null)
    return { ok: false, errors: ["draft-not-object"] };
  const record = draft as Record<string, unknown>;
  for (const key of Object.keys(record))
    if (!DRAFT_FIELDS.includes(key)) errors.push(`unknown-field:${key}`);
  const elder = record.elder as Record<string, unknown> | null;
  if (elder !== null && typeof elder === "object") {
    for (const key of Object.keys(elder))
      if (!ELDER_DRAFT_FIELDS.includes(key))
        errors.push(`elder-unknown-field:${key}`);
  }
  const payloadResult = validateLayerPayload(record.payload);
  errors.push(...payloadResult.errors);
  return { ok: errors.length === 0, errors };
}

/**
 * State transitions. Cleared (deleted) only from confirmed save or
 * explicit user delete — never by a network drop.
 */
export const DRAFT_TRANSITIONS: Readonly<
  Record<DraftStatus, readonly DraftStatus[]>
> = {
  recording: ["draft-saved", "deleted"],
  "draft-saved": ["uploading", "deleted", "expired"],
  uploading: ["confirmed", "draft-saved", "conflict"],
  confirmed: ["deleted"],
  conflict: ["draft-saved", "deleted"],
  deleted: [],
  expired: ["deleted"],
};

export function transitionDraft(
  draft: LayerDraft,
  next: DraftStatus,
  nowMs: number,
): LayerDraft {
  if (!DRAFT_TRANSITIONS[draft.status].includes(next))
    throw new Error(`draft transition ${draft.status} -> ${next} not allowed`);
  return { ...draft, status: next, updatedAtMs: nowMs };
}

export function isDraftExpired(draft: LayerDraft, nowMs: number): boolean {
  return (
    draft.status !== "confirmed" &&
    nowMs - draft.createdAtMs > DRAFT_EXPIRY_MS
  );
}

// --- Retry queue -------------------------------------------------------------

export const RETRY_POLICY = {
  maxAttempts: 5,
  /** Backoff before attempt n (1-based retry), ms: 2s, 5s, 15s, 45s, 120s. */
  backoffMs: [2000, 5000, 15000, 45000, 120000] as readonly number[],
} as const;

export type AppendOutcome =
  | { kind: "confirmed"; duplicate: boolean }
  | { kind: "retry"; delayMs: number }
  | { kind: "conflict"; recovery: RecoveryStateId }
  | { kind: "exhausted"; recovery: RecoveryStateId };

/**
 * Decide the next step after an append attempt.
 * - Server already has this idempotency key: confirmed, duplicate=true,
 *   never a second layer.
 * - Chain moved on (role taken / complete / same player): conflict,
 *   respectful Build 19 copy, draft preserved.
 * - Network drop: bounded retry with backoff; exhausted keeps draft.
 */
export function appendOutcome(
  draft: LayerDraft,
  result:
    | { server: "accepted" }
    | { server: "duplicate-key" }
    | { server: "role-taken" }
    | { server: "mehfil-complete" }
    | { server: "same-player" }
    | { server: "network-drop" },
): AppendOutcome {
  switch (result.server) {
    case "accepted":
      return { kind: "confirmed", duplicate: false };
    case "duplicate-key":
      return { kind: "confirmed", duplicate: true };
    case "role-taken":
    case "mehfil-complete":
      return { kind: "conflict", recovery: "link-complete" };
    case "same-player":
      return { kind: "conflict", recovery: "same-player-twice" };
    case "network-drop": {
      if (draft.attempts >= RETRY_POLICY.maxAttempts)
        return { kind: "exhausted", recovery: "audio-interrupted" };
      const delayMs =
        RETRY_POLICY.backoffMs[
          Math.min(draft.attempts, RETRY_POLICY.backoffMs.length - 1)
        ];
      return { kind: "retry", delayMs };
    }
  }
}
