import assert from "node:assert/strict";
import test from "node:test";
import { ELDER_FALLBACK_MAX_BYTES } from "./constants.ts";
import { EXAMPLE_MEHFIL_ID } from "./example.ts";
import { createMockSilsilaClient } from "./mock.ts";
import { generateToken } from "./tokens.ts";
import type { ElderInput, LayerInput, Role } from "./types.ts";
import { validateElderInput } from "./validation.ts";

const layerFor = (role: Role, name: string): LayerInput => ({
  role, playerName: name, areaLabel: "Lyari",
  events: [{ t_ms: 0, role,
    sound: role === "dholak" ? "dha" : role === "harmonium" ? "sa" : "taali",
    raw_offset_ms: 0 }],
});
const elder = (size = 5): ElderInput => ({
  audio: new Blob(
    [Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3, ...new Array(Math.max(0, size - 4)).fill(1)])],
    { type: "audio/webm" }),
  contentType: "audio/webm",
  durationMs: 3000,
});

test("attach elder after create: happy, duplicate, second, wrong token, example", async () => {
  const client = createMockSilsilaClient({ storageKey: null, playerSecret: generateToken() });
  const created = await client.createMehfil(layerFor("dholak", "Host"));
  assert.ok(created.ok && created.creatorToken && !created.elder);
  if (!created.ok) return;
  const key = crypto.randomUUID();
  const attached = await client.attachElder(created.id, elder(), created.creatorToken, key);
  assert.ok(attached.ok && attached.elder?.contentType === "audio/webm");
  assert.equal(attached.ok && attached.version, 2);
  const retry = await client.attachElder(created.id, elder(), created.creatorToken, key);
  assert.ok(retry.ok && retry.duplicate);
  const second = await client.attachElder(
    created.id, elder(), created.creatorToken, crypto.randomUUID());
  assert.ok(!second.ok && second.error === "VALIDATION" && second.nextStep);
  const fetched = await client.getElderAudio(created.id);
  assert.ok(fetched.ok && fetched.audioBase64);

  const fresh = await client.createMehfil(layerFor("dholak", "Host2"));
  assert.ok(fresh.ok);
  if (fresh.ok) {
    const wrong = await client.attachElder(fresh.id, elder(), generateToken());
    assert.ok(!wrong.ok && wrong.error === "NOT_FOUND" && wrong.nextStep);
  }
  const example = await client.attachElder(EXAMPLE_MEHFIL_ID, elder(), generateToken());
  assert.ok(!example.ok && example.error === "NOT_FOUND");
});

test("attach elder races: vs add-layer, vs delete, after completion", async () => {
  const client = createMockSilsilaClient({ storageKey: null, playerSecret: generateToken() });
  const created = await client.createMehfil(layerFor("dholak", "Host"));
  assert.ok(created.ok && created.creatorToken);
  if (!created.ok) return;
  client.setPlayerSecret(generateToken());
  const [attach, add] = await Promise.all([
    client.attachElder(created.id, elder(), created.creatorToken, crypto.randomUUID()),
    client.addLayer(created.id, 1, layerFor("harmonium", "Guest")),
  ]);
  // Attach bumps version, so add may see VERSION_CONFLICT — both warm,
  // elder present either way, no corruption.
  assert.ok(attach.ok && attach.elder);
  assert.ok(add.ok || (!add.ok && add.nextStep));
  const state = await client.getMehfil(created.id);
  assert.ok(state.ok && state.elder);

  // After completion attach is allowed (garnish) on a fresh mehfil
  const c2 = await client.createMehfil(layerFor("dholak", "A"));
  assert.ok(c2.ok && c2.creatorToken);
  if (!c2.ok) return;
  client.setPlayerSecret(generateToken());
  await client.addLayer(c2.id, 1, layerFor("harmonium", "B"));
  client.setPlayerSecret(generateToken());
  const done = await client.addLayer(c2.id, 2, layerFor("taali", "C"));
  assert.ok(done.ok && done.status === "complete");
  const late = await client.attachElder(c2.id, elder(), c2.creatorToken);
  assert.ok(late.ok && late.elder && late.status === "complete");

  // Attach vs delete: one consistent outcome
  const c3 = await client.createMehfil(layerFor("dholak", "D"));
  assert.ok(c3.ok && c3.creatorToken);
  if (!c3.ok) return;
  const [att, del] = await Promise.all([
    client.attachElder(c3.id, elder(), c3.creatorToken),
    client.deleteMehfil(c3.id, c3.creatorToken),
  ]);
  assert.ok(del.ok);
  assert.ok(att.ok || (!att.ok && att.error === "NOT_FOUND"));
  const after = await client.getElderAudio(c3.id);
  assert.ok(!after.ok && after.error === "NOT_FOUND");
});

test("elder cap fallback variant: 256 KB switch validated", async () => {
  assert.equal(ELDER_FALLBACK_MAX_BYTES, 256 * 1024);
  assert.ok(await validateElderInput(elder(ELDER_FALLBACK_MAX_BYTES), ELDER_FALLBACK_MAX_BYTES));
  assert.ok(!(await validateElderInput(
    elder(ELDER_FALLBACK_MAX_BYTES + 1), ELDER_FALLBACK_MAX_BYTES)));
  // Default cap still accepts above fallback
  assert.ok(await validateElderInput(elder(ELDER_FALLBACK_MAX_BYTES + 1)));
});
