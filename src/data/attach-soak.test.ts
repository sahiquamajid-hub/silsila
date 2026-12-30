import assert from "node:assert/strict";
import test from "node:test";
import { createMockSilsilaClient } from "./mock.ts";
import { generateToken } from "./tokens.ts";
import type { ElderInput, LayerInput, Role } from "./types.ts";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
const layerFor = (role: Role, name: string): LayerInput => ({
  role, playerName: name, areaLabel: "Lyari",
  events: [{ t_ms: 0, role,
    sound: role === "dholak" ? "dha" : role === "harmonium" ? "sa" : "taali",
    raw_offset_ms: 0 }],
});
const elder = (): ElderInput => ({
  audio: new Blob([new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 3])], { type: "audio/webm" }),
  contentType: "audio/webm",
  durationMs: 2500,
});

test("attach soak: 500 mehfils, attach/add/delete mixed, invariants hold", async () => {
  const r = rng(555);
  const client = createMockSilsilaClient({ storageKey: null, playerSecret: generateToken() });
  let attached = 0;
  let deleted = 0;
  const start = performance.now();
  for (let i = 0; i < 500; i++) {
    client.setPlayerSecret(generateToken());
    const created = await client.createMehfil(layerFor("dholak", `H${i}`));
    assert.ok(created.ok && created.creatorToken);
    if (!created.ok) continue;
    const key = crypto.randomUUID();
    // Concurrent attach storm: same key, 5 racers
    const storm = await Promise.all(
      Array.from({ length: 5 }, () =>
        client.attachElder(created.id, elder(), created.creatorToken, key)));
    assert.ok(storm.every((x) => x.ok && x.elder));
    assert.equal(storm.filter((x) => x.ok && x.duplicate).length, 4);
    attached++;
    if (r() < 0.5) {
      client.setPlayerSecret(generateToken());
      const state = await client.getMehfil(created.id);
      assert.ok(state.ok && state.elder);
      if (state.ok) {
        const add = await client.addLayer(
          created.id, state.version, layerFor("harmonium", `G${i}`));
        assert.ok(add.ok && add.elder);
      }
    }
    if (r() < 0.3) {
      const del = await client.deleteMehfil(created.id, created.creatorToken);
      assert.ok(del.ok);
      deleted++;
      const after = await client.getElderAudio(created.id);
      assert.ok(!after.ok && after.error === "NOT_FOUND");
    }
  }
  const ms = performance.now() - start;
  console.log(`attach soak: 500 mehfils, ${attached} attached, ${deleted} deleted, ${ms.toFixed(0)}ms`);
  assert.equal(attached, 500);
});
