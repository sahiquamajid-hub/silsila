import assert from "node:assert/strict";
import test from "node:test";
import { EXAMPLE_MEHFIL_ID } from "./example.ts";
import { createMockSilsilaClient } from "./mock.ts";
import { generateToken } from "./tokens.ts";
import type { LayerInput } from "./types.ts";

const dholak: LayerInput = {
  role: "dholak",
  playerName: "Ayesha",
  areaLabel: "Lyari",
  events: [{ t_ms: 0, role: "dholak", sound: "dha", raw_offset_ms: 0 }],
};
const harmonium: LayerInput = {
  role: "harmonium",
  playerName: "Bilal",
  areaLabel: "My Mohalla", // free-text label accepted
  events: [{ t_ms: 0, role: "harmonium", sound: "sa", raw_offset_ms: 0 }],
};
const taali: LayerInput = {
  role: "taali",
  playerName: "Chachi",
  areaLabel: "Kemari",
  events: [{ t_ms: 0, role: "taali", sound: "taali", raw_offset_ms: 0 }],
};

test("mock: full chain create -> add -> add -> complete", async () => {
  const client = createMockSilsilaClient({ playerSecret: generateToken() });
  const created = await client.createMehfil(dholak);
  assert.ok(created.ok && created.creatorToken);
  if (!created.ok) return;

  client.setPlayerSecret(generateToken());
  const second = await client.addLayer(created.id, 1, harmonium);
  assert.ok(second.ok && second.version === 2);

  client.setPlayerSecret(generateToken());
  const third = await client.addLayer(created.id, 2, taali);
  assert.ok(third.ok && third.status === "complete" && third.layers.length === 3);

  const fourth = await client.addLayer(created.id, 3, {
    ...dholak,
    playerName: "Dana",
  });
  assert.ok(!fourth.ok && fourth.error === "LAYER_TAKEN");
});

test("mock: same player, existing role, stale version, idempotency", async () => {
  const secret = generateToken();
  const client = createMockSilsilaClient({ playerSecret: secret });
  const created = await client.createMehfil(dholak);
  assert.ok(created.ok);
  if (!created.ok) return;

  const same = await client.addLayer(created.id, 1, {
    ...harmonium,
    playerName: "Someone Else",
  });
  assert.ok(!same.ok && same.error === "SAME_PLAYER");

  client.setPlayerSecret(generateToken());
  const existing = await client.addLayer(created.id, 1, {
    ...dholak,
    playerName: "Bilal",
  });
  assert.ok(!existing.ok && existing.error === "LAYER_TAKEN");

  const stale = await client.addLayer(created.id, 99, harmonium);
  assert.ok(!stale.ok && stale.error === "VERSION_CONFLICT");

  const key = crypto.randomUUID();
  const added = await client.addLayer(created.id, 1, harmonium, key);
  assert.ok(added.ok);
  const retry = await client.addLayer(created.id, 1, harmonium, key);
  assert.ok(retry.ok && retry.duplicate && retry.layers.length === 2);
});

test("mock: race loser gets LAYER_TAKEN, one layer added", async () => {
  const client = createMockSilsilaClient({ playerSecret: generateToken() });
  const created = await client.createMehfil(dholak);
  assert.ok(created.ok);
  if (!created.ok) return;
  client.setPlayerSecret(generateToken());
  const [a, b] = await Promise.all([
    client.addLayer(created.id, 1, harmonium),
    client.addLayer(created.id, 1, { ...harmonium, playerName: "Racer" }),
  ]);
  assert.equal([a, b].filter((r) => r.ok).length, 1);
  const loser = [a, b].find((r) => !r.ok);
  assert.ok(loser && !loser.ok && loser.error === "LAYER_TAKEN");
  const state = await client.getMehfil(created.id);
  assert.ok(state.ok && state.layers.length === 2);
});

test("mock: example seeded, undeletable; creator delete generic errors", async () => {
  const client = createMockSilsilaClient({ playerSecret: generateToken() });
  const example = await client.getMehfil(EXAMPLE_MEHFIL_ID);
  assert.ok(example.ok && example.isExample && example.layers.length === 3);
  const delExample = await client.deleteMehfil(EXAMPLE_MEHFIL_ID, generateToken());
  assert.ok(!delExample.ok && delExample.error === "NOT_FOUND");

  const created = await client.createMehfil(dholak);
  assert.ok(created.ok && created.creatorToken);
  if (!created.ok) return;
  const wrong = await client.deleteMehfil(created.id, generateToken());
  assert.ok(!wrong.ok && wrong.error === "NOT_FOUND");
  const unknown = await client.getMehfil(crypto.randomUUID());
  assert.ok(!unknown.ok && unknown.error === "NOT_FOUND");
  const deleted = await client.deleteMehfil(created.id, created.creatorToken);
  assert.ok(deleted.ok && deleted.status === "deleted");
  const after = await client.getMehfil(created.id);
  assert.ok(!after.ok && after.error === "NOT_FOUND");
});

test("mock: elder metadata split from audio fetch", async () => {
  const client = createMockSilsilaClient({ playerSecret: generateToken() });
  const audio = new Blob([new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 1])], {
    type: "audio/webm",
  });
  const created = await client.createMehfil(dholak, {
    audio,
    contentType: "audio/webm",
    durationMs: 4000,
  });
  assert.ok(created.ok && created.elder?.contentType === "audio/webm");
  if (!created.ok) return;
  const fetched = await client.getElderAudio(created.id);
  assert.ok(fetched.ok && typeof fetched.audioBase64 === "string");
});

test("mock: every state carries a warm human next step, no raw code shown", async () => {
  const client = createMockSilsilaClient({ playerSecret: generateToken() });
  const example = await client.getMehfil(EXAMPLE_MEHFIL_ID);
  assert.ok(example.ok && example.nextStep && !example.nextStep.includes("_"));
  if (example.ok) {
    assert.deepEqual(
      example.layers.map((l) => l.areaLabel),
      ["Saddar", "Lyari", "North Nazimabad"],
    );
  }
  const missing = await client.getMehfil(crypto.randomUUID());
  assert.ok(!missing.ok && missing.title && missing.nextStep);
  const created = await client.createMehfil(dholak);
  assert.ok(created.ok && created.message?.includes("Harmonium"));
});
