import assert from "node:assert/strict";
import test from "node:test";
import { EXAMPLE_MEHFIL_ID } from "./example.ts";
import { createMockSilsilaClient } from "./mock.ts";
import { generateToken } from "./tokens.ts";
import type { LayerInput, Role } from "./types.ts";

const layerFor = (role: Role, name: string): LayerInput => ({
  role,
  playerName: name,
  areaLabel: "Lyari",
  events: [{
    t_ms: 0, role,
    sound: role === "dholak" ? "dha" : role === "harmonium" ? "sa" : "taali",
    raw_offset_ms: 0,
  }],
});
const warm = (r: { ok: boolean; nextStep?: string; message?: string }) =>
  !!r.nextStep && !/NOT_FOUND|LAYER_TAKEN|VALIDATION/.test(r.message ?? "");

test("cross-race: add vs delete — one consistent outcome, no half-deleted state", async () => {
  for (let round = 0; round < 10; round++) {
    const client = createMockSilsilaClient({ storageKey: null, playerSecret: generateToken() });
    const created = await client.createMehfil(layerFor("dholak", "Host"));
    assert.ok(created.ok && created.creatorToken);
    if (!created.ok) continue;
    client.setPlayerSecret(generateToken());
    const [add, del] = await Promise.all([
      client.addLayer(created.id, 1, layerFor("harmonium", "Guest")),
      client.deleteMehfil(created.id, created.creatorToken),
    ]);
    // Delete always succeeds eventually; add either landed first or got
    // a warm NOT_FOUND. Final state: deleted, consistently.
    assert.ok(del.ok, `round ${round} delete`);
    assert.ok(add.ok || (!add.ok && add.error === "NOT_FOUND" && warm(add)));
    const after = await client.getMehfil(created.id);
    assert.ok(!after.ok && after.error === "NOT_FOUND" && warm(after));
  }
});

test("cross-race: delete vs delete — exactly one succeeds", async () => {
  const client = createMockSilsilaClient({ storageKey: null, playerSecret: generateToken() });
  const created = await client.createMehfil(layerFor("dholak", "Host"));
  assert.ok(created.ok && created.creatorToken);
  if (!created.ok) return;
  const results = await Promise.all(
    Array.from({ length: 10 }, () =>
      client.deleteMehfil(created.id, created.creatorToken)),
  );
  assert.equal(results.filter((r) => r.ok).length, 1);
  assert.ok(results.filter((r) => !r.ok).every((r) => warm(r)));
});

test("cross-race: elder fetch vs delete — audio or warm NOT_FOUND, never crash", async () => {
  const client = createMockSilsilaClient({ storageKey: null, playerSecret: generateToken() });
  const created = await client.createMehfil(layerFor("dholak", "Host"), {
    audio: new Blob([new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 1])], { type: "audio/webm" }),
    contentType: "audio/webm",
    durationMs: 2000,
  });
  assert.ok(created.ok && created.creatorToken);
  if (!created.ok) return;
  const [elder, del] = await Promise.all([
    client.getElderAudio(created.id),
    client.deleteMehfil(created.id, created.creatorToken),
  ]);
  assert.ok(del.ok);
  assert.ok(elder.ok || (!elder.ok && elder.error === "NOT_FOUND" && warm(elder)));
  const after = await client.getElderAudio(created.id);
  assert.ok(!after.ok && after.error === "NOT_FOUND");
});

test("boundary abuse: tampered version, malformed/reused keys, secret rotation", async () => {
  const client = createMockSilsilaClient({ storageKey: null, playerSecret: generateToken() });
  const a = await client.createMehfil(layerFor("dholak", "Ayesha"));
  const b = await client.createMehfil(layerFor("dholak", "Bilal"));
  assert.ok(a.ok && b.ok);
  if (!a.ok || !b.ok) return;
  client.setPlayerSecret(generateToken());
  for (const version of [-1, 0, 999999, 1.5, Number.NaN]) {
    const res = await client.addLayer(a.id, version, layerFor("harmonium", "Guest"));
    assert.ok(!res.ok && warm(res), `version ${version}`);
  }
  // Idempotency key reused across mehfils: scoped per mehfil in mock/SQL
  // unique(mehfil, key), so both adds are independent.
  const sharedKey = crypto.randomUUID();
  client.setPlayerSecret(generateToken());
  const addA = await client.addLayer(a.id, 1, layerFor("harmonium", "GuestA"), sharedKey);
  client.setPlayerSecret(generateToken());
  const addB = await client.addLayer(b.id, 1, layerFor("harmonium", "GuestB"), sharedKey);
  assert.ok(addA.ok && addB.ok);
  // Secret rotation mid-chain: new secret = new player, can add next role
  client.setPlayerSecret(generateToken());
  const third = await client.addLayer(a.id, 2, layerFor("taali", "Chachi"));
  assert.ok(third.ok && third.status === "complete");
  // Window-edge timestamps
  const edge = await client.createMehfil({
    role: "taali", playerName: "Edge", areaLabel: "Kemari",
    events: [
      { t_ms: 0, role: "taali", sound: "taali", raw_offset_ms: -167 },
      { t_ms: 10666, role: "taali", sound: "taali", raw_offset_ms: 167 },
    ],
  });
  assert.ok(edge.ok);
});

test("storage corruption: junk local state resets to usable example path", async () => {
  const map = new Map<string, string>();
  const fake = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
    key: () => null,
    length: 0,
  };
  const original = globalThis.localStorage;
  Object.defineProperty(globalThis, "localStorage", { value: fake, configurable: true });
  try {
    for (const junk of [
      "not-json{{{",
      JSON.stringify({ nope: true }),
      JSON.stringify([null, 42, "x", { id: 123 }, { id: "abc", layers: "no" }]),
      JSON.stringify([{ id: "partial", layers: [], version: "NaN", status: 5 }]),
    ]) {
      map.set("silsila.mock.v1", junk);
      const client = createMockSilsilaClient({ playerSecret: generateToken() });
      const example = await client.getMehfil(EXAMPLE_MEHFIL_ID);
      assert.ok(example.ok && example.isExample && example.layers.length === 3, junk);
      const created = await client.createMehfil(layerFor("dholak", "Fresh"));
      assert.ok(created.ok, junk);
    }
  } finally {
    Object.defineProperty(globalThis, "localStorage", { value: original, configurable: true });
  }
});
