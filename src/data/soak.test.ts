import assert from "node:assert/strict";
import test from "node:test";
import { EXAMPLE_MEHFIL } from "./example-data.ts";
import { EXAMPLE_MEHFIL_ID } from "./example.ts";
import { createMockSilsilaClient } from "./mock.ts";
import { generateToken } from "./tokens.ts";
import type { LayerInput, Role } from "./types.ts";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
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
const ROLES: Role[] = ["dholak", "harmonium", "taali"];

test("soak: 3000 mixed ops, invariants throughout", async () => {
  const r = rng(2026);
  const client = createMockSilsilaClient({ storageKey: null, playerSecret: generateToken() });
  const live = new Map<string, { version: number; token?: string }>();
  const deleted = new Set<string>();
  let ops = 0;
  const start = performance.now();

  const checkWarm = (res: { ok: boolean; nextStep?: string; message?: string }) => {
    assert.ok(res.nextStep, "every result carries a next step");
    assert.ok(!/NOT_FOUND|LAYER_TAKEN|VALIDATION|SAME_PLAYER/.test(res.message ?? ""));
  };

  for (let i = 0; i < 3000; i++) {
    const roll = r();
    if (roll < 0.3 || live.size === 0) {
      client.setPlayerSecret(generateToken());
      const key = crypto.randomUUID();
      const res = await client.createMehfil(
        layerFor(ROLES[Math.floor(r() * 3)], `P${i}`), undefined, key);
      checkWarm(res);
      if (res.ok) live.set(res.id, { version: res.version, token: res.creatorToken });
    } else {
      const ids = [...live.keys()];
      const id = ids[Math.floor(r() * ids.length)];
      const entry = live.get(id)!;
      if (roll < 0.65) {
        if (r() < 0.8) client.setPlayerSecret(generateToken());
        const res = await client.addLayer(
          id, entry.version, layerFor(ROLES[Math.floor(r() * 3)], `Q${i}`));
        checkWarm(res);
        if (res.ok) {
          entry.version = res.version;
          assert.equal(new Set(res.layers.map((l) => l.role)).size, res.layers.length);
          assert.deepEqual(res.layers.map((l) => l.position),
            res.layers.map((_, idx) => idx + 1));
          assert.ok(res.layers.length <= 3);
        }
      } else if (roll < 0.8) {
        const res = await client.getMehfil(id);
        checkWarm(res);
        assert.ok(res.ok && res.status !== "deleted");
      } else if (roll < 0.9 && entry.token) {
        const res = await client.deleteMehfil(id, entry.token);
        checkWarm(res);
        if (res.ok) {
          live.delete(id);
          deleted.add(id);
        }
      } else {
        const res = await client.getElderAudio(id);
        assert.ok(res.ok || res.nextStep);
      }
    }
    ops++;
    if (i % 500 === 499) {
      // Deleted stays deleted; example untouched
      for (const id of [...deleted].slice(-5)) {
        const res = await client.getMehfil(id);
        assert.ok(!res.ok && res.error === "NOT_FOUND");
      }
      const example = await client.getMehfil(EXAMPLE_MEHFIL_ID);
      assert.ok(example.ok && example.layers.length === 3 && example.status === "complete");
    }
  }
  const ms = performance.now() - start;
  console.log(`soak: ${ops} ops in ${ms.toFixed(0)}ms, live=${live.size} deleted=${deleted.size}`);
  assert.equal(ops, 3000);
});

test("delete completeness: nothing retrievable through any client path", async () => {
  const client = createMockSilsilaClient({ storageKey: null, playerSecret: generateToken() });
  const key = crypto.randomUUID();
  const created = await client.createMehfil(layerFor("dholak", "Host"), {
    audio: new Blob([new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 7])], { type: "audio/webm" }),
    contentType: "audio/webm",
    durationMs: 2000,
  }, key);
  assert.ok(created.ok && created.creatorToken && created.elder);
  if (!created.ok) return;
  client.setPlayerSecret(generateToken());
  const added = await client.addLayer(created.id, 1, layerFor("harmonium", "Guest"));
  assert.ok(added.ok);

  const del = await client.deleteMehfil(created.id, created.creatorToken);
  assert.ok(del.ok && del.status === "deleted" && del.layers.length === 0 && !del.elder);

  const get = await client.getMehfil(created.id);
  assert.ok(!get.ok && get.error === "NOT_FOUND" && get.nextStep);
  const elder = await client.getElderAudio(created.id);
  assert.ok(!elder.ok && elder.error === "NOT_FOUND");
  const add = await client.addLayer(created.id, 2, layerFor("taali", "Late"));
  assert.ok(!add.ok && add.error === "NOT_FOUND");
  // Duplicate-create must not resurrect the deleted mehfil or its data
  const dup = await client.createMehfil(layerFor("dholak", "Host"), undefined, key);
  assert.ok(!dup.ok && dup.error === "VALIDATION" && dup.nextStep);
  const delAgain = await client.deleteMehfil(created.id, created.creatorToken);
  assert.ok(!delAgain.ok && delAgain.error === "NOT_FOUND");
});

test("example parity: bundled, mock and messages identical", async () => {
  const client = createMockSilsilaClient({ storageKey: null, playerSecret: generateToken() });
  const fromMock = await client.getMehfil(EXAMPLE_MEHFIL_ID);
  assert.ok(fromMock.ok);
  if (!fromMock.ok) return;
  assert.deepEqual(fromMock.layers, EXAMPLE_MEHFIL.layers);
  assert.deepEqual(
    fromMock.layers.map((l) => l.areaLabel),
    ["Saddar", "Lyari", "North Nazimabad"],
  );
  assert.equal(fromMock.title, EXAMPLE_MEHFIL.title);
  assert.equal(fromMock.message, EXAMPLE_MEHFIL.message);
  assert.equal(fromMock.nextStep, EXAMPLE_MEHFIL.nextStep);
  assert.equal(fromMock.status, EXAMPLE_MEHFIL.status);
  assert.equal(fromMock.isExample, true);
  // Event-for-event vs seed is audit-checked (contract-audit.mjs).
  assert.deepEqual(
    EXAMPLE_MEHFIL.layers.map((l) => l.events.length),
    [12, 8, 4],
  );
});
