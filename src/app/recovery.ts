import type { Layer } from "./types-proposed";

/**
 * Failure recovery — Worker 1 v5.
 * A failed save must never lose the player's take. The captured layer is
 * kept locally with a stable idempotency key; retry reuses the exact same
 * layer + key, so a retry that succeeds after a partial failure cannot
 * create a duplicate. Types v1 are unchanged — the key is adapter-level.
 */

export interface PendingLayer {
  mehfilId: string;
  layer: Layer;
  /** Generated once per take; reused on every retry. */
  idempotencyKey: string;
  savedAt: string;
}

const PENDING_KEY = "silsila-pending-layer-v1";

export function newIdempotencyKey(): string {
  const c = globalThis.crypto;
  if (c && "randomUUID" in c) return c.randomUUID();
  return `layer-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function savePendingLayer(
  pending: PendingLayer,
  storage: Pick<Storage, "setItem"> | null,
): void {
  try {
    storage?.setItem(PENDING_KEY, JSON.stringify(pending));
  } catch {
    /* storage unavailable — in-memory copy in App still protects the take */
  }
}

export function loadPendingLayer(
  storage: Pick<Storage, "getItem"> | null,
): PendingLayer | null {
  try {
    const raw = storage?.getItem(PENDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingLayer>;
    const layer = parsed.layer as Partial<Layer> | undefined;
    if (typeof parsed.mehfilId !== "string" || !parsed.mehfilId) return null;
    if (typeof parsed.idempotencyKey !== "string" || !parsed.idempotencyKey) return null;
    if (!layer || !["dholak", "harmonium", "taali"].includes(layer.role ?? "")) return null;
    if (!Array.isArray(layer.events) || layer.events.length === 0 || typeof layer.playerName !== "string") return null;
    return parsed as PendingLayer; // corrupt pending state never crashes retry
  } catch {
    return null;
  }
}

export function clearPendingLayer(storage: Pick<Storage, "removeItem"> | null): void {
  try {
    storage?.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
}

export type LoadFailure = "timeout" | "offline" | "server" | "not-found";

/** Timeout, offline and server errors are different states — never merged. */
export function classifyLoadError(err: unknown): LoadFailure {
  const e = err as { status?: unknown; statusCode?: unknown; code?: unknown } | null;
  const status = typeof e?.status === "number" ? e.status : typeof e?.statusCode === "number" ? e.statusCode : null;
  if (status === 404 || status === 410) return "not-found";
  if (status === 408 || status === 504) return "timeout";
  if (status === 0) return "offline";
  const msg = err instanceof Error ? `${err.name} ${err.message}` : String(err);
  if (/timeout|timed out|abort/i.test(msg)) return "timeout";
  if (/offline|network|fetch|connection/i.test(msg)) return "offline";
  if (/not.?found|404|deleted/i.test(msg)) return "not-found";
  return "server";
}

export function loadFailureCopy(kind: LoadFailure): { title: string; body: string } {
  switch (kind) {
    case "timeout":
      return {
        title: "This is taking longer than usual",
        body: "The mehfil may still be there — the connection is just slow. Try again in a moment.",
      };
    case "offline":
      return {
        title: "You seem to be offline",
        body: "Check your connection, then try again. Nothing is lost.",
      };
    case "not-found":
      return {
        title: "This link doesn't open a mehfil",
        body: "It may have been deleted by its creator, or the link is incomplete.",
      };
    default:
      return {
        title: "Something went wrong on our side",
        body: "Please try again. If it keeps happening, start your own mehfil instead.",
      };
  }
}

/** Race a promise against a timeout; rejection is classified as timeout. */
export async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
