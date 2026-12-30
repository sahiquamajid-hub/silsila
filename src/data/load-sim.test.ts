import assert from "node:assert/strict";
import test from "node:test";
import { createMockSilsilaClient } from "./mock.ts";
import { generateToken } from "./tokens.ts";
import type { LayerInput, Role } from "./types.ts";

/**
 * Local load simulation on the mock — behaviour and timing only.
 * No cloud claims: the real backend's limits are Basic-plan bound and
 * UNVERIFIED until activation.
 */
const layerFor = (role: Role, name: string): LayerInput => ({
  role,
  playerName: name,
  areaLabel: "Lyari",
  events: [
    {
      t_ms: 0,
      role,
      sound: role === "dholak" ? "dha" : role === "harmonium" ? "sa" : "taali",
      raw_offset_ms: 0,
    },
  ],
});

test("load: 200 mehfils through full chain", async () => {
  const client = createMockSilsilaClient({
    storageKey: null,
    playerSecret: generateToken(),
  });
  const start = performance.now();
  let complete = 0;
  for (let i = 0; i < 200; i++) {
    client.setPlayerSecret(generateToken());
    const created = await client.createMehfil(layerFor("dholak", `P${i}a`));
    assert.ok(created.ok);
    if (!created.ok) continue;
    client.setPlayerSecret(generateToken());
    const second = await client.addLayer(created.id, 1, layerFor("harmonium", `P${i}b`));
    assert.ok(second.ok);
    client.setPlayerSecret(generateToken());
    const third = await client.addLayer(created.id, 2, layerFor("taali", `P${i}c`));
    assert.ok(third.ok && third.status === "complete");
    complete++;
  }
  const ms = performance.now() - start;
  console.log(`load: 200 full chains in ${ms.toFixed(0)}ms (${(ms / 200).toFixed(1)}ms/chain)`);
  assert.equal(complete, 200);
  assert.ok(ms < 30_000, `suspiciously slow: ${ms}ms`);
});

test("load: race storm — 50 racers, exactly one wins the role", async () => {
  const client = createMockSilsilaClient({
    storageKey: null,
    playerSecret: generateToken(),
  });
  const created = await client.createMehfil(layerFor("dholak", "Host"));
  assert.ok(created.ok);
  if (!created.ok) return;
  client.setPlayerSecret(generateToken());
  const start = performance.now();
  const results = await Promise.all(
    Array.from({ length: 50 }, (_, i) =>
      client.addLayer(created.id, 1, layerFor("harmonium", `Racer${i}`)),
    ),
  );
  const ms = performance.now() - start;
  const winners = results.filter((r) => r.ok);
  const losers = results.filter((r) => !r.ok && r.error === "LAYER_TAKEN");
  console.log(`load: 50-racer storm in ${ms.toFixed(0)}ms, winners=${winners.length}`);
  assert.equal(winners.length, 1);
  assert.equal(losers.length, 49);
  const state = await client.getMehfil(created.id);
  assert.ok(state.ok && state.layers.length === 2);
});
