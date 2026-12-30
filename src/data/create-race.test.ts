import assert from "node:assert/strict";
import test from "node:test";
import { createMockSilsilaClient } from "./mock.ts";
import {
  clearPendingToken,
  generateToken,
  loadOrCreatePendingToken,
  PENDING_CREATE_TTL_MS,
  type TokenStorage,
} from "./tokens.ts";
import type { LayerInput } from "./types.ts";

const layer: LayerInput = {
  role: "dholak",
  playerName: "Ayesha",
  areaLabel: "Lyari",
  events: [{ t_ms: 0, role: "dholak", sound: "dha", raw_offset_ms: 0 }],
};

test("create race storm: 30 simultaneous same-key creates, exactly one mehfil", async () => {
  const client = createMockSilsilaClient({ storageKey: null, playerSecret: generateToken() });
  const key = crypto.randomUUID();
  const results = await Promise.all(
    Array.from({ length: 30 }, () => client.createMehfil(layer, undefined, key)),
  );
  assert.ok(results.every((r) => r.ok));
  const ids = new Set(results.map((r) => (r.ok ? r.id : "")));
  assert.equal(ids.size, 1);
  assert.equal(results.filter((r) => r.ok && r.duplicate).length, 29);
  const tokens = new Set(results.map((r) => (r.ok ? r.creatorToken : "")));
  assert.equal(tokens.size, 1);
});

test("pending token: reuse, expiry, corrupt entry, clear", () => {
  const map = new Map<string, string>();
  const store: TokenStorage = {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
  const t0 = 1_000_000;
  const first = loadOrCreatePendingToken("key1", store, t0);
  assert.equal(loadOrCreatePendingToken("key1", store, t0 + 1000), first);
  const expired = loadOrCreatePendingToken("key1", store, t0 + PENDING_CREATE_TTL_MS + 1);
  assert.notEqual(expired, first);
  map.set("silsila.create.key2", "not-json{{{");
  const replaced = loadOrCreatePendingToken("key2", store, t0);
  assert.ok(replaced.length === 43);
  clearPendingToken("key1", store);
  assert.notEqual(loadOrCreatePendingToken("key1", store, t0), expired);
});

test("pending token: storage unavailable/full/private degrades warmly", () => {
  const throwing: TokenStorage = {
    getItem: () => { throw new Error("denied"); },
    setItem: () => { throw new Error("quota"); },
    removeItem: () => { throw new Error("denied"); },
  };
  const token = loadOrCreatePendingToken("k", throwing);
  assert.equal(token.length, 43);
  clearPendingToken("k", throwing); // must not throw
  const noStore = loadOrCreatePendingToken("k", null);
  assert.equal(noStore.length, 43);
});
