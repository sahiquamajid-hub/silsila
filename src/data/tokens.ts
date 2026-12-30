/**
 * Creator / player tokens — no login to play.
 * A token is base64url(32 random bytes) = 43 chars. The server stores only
 * sha256(utf8(token)); the creator token itself is sent only to delete.
 */

export function generateToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function base64ToBlob(base64: string, contentType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: contentType });
}

// --- On-device storage (soft identity; clearing storage loses these) ---

const PLAYER_SECRET_KEY = "silsila.playerSecret";
const creatorKey = (mehfilId: string) => `silsila.creatorToken.${mehfilId}`;

export interface TokenStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Storage can throw (private browsing, quota, disabled) — degrade warmly. */
function storage(): TokenStorage | null {
  try {
    const store = globalThis.localStorage ?? null;
    if (!store) return null;
    const probe = "silsila.probe";
    store.setItem(probe, "1");
    store.removeItem(probe);
    return store;
  } catch {
    return null;
  }
}
function safeGet(store: TokenStorage | null, key: string): string | null {
  try { return store?.getItem(key) ?? null; } catch { return null; }
}
function safeSet(store: TokenStorage | null, key: string, value: string): void {
  try { store?.setItem(key, value); } catch { /* full/unavailable: degrade */ }
}
function safeRemove(store: TokenStorage | null, key: string): void {
  try { store?.removeItem(key); } catch { /* ignore */ }
}

/** Stable per-device player secret, created on first use. */
export function getOrCreatePlayerSecret(): string {
  const store = storage();
  const existing = safeGet(store, PLAYER_SECRET_KEY);
  if (existing) return existing;
  const secret = generateToken();
  safeSet(store, PLAYER_SECRET_KEY, secret);
  return secret;
}

export function saveCreatorToken(mehfilId: string, token: string): void {
  safeSet(storage(), creatorKey(mehfilId), token);
}

export function loadCreatorToken(mehfilId: string): string | null {
  return safeGet(storage(), creatorKey(mehfilId));
}

export function clearCreatorToken(mehfilId: string): void {
  safeRemove(storage(), creatorKey(mehfilId));
}

// --- Pending-create token cache (create idempotency across retry/reload) ---
// Token lives only in localStorage, never in a URL or log. Entries expire
// after 24h so abandoned attempts do not accumulate secrets forever.
export const PENDING_CREATE_TTL_MS = 24 * 60 * 60 * 1000;
const pendingKey = (key: string) => `silsila.create.${key}`;

export function loadOrCreatePendingToken(
  idempotencyKey: string,
  store: TokenStorage | null = storage(),
  now: number = Date.now(),
): string {
  const raw = safeGet(store, pendingKey(idempotencyKey));
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as { token?: string; at?: number };
      if (parsed.token && typeof parsed.at === "number" &&
          now - parsed.at < PENDING_CREATE_TTL_MS) {
        return parsed.token;
      }
    } catch { /* corrupt entry: replace below */ }
    safeRemove(store, pendingKey(idempotencyKey));
  }
  const token = generateToken();
  safeSet(store, pendingKey(idempotencyKey), JSON.stringify({ token, at: now }));
  return token;
}

export function clearPendingToken(
  idempotencyKey: string,
  store: TokenStorage | null = storage(),
): void {
  safeRemove(store, pendingKey(idempotencyKey));
}
