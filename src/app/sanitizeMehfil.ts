import { sanitizeEvents } from "./capture";
import type { Layer, Mehfil, Role } from "./types-proposed";

const ROLES: Role[] = ["dholak", "harmonium", "taali"];

/**
 * Trust boundary for Worker 3 payloads: a malformed mehfil must never
 * crash the UI or smuggle unsafe values (e.g. javascript: elder URL).
 * Returns null when the payload is unusable — caller shows link-error.
 */
export function sanitizeMehfil(raw: unknown): Mehfil | null {
  if (!raw || typeof raw !== "object") return null;
  const m = raw as Partial<Mehfil>;
  if (typeof m.id !== "string" || !m.id) return null;
  if (!Array.isArray(m.layers)) return null;
  const seen = new Set<Role>();
  const layers: Layer[] = [];
  for (const item of m.layers.slice(0, 3)) {
    const l = item as Partial<Layer> | null;
    if (!l || !ROLES.includes(l.role as Role) || seen.has(l.role as Role)) continue;
    seen.add(l.role as Role);
    layers.push({
      role: l.role as Role,
      events: sanitizeEvents(l.events, l.role as Role),
      playerName: typeof l.playerName === "string" && l.playerName.trim() ? l.playerName.slice(0, 40) : "Guest",
      areaLabel: typeof l.areaLabel === "string" ? l.areaLabel.slice(0, 40) : "",
      createdAt: typeof l.createdAt === "string" ? l.createdAt : new Date(0).toISOString(),
    });
  }
  const elder = typeof m.elderLineUrl === "string" && /^(https?:|blob:|data:audio)/.test(m.elderLineUrl)
    ? m.elderLineUrl
    : undefined;
  return {
    id: m.id,
    layers,
    elderLineUrl: elder,
    isExample: m.isExample === true,
    createdAt: typeof m.createdAt === "string" ? m.createdAt : new Date(0).toISOString(),
  };
}
