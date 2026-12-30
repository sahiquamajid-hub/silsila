import assert from "node:assert/strict";
import test from "node:test";
import { EXAMPLE_MEHFIL_ID } from "./example.ts";
import { createMockSilsilaClient } from "./mock.ts";
import { generateToken } from "./tokens.ts";
import type { LayerInput, Role } from "./types.ts";

/**
 * Deterministic replay pack R1-R9 (see verification/replay-pack.md).
 * Same assertions re-run at integration and, via access-matrix.mjs,
 * against preview on activation day.
 */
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

test("replay R1-R9 deterministic scenarios", async () => {
  const client = createMockSilsilaClient({ storageKey: null, playerSecret: generateToken() });

  // R1 happy path with elder
  const createKey = "00000000-0000-4000-8000-0000000000r1".replace("r", "a");
  const created = await client.createMehfil(layerFor("dholak", "Host"), {
    audio: new Blob([new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 1])], { type: "audio/webm" }),
    contentType: "audio/webm",
    durationMs: 2000,
  }, createKey);
  assert.ok(created.ok && created.elder && created.creatorToken);
  if (!created.ok) return;

  // R4 create retry
  const dupCreate = await client.createMehfil(layerFor("dholak", "Host"), undefined, createKey);
  assert.ok(dupCreate.ok && dupCreate.id === created.id && dupCreate.duplicate);

  // R2 same player
  const same = await client.addLayer(created.id, 1, layerFor("harmonium", "Other"));
  assert.ok(!same.ok && same.error === "SAME_PLAYER");

  // R5 add retry
  client.setPlayerSecret(generateToken());
  const addKey = crypto.randomUUID();
  const added = await client.addLayer(created.id, 1, layerFor("harmonium", "Guest"), addKey);
  const dupAdd = await client.addLayer(created.id, 1, layerFor("harmonium", "Guest"), addKey);
  assert.ok(added.ok && dupAdd.ok && dupAdd.duplicate && dupAdd.layers.length === 2);

  client.setPlayerSecret(generateToken());
  const complete = await client.addLayer(created.id, 2, layerFor("taali", "Chachi"));
  assert.ok(complete.ok && complete.status === "complete");

  // R3 race for taken role
  const racers = await Promise.all(
    Array.from({ length: 10 }, (_, i) =>
      client.addLayer(created.id, 3, layerFor("dholak", `R${i}`))));
  assert.ok(racers.every((r) => !r.ok && r.error === "LAYER_TAKEN"));

  // R7 example
  const example = await client.getMehfil(EXAMPLE_MEHFIL_ID);
  assert.ok(example.ok && example.isExample);
  const exDelete = await client.deleteMehfil(EXAMPLE_MEHFIL_ID, generateToken());
  assert.ok(!exDelete.ok && exDelete.error === "NOT_FOUND");

  // R8 elder invalid
  const badElder = await client.createMehfil(layerFor("dholak", "Bad"), {
    audio: new Blob([new Uint8Array([9, 9, 9, 9])], { type: "audio/webm" }),
    contentType: "audio/webm",
    durationMs: 1000,
  });
  assert.ok(!badElder.ok && badElder.error === "VALIDATION");

  // R6 + R9 delete completeness / generic errors
  const wrong = await client.deleteMehfil(created.id, generateToken());
  const unknown = await client.getMehfil(crypto.randomUUID());
  assert.ok(!wrong.ok && !unknown.ok && wrong.error === unknown.error);
  const del = await client.deleteMehfil(created.id, created.creatorToken);
  assert.ok(del.ok);
  const after = await client.getMehfil(created.id);
  assert.ok(!after.ok && after.error === "NOT_FOUND");
  const elderAfter = await client.getElderAudio(created.id);
  assert.ok(!elderAfter.ok && elderAfter.error === "NOT_FOUND");
});
