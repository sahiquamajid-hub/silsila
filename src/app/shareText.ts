import { ROLE_LABELS, type Mehfil, type Role } from "./types-proposed";

/**
 * The WhatsApp moment: the exact message a player sends.
 * Personal (who played, from where), specific (what's missing = you),
 * low-pressure (one minute, no login, tap is fine). Receiver landing
 * (InviteScreen) repeats the same names/missing role, so the promise matches.
 */
export function shareMessage(mehfil: Mehfil): string {
  const layers = mehfil.layers;
  if (layers.length >= 3) {
    const route = layers.map((l) => `${l.playerName} (${l.areaLabel})`).join(" → ");
    return `Our mehfil is complete: ${route}. Three layers, one city — listen to the Memory Capsule:`;
  }
  const missing = (["dholak", "harmonium", "taali"] as Role[]).find(
    (r) => !layers.some((l) => l.role === r),
  ) ?? "taali";
  const last = layers[layers.length - 1];
  const opener = last
    ? `${last.playerName} in ${last.areaLabel} ${layers.length === 1 ? "started" : "answered"} our mehfil.`
    : "I started a mehfil.";
  return `${opener} The ${ROLE_LABELS[missing].toLowerCase()} is missing — that's you. One minute, no login, tapping is fine. Add your layer:`;
}
