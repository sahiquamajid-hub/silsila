/**
 * Deep-link + navigation robustness — Worker 1 v4. Pure functions, unit-tested
 * in tests/check-navigation.mjs. No router dependency; Head may swap in a
 * router at integration without changing these decisions.
 */

export type FlowScreen =
  | "landing" | "invite" | "role" | "mode" | "practice" | "record"
  | "review" | "elder" | "share" | "tihai" | "capsule" | "link-error" | "loading"
  | "save-error" | "elder-error" | "delete-error" | "load-timeout";

/**
 * Parse a mehfil id from any of:
 *   /mehfil/<id>   ?mehfil=<id>   #/mehfil/<id>   #mehfil=<id>
 * Returns null for landing / unrecognised URLs. Ids are opaque, URL-safe.
 */
export function parseMehfilId(url: string): string | null {
  try {
    const u = new URL(url, "https://silsila.example");
    const path = u.pathname.match(/\/mehfil\/([A-Za-z0-9_-]+)/);
    if (path) return path[1];
    const q = u.searchParams.get("mehfil")?.trim();
    if (q && /^[A-Za-z0-9_-]+$/.test(q)) return q;
    const hashPath = u.hash.match(/mehfil\/([A-Za-z0-9_-]+)/);
    if (hashPath) return hashPath[1];
    const hashQ = u.hash.match(/mehfil=([A-Za-z0-9_-]+)/);
    if (hashQ) return hashQ[1];
    return null;
  } catch {
    return null;
  }
}

/** Where a loaded mehfil lands. Complete -> capsule, in-progress -> invite. */
export function routeForMehfil(layerCount: number | null): FlowScreen {
  if (layerCount === null) return "link-error"; // not found / deleted
  if (layerCount >= 3) return "capsule";
  if (layerCount === 0) return "role"; // empty mehfil: start first layer
  return "invite";
}

/**
 * Browser-back safety: screens that need live capture/context never restore
 * bare. Record/review/elder/tihai fall back to a screen that makes sense
 * with only the mehfil loaded, so back never lands on a dead screen.
 */
export function safeBackScreen(screen: string, layerCount: number): FlowScreen {
  const known: FlowScreen[] = [
    "landing", "invite", "role", "mode", "practice", "record",
    "review", "elder", "share", "tihai", "capsule", "link-error", "loading",
    "save-error", "elder-error", "delete-error", "load-timeout",
  ];
  if (!known.includes(screen as FlowScreen)) return "landing";
  if (screen === "record" || screen === "review" || screen === "elder" || screen === "tihai") {
    return layerCount >= 3 ? "capsule" : layerCount > 0 ? "invite" : "landing";
  }
  // Error/recovery screens need live context (pending take, deep-link id)
  // that a refresh/back-restore does not have — restoring them bare left
  // retry buttons with nothing to retry (dead recovery button). Land on a
  // screen that works with only the mehfil loaded instead.
  if (screen === "save-error" || screen === "elder-error" || screen === "load-timeout") {
    return layerCount >= 3 ? "capsule" : layerCount > 0 ? "invite" : "landing";
  }
  if (screen === "delete-error") {
    return layerCount >= 3 ? "capsule" : layerCount > 0 ? "share" : "landing";
  }
  if (screen === "loading") return "landing";
  return screen as FlowScreen;
}

export interface SavedFlow {
  screen: FlowScreen;
  mehfilId: string | null;
  role: string;
  inviteeName: string;
  isCreator: boolean;
}

const FLOW_KEY = "silsila-flow-v1";

/** Persist mid-flow state so a refresh doesn't lose the user. Session only. */
export function saveFlow(flow: SavedFlow, storage: Pick<Storage, "setItem"> | null): void {
  try {
    storage?.setItem(FLOW_KEY, JSON.stringify(flow));
  } catch {
    /* private mode etc. — flow still works, refresh just restarts */
  }
}

export function restoreFlow(storage: Pick<Storage, "getItem"> | null): SavedFlow | null {
  try {
    const raw = storage?.getItem(FLOW_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedFlow>;
    if (typeof parsed.screen !== "string" || typeof parsed.role !== "string") return null;
    return {
      screen: safeBackScreen(parsed.screen, 0),
      mehfilId: typeof parsed.mehfilId === "string" ? parsed.mehfilId : null,
      role: parsed.role,
      inviteeName: typeof parsed.inviteeName === "string" ? parsed.inviteeName : "",
      isCreator: Boolean(parsed.isCreator),
    };
  } catch {
    return null; // corrupt saved state never blocks the user
  }
}

/**
 * Duplicate-submit guard: first call runs, concurrent repeats are ignored
 * until it settles. Prevents double-tap creating two layers/mehfils.
 */
export function createSubmitGuard() {
  const inFlight = new Set<string>();
  return {
    async run<T>(key: string, fn: () => Promise<T>): Promise<T | undefined> {
      if (inFlight.has(key)) return undefined;
      inFlight.add(key);
      try {
        return await fn();
      } finally {
        inFlight.delete(key);
      }
    },
    isBusy(key: string): boolean {
      return inFlight.has(key);
    },
  };
}
