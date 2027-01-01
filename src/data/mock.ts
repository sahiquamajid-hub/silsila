/**
 * Local mock backend adapter — same SilsilaClient interface and error codes
 * as the real Amplify client, for integrating/testing the full chain before
 * AWS activation. NOT for production: data lives in memory/localStorage,
 * there is no server enforcement, and anyone can inspect or tamper with it.
 *
 * Rules mirrored honestly: missing-role only, locked layers (no update
 * path), same player not twice in a row (secret hash or normalised name),
 * expected-version + idempotency, creator-token delete with generic
 * NOT_FOUND, example mehfil seeded and undeletable, elder caps.
 * Race: JavaScript is single-threaded, so concurrent calls serialise;
 * the loser sees LAYER_TAKEN exactly as with the row lock.
 */
import { ROLES } from "./constants.ts";
import type { SilsilaClient } from "./client.ts";
import { EXAMPLE_MEHFIL } from "./example-data.ts";
import { EXAMPLE_MEHFIL_ID } from "./example.ts";
import {
  blobToBase64,
  clearCreatorToken,
  generateToken,
  getOrCreatePlayerSecret,
  loadCreatorToken,
  saveCreatorToken,
  sha256Hex,
} from "./tokens.ts";
import type {
  ElderAudioResult,
  ElderInput,
  LayerInput,
  Mehfil,
  MehfilLayer,
  MehfilResult,
  Role,
  SilsilaError,
} from "./types.ts";
import { withHumanMessage } from "./messages.ts";
import {
  normalizeName,
  validateElderInput,
  validateLayerInput,
} from "./validation.ts";

interface StoredMehfil {
  id: string;
  creatorTokenHash: string;
  status: Mehfil["status"];
  version: number;
  isExample: boolean;
  elder: {
    contentType: ElderInput["contentType"];
    durationMs: number;
    bytes: number;
    audioBase64: string;
  } | null;
  elderKey?: string;
  layers: (MehfilLayer & { playerHash: string; idempotencyKey: string })[];
  createdAt: string;
  failedDeletes: number;
  lastFailedDeleteAt: number;
}

export interface MockOptions {
  /**
   * Persist to localStorage under this key so share links survive reloads
   * locally. Defaults to "silsila.mock.v1"; pass null for memory-only.
   */
  storageKey?: string | null;
  /** Override the per-device player secret (tests / second player). */
  playerSecret?: string;
}

const NOT_FOUND: SilsilaError = { ok: false, error: "NOT_FOUND" };
const VALIDATION: SilsilaError = { ok: false, error: "VALIDATION" };

function missingRoles(m: StoredMehfil): Role[] {
  return ROLES.filter((r) => !m.layers.some((l) => l.role === r));
}

function toMehfil(m: StoredMehfil): Mehfil {
  return withHumanMessage({
    ok: true,
    id: m.id,
    status: m.status,
    version: m.version,
    isExample: m.isExample,
    missingRoles: missingRoles(m),
    elder: m.elder
      ? {
          contentType: m.elder.contentType,
          durationMs: m.elder.durationMs,
          bytes: m.elder.bytes,
        }
      : null,
    layers: m.layers
      .slice()
      .sort((a, b) => a.position - b.position)
      .map(({ playerHash: _p, idempotencyKey: _k, ...layer }) => layer),
    createdAt: m.createdAt,
  });
}

function exampleMehfil(): StoredMehfil {
  // Layers come from the bundled EXAMPLE_MEHFIL export so mock, frontend
  // fallback, and seed migration can never drift (audit-checked).
  return {
    id: EXAMPLE_MEHFIL_ID,
    creatorTokenHash: "example-not-a-token",
    status: "complete",
    version: 3,
    isExample: true,
    elder: null,
    createdAt: new Date(0).toISOString(),
    failedDeletes: 0,
    lastFailedDeleteAt: 0,
    layers: EXAMPLE_MEHFIL.layers.map((layer) => ({
      ...layer,
      playerHash: `example-${layer.role}`,
      idempotencyKey: `example-${layer.role}`,
    })),
  };
}

export function createMockSilsilaClient(
  options: MockOptions = {},
): SilsilaClient & { setPlayerSecret(secret: string): void } {
  let playerSecret = options.playerSecret ?? null;
  const store = new Map<string, StoredMehfil>();
  const createKeys = new Map<string, { id: string; creatorToken: string }>();

  const storageKey =
    options.storageKey === undefined ? "silsila.mock.v1" : options.storageKey;
  const persist = () => {
    if (!storageKey) return;
    try {
      globalThis.localStorage?.setItem(
        storageKey,
        JSON.stringify([...store.values()]),
      );
    } catch {
      /* storage unavailable: memory-only */
    }
  };
  const restore = () => {
    if (storageKey) {
      try {
        const raw = globalThis.localStorage?.getItem(storageKey);
        if (raw) {
          const parsed: unknown = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            for (const m of parsed as StoredMehfil[]) {
              // Skip hand-corrupted entries; example is re-seeded below,
              // so the app always lands on a usable path, never a crash.
              if (
                m && typeof m.id === "string" &&
                Array.isArray(m.layers) &&
                typeof m.version === "number" &&
                typeof m.status === "string"
              ) {
                store.set(m.id, m);
              }
            }
          }
        }
      } catch {
        /* ignore corrupt local data */
      }
    }
    if (!store.has(EXAMPLE_MEHFIL_ID)) store.set(EXAMPLE_MEHFIL_ID, exampleMehfil());
  };
  restore();
  persist();

  const secret = () => playerSecret ?? getOrCreatePlayerSecret();

  // Serialise mutations like the Postgres row lock: concurrent addLayer
  // calls must not both pass the role check before either writes.
  let queue: Promise<unknown> = Promise.resolve();
  const withLock = <T>(fn: () => Promise<T>): Promise<T> => {
    const run = queue.then(fn, fn);
    queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  };

  return {
    setPlayerSecret(s: string) {
      playerSecret = s;
    },

    async createMehfil(layer: LayerInput, elder?: ElderInput, idempotencyKey?: string) {
      return withLock(async () => {
      if (!validateLayerInput(layer)) return withHumanMessage(VALIDATION);
      if (elder && !(await validateElderInput(elder))) return withHumanMessage(VALIDATION);
      if (idempotencyKey && createKeys.has(idempotencyKey)) {
        const prior = createKeys.get(idempotencyKey)!;
        const existing = store.get(prior.id);
        if (existing && existing.status !== "deleted") {
          return { ...toMehfil(existing), duplicate: true, creatorToken: prior.creatorToken };
        }
        // Deleted mehfil must not resurrect via duplicate-create return
        // (matches SQL: same key after delete is VALIDATION).
        return withHumanMessage(VALIDATION);
      }
      const creatorToken = generateToken();
      const m: StoredMehfil = {
        id: crypto.randomUUID(),
        creatorTokenHash: await sha256Hex(creatorToken),
        status: "collecting",
        version: 1,
        isExample: false,
        elder: elder
          ? {
              contentType: elder.contentType,
              durationMs: elder.durationMs,
              bytes: elder.audio.size,
              audioBase64: await blobToBase64(elder.audio),
            }
          : null,
        createdAt: new Date().toISOString(),
        failedDeletes: 0,
        lastFailedDeleteAt: 0,
        layers: [
          {
            position: 1,
            role: layer.role,
            playerName: layer.playerName.trim(),
            areaLabel: layer.areaLabel.trim(),
            events: layer.events,
            createdAt: new Date().toISOString(),
            playerHash: await sha256Hex(secret()),
            idempotencyKey: crypto.randomUUID(),
          },
        ],
      };
      store.set(m.id, m);
      if (idempotencyKey) createKeys.set(idempotencyKey, { id: m.id, creatorToken });
      persist();
      saveCreatorToken(m.id, creatorToken);
      return { ...toMehfil(m), creatorToken };
      });
    },

    async getMehfil(id: string): Promise<MehfilResult> {
      const m = store.get(id);
      if (!m || m.status === "deleted") return withHumanMessage(NOT_FOUND);
      return toMehfil(m);
    },

    async addLayer(
      id: string,
      expectedVersion: number,
      layer: LayerInput,
      idempotencyKey?: string,
    ): Promise<MehfilResult> {
      return withLock(async () => {
      if (!validateLayerInput(layer)) return withHumanMessage(VALIDATION);
      const m = store.get(id);
      if (!m || m.status === "deleted") return withHumanMessage(NOT_FOUND);
      const key = idempotencyKey ?? crypto.randomUUID();
      if (m.layers.some((l) => l.idempotencyKey === key)) {
        return { ...toMehfil(m), duplicate: true };
      }
      if (m.status === "complete" || m.layers.some((l) => l.role === layer.role)) {
        return withHumanMessage({
          ok: false,
          error: "LAYER_TAKEN",
          version: m.version,
          missingRoles: missingRoles(m),
        });
      }
      if (expectedVersion !== m.version) {
        return withHumanMessage({
          ok: false,
          error: "VERSION_CONFLICT",
          version: m.version,
          missingRoles: missingRoles(m),
        });
      }
      const playerHash = await sha256Hex(secret());
      const latest = m.layers[m.layers.length - 1];
      if (
        latest &&
        (latest.playerHash === playerHash ||
          normalizeName(latest.playerName) === normalizeName(layer.playerName))
      ) {
        return withHumanMessage({ ok: false, error: "SAME_PLAYER" });
      }
      m.layers.push({
        position: m.layers.length + 1,
        role: layer.role,
        playerName: layer.playerName.trim(),
        areaLabel: layer.areaLabel.trim(),
        events: layer.events,
        createdAt: new Date().toISOString(),
        playerHash,
        idempotencyKey: key,
      });
      m.version += 1;
      m.status = m.layers.length >= 3 ? "complete" : "collecting";
      persist();
      return toMehfil(m);
      });
    },

    async deleteMehfil(id: string, creatorToken?: string): Promise<MehfilResult> {
      return withLock(async () => {
      const token = creatorToken ?? loadCreatorToken(id);
      const m = store.get(id);
      if (!token || !m || m.status === "deleted" || m.isExample) return withHumanMessage(NOT_FOUND);
      if (
        m.failedDeletes >= 5 &&
        Date.now() - m.lastFailedDeleteAt < 15 * 60 * 1000
      ) {
        return withHumanMessage({ ok: false, error: "TRY_LATER" });
      }
      if ((await sha256Hex(token)) !== m.creatorTokenHash) {
        m.failedDeletes += 1;
        m.lastFailedDeleteAt = Date.now();
        persist();
        return withHumanMessage(NOT_FOUND);
      }
      m.status = "deleted";
      m.elder = null;
      m.layers = [];
      m.version += 1;
      persist();
      clearCreatorToken(id);
      return { ...toMehfil(m), status: "deleted" };
      });
    },

    async attachElder(
      id: string,
      elder: ElderInput,
      creatorToken?: string,
      idempotencyKey?: string,
    ): Promise<MehfilResult> {
      return withLock(async () => {
        if (!(await validateElderInput(elder))) {
          return withHumanMessage(VALIDATION);
        }
        const token = creatorToken ?? loadCreatorToken(id);
        const m = store.get(id);
        if (!token || !m || m.status === "deleted" || m.isExample) {
          return withHumanMessage(NOT_FOUND);
        }
        if ((await sha256Hex(token)) !== m.creatorTokenHash) {
          return withHumanMessage(NOT_FOUND);
        }
        if (m.elder) {
          if (idempotencyKey && m.elderKey === idempotencyKey) {
            return { ...toMehfil(m), duplicate: true };
          }
          return withHumanMessage(VALIDATION);
        }
        m.elder = {
          contentType: elder.contentType,
          durationMs: elder.durationMs,
          bytes: elder.audio.size,
          audioBase64: await blobToBase64(elder.audio),
        };
        m.elderKey = idempotencyKey;
        m.version += 1;
        persist();
        return toMehfil(m);
      });
    },

    async getElderAudio(id: string): Promise<ElderAudioResult> {
      const m = store.get(id);
      if (!m || m.status === "deleted" || !m.elder) return withHumanMessage(NOT_FOUND);
      return { ok: true, id: m.id, ...m.elder };
    },
  };
}
