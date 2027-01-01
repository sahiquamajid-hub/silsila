/**
 * Silsila data client — calls the four RPCs in
 * migrations/20261230120000_create_silsila_mehfils.sql via the Amplify
 * Gen 3 client SDK. No direct table access exists for anon.
 *
 * SDK usage per current official docs (checked 2026-12-30):
 *   createClient(backendUrl, publishableKey)
 *   https://docs.aws.amazon.com/amplify/latest/userguide/backend-database-connect.html
 *   backend.rpc(name, argsObject)
 *   https://docs.aws.amazon.com/amplify/latest/userguide/backend-data-api-rpc.html
 *
 * Integration notes for Head:
 * - `@aws-amplifygen3/backend-client-js` must be a dependency
 *   (`aws amplifygen3 local backend add` installs the client SDK when the
 *   project has a package.json).
 * - Browser code gets AMPLIFY_BACKEND_URL / AMPLIFY_BACKEND_PUBLISHABLE_KEY
 *   only when the framework inlines them at build time, e.g. a Vite `define`.
 *   Pass both explicitly to createSilsilaClient() to avoid guessing.
 * - The publishable key is public by design; RPC validation is the protection.
 */
import {
  blobToBase64,
  clearCreatorToken,
  clearPendingToken,
  getOrCreatePlayerSecret,
  loadOrCreatePendingToken,
  loadCreatorToken,
  saveCreatorToken,
  sha256Hex,
} from "./tokens.ts";
import type {
  ElderAudioResult,
  ElderInput,
  LayerInput,
  MehfilResult,
  SilsilaError,
} from "./types.ts";
import { withHumanMessage } from "./messages.ts";
import { parseRpcResult } from "./rpc-result.ts";
export { parseRpcResult } from "./rpc-result.ts";
import { validateElderInput, validateLayerInput } from "./validation.ts";

type Backend = { rpc(name: string, args: Record<string, unknown>): Promise<{ data: unknown; error?: unknown }> };

export interface SilsilaClient {
  createMehfil(
    layer: LayerInput,
    elder?: ElderInput,
    idempotencyKey?: string,
  ): Promise<MehfilResult & { creatorToken?: string }>;
  getMehfil(id: string): Promise<MehfilResult>;
  addLayer(
    id: string,
    expectedVersion: number,
    layer: LayerInput,
    idempotencyKey?: string,
  ): Promise<MehfilResult>;
  deleteMehfil(id: string, creatorToken?: string): Promise<MehfilResult>;
  getElderAudio(id: string): Promise<ElderAudioResult>;
  attachElder(
    id: string,
    elder: ElderInput,
    creatorToken?: string,
    idempotencyKey?: string,
  ): Promise<MehfilResult>;
}

const NETWORK_ERROR: SilsilaError = { ok: false, error: "NETWORK" };
const VALIDATION_ERROR: SilsilaError = { ok: false, error: "VALIDATION" };

async function rpc<T extends { ok: boolean }>(
  backend: Backend,
  name: string,
  args: Record<string, unknown>,
): Promise<T | SilsilaError> {
  try {
    const { data, error } = await backend.rpc(name, args);
    if (error || data == null) return withHumanMessage(NETWORK_ERROR);
    const parsed = parseRpcResult<T>(data, name);
    if (!parsed) return withHumanMessage(NETWORK_ERROR);
    // Mehfil/error results carry a warm human message + next step so the
    // UI never shows a raw code or a dead end.
    return "status" in parsed || "error" in parsed
      ? (withHumanMessage(parsed as never) as T)
      : parsed;
  } catch {
    return withHumanMessage(NETWORK_ERROR);
  }
}

export async function createSilsilaClient(
  backendUrl: string,
  publishableKey: string,
): Promise<SilsilaClient> {
  // Dynamic import: local/mock mode never loads the Amplify SDK.
  const { createClient } = await import("@aws-amplifygen3/backend-client-js");
  const backend = createClient(backendUrl, publishableKey) as Backend;

  return {
    async createMehfil(layer, elder, idempotencyKey) {
      if (!validateLayerInput(layer)) return withHumanMessage(VALIDATION_ERROR);
      if (elder && !(await validateElderInput(elder))) {
        return withHumanMessage(VALIDATION_ERROR);
      }
      // Stable key per submit attempt + pending-token cache: a retry
      // after a network timeout reuses both, so the server returns the
      // same mehfil instead of creating a twin, and the creator token
      // still matches. UI should pass one key per submit attempt.
      const key = idempotencyKey ?? crypto.randomUUID();
      const creatorToken = loadOrCreatePendingToken(key);
      const result = await rpc<MehfilResult>(backend, "create_mehfil", {
        p_creator_token_hash: await sha256Hex(creatorToken),
        p_role: layer.role,
        p_player_name: layer.playerName.trim(),
        p_area_label: layer.areaLabel.trim(),
        p_events: layer.events,
        p_player_secret: getOrCreatePlayerSecret(),
        p_idempotency_key: key,
        p_elder_audio_base64: elder ? await blobToBase64(elder.audio) : null,
        p_elder_content_type: elder?.contentType ?? null,
        p_elder_duration_ms: elder?.durationMs ?? null,
      });
      if (!result.ok) return result;
      saveCreatorToken(result.id, creatorToken);
      clearPendingToken(key);
      // Returned once so the UI can offer "save your delete key".
      // Losing it means the mehfil cannot be deleted (no accounts, no recovery).
      return { ...result, creatorToken };
    },

    async getMehfil(id) {
      return rpc<MehfilResult>(backend, "get_mehfil", { p_id: id });
    },

    async addLayer(id, expectedVersion, layer, idempotencyKey) {
      if (!validateLayerInput(layer)) return withHumanMessage(VALIDATION_ERROR);
      // Reuse the same idempotency key across retries of one submit so a
      // network retry cannot duplicate the layer. Generate one per submit
      // attempt in the UI and pass it in; default is a fresh key.
      return rpc<MehfilResult>(backend, "add_layer", {
        p_id: id,
        p_expected_version: expectedVersion,
        p_role: layer.role,
        p_player_name: layer.playerName.trim(),
        p_area_label: layer.areaLabel.trim(),
        p_events: layer.events,
        p_player_secret: getOrCreatePlayerSecret(),
        p_idempotency_key: idempotencyKey ?? crypto.randomUUID(),
      });
    },

    async deleteMehfil(id, creatorToken) {
      const token = creatorToken ?? loadCreatorToken(id);
      if (!token) return withHumanMessage({ ok: false, error: "NOT_FOUND" });
      const result = await rpc<MehfilResult>(backend, "delete_mehfil", {
        p_id: id,
        p_creator_token: token,
      });
      if (result.ok) clearCreatorToken(id);
      return result;
    },

    async getElderAudio(id) {
      return rpc<ElderAudioResult>(backend, "get_elder_audio", { p_id: id });
    },

    async attachElder(id, elder, creatorToken, idempotencyKey) {
      if (!(await validateElderInput(elder))) {
        return withHumanMessage(VALIDATION_ERROR);
      }
      const token = creatorToken ?? loadCreatorToken(id);
      if (!token) return withHumanMessage({ ok: false, error: "NOT_FOUND" });
      return rpc<MehfilResult>(backend, "attach_elder", {
        p_id: id,
        p_creator_token: token,
        p_elder_audio_base64: await blobToBase64(elder.audio),
        p_elder_content_type: elder.contentType,
        p_elder_duration_ms: elder.durationMs,
        p_idempotency_key: idempotencyKey ?? crypto.randomUUID(),
      });
    },
  };
}

/**
 * Build a client from build-time-inlined env values. Browser code only gets
 * AMPLIFY_BACKEND_URL / AMPLIFY_BACKEND_PUBLISHABLE_KEY when the framework
 * inlines them (e.g. Vite `define`); fail loudly here instead of sending
 * every call to "undefined".
 */
export async function createSilsilaClientFromEnv(env: {
  AMPLIFY_BACKEND_URL?: string;
  AMPLIFY_BACKEND_PUBLISHABLE_KEY?: string;
}): Promise<SilsilaClient> {
  if (!env.AMPLIFY_BACKEND_URL || !env.AMPLIFY_BACKEND_PUBLISHABLE_KEY) {
    throw new Error(
      "Silsila backend env missing: AMPLIFY_BACKEND_URL and " +
        "AMPLIFY_BACKEND_PUBLISHABLE_KEY must be inlined at build time " +
        "(e.g. Vite define) or passed to createSilsilaClient().",
    );
  }
  return createSilsilaClient(
    env.AMPLIFY_BACKEND_URL,
    env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
  );
}
