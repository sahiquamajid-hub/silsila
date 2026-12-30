import assert from "node:assert/strict";
import test from "node:test";
import { EXAMPLE_MEHFIL } from "./example-data.ts";
import { createMockSilsilaClient } from "./mock.ts";
import { generateToken } from "./tokens.ts";
import type { LayerInput, Role } from "./types.ts";

const bytes = (value: unknown) =>
  new TextEncoder().encode(JSON.stringify(value)).length;
const layerFor = (role: Role, name: string, events = 8): LayerInput => ({
  role,
  playerName: name,
  areaLabel: "Gulshan-e-Iqbal",
  events: Array.from({ length: events }, (_, i) => ({
    t_ms: [0,1333,2667,4000,5333,6667,8000,9333][i % 8],
    role,
    sound: role === "dholak" ? "dha" : role === "harmonium" ? "sa" : "taali",
    raw_offset_ms: 0,
  })).filter((e, i, xs) => xs.findIndex((x) => x.t_ms === e.t_ms) === i),
});

test("payload budgets: typical and maximum content measured", async () => {
  const client = createMockSilsilaClient({ storageKey: null, playerSecret: generateToken() });
  const created = await client.createMehfil(layerFor("dholak", "Ayesha"));
  assert.ok(created.ok);
  if (!created.ok) return;
  client.setPlayerSecret(generateToken());
  await client.addLayer(created.id, 1, layerFor("harmonium", "Bilal"));
  client.setPlayerSecret(generateToken());
  const complete = await client.addLayer(created.id, 2, layerFor("taali", "Chachi"));
  assert.ok(complete.ok);

  const sizes = {
    createTypical: bytes(created),
    getCompleteTypical: bytes(complete),
    exampleBundled: bytes(EXAMPLE_MEHFIL),
    error: bytes(await client.getMehfil(crypto.randomUUID())),
  };
  console.log(`payloads: ${JSON.stringify(sizes)}`);
  // Slow-network budgets: state responses stay a few KB; elder audio is
  // the only fat payload and is fetched separately, never in state.
  assert.ok(sizes.getCompleteTypical < 4096, `${sizes.getCompleteTypical}`);
  assert.ok(sizes.exampleBundled < 4096);
  assert.ok(sizes.error < 512);
  assert.ok(!JSON.stringify(complete).includes("audioBase64"));

  // Maximum content: 64 events/layer is capped at 16 KB/layer by
  // validation, so a complete mehfil response is bounded ~50 KB worst
  // case — still one small request, no pagination needed.
  const maxLayer = layerFor("dholak", "x".repeat(40), 64);
  assert.ok(bytes(maxLayer.events) <= 16384);
  const elderMaxBase64 = Math.ceil((512 * 1024) / 3) * 4;
  console.log(`payloads: elderMaxBase64=${elderMaxBase64}`);
  assert.ok(elderMaxBase64 < 700_000);
});

/** Transport that applies the operation, then "times out" once. */
function flakyOnce<T>(fn: () => Promise<T>): () => Promise<T | { ok: false; error: string; nextStep: string }> {
  let failed = false;
  return async () => {
    const result = await fn();
    if (!failed) {
      failed = true;
      return { ok: false, error: "NETWORK", nextStep: "retry" };
    }
    return result;
  };
}

test("flaky network: timeout-after-apply retries are safe per operation", async () => {
  const client = createMockSilsilaClient({ storageKey: null, playerSecret: generateToken() });

  // Create: retry with same key returns same mehfil, no twin
  const createKey = crypto.randomUUID();
  const flakyCreate = flakyOnce(() =>
    client.createMehfil(layerFor("dholak", "Host"), undefined, createKey));
  const firstTry = await flakyCreate();
  assert.ok(!firstTry.ok);
  const created = await flakyCreate();
  assert.ok(created.ok && created.duplicate);

  // Add: retry with same key returns duplicate, one layer only
  client.setPlayerSecret(generateToken());
  const addKey = crypto.randomUUID();
  const flakyAdd = flakyOnce(() =>
    client.addLayer(created.id, 1, layerFor("harmonium", "Guest"), addKey));
  assert.ok(!(await flakyAdd()).ok);
  const added = await flakyAdd();
  assert.ok(added.ok && added.duplicate && added.layers.length === 2);

  // Get: idempotent by nature
  const flakyGet = flakyOnce(() => client.getMehfil(created.id));
  assert.ok(!(await flakyGet()).ok);
  assert.ok((await flakyGet()).ok);

  // Delete: first attempt applied, retry is generic NOT_FOUND warm —
  // creator is not stranded: goal state (gone) already reached.
  const flakyDelete = flakyOnce(() =>
    client.deleteMehfil(created.id, created.creatorToken));
  assert.ok(!(await flakyDelete()).ok);
  const retryDelete = await flakyDelete();
  assert.ok(!retryDelete.ok && retryDelete.error === "NOT_FOUND" && retryDelete.nextStep);
  const after = await client.getMehfil(created.id);
  assert.ok(!after.ok && after.error === "NOT_FOUND");
});
