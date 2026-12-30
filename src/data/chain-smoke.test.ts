import assert from "node:assert/strict";
import test from "node:test";
import { EXAMPLE_MEHFIL_ID } from "./example.ts";
import { createMockSilsilaClient } from "./mock.ts";
import { generateToken } from "./tokens.ts";

/**
 * Local chain smoke scenario — mirrors verification/local-chain-smoke.md
 * step for step. Run with the rest of the suite; each step asserts the
 * expected result the doc promises integration.
 */
test("smoke: create -> share -> add -> complete -> example -> elder -> delete", async () => {
  const client = createMockSilsilaClient({
    storageKey: null,
    playerSecret: generateToken(),
  });

  // 1. Create with elder placeholder
  const elderAudio = new Blob([new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 9])], {
    type: "audio/webm",
  });
  const created = await client.createMehfil(
    {
      role: "dholak",
      playerName: "Ayesha",
      areaLabel: "Lyari",
      events: [{ t_ms: 0, role: "dholak", sound: "dha", raw_offset_ms: 12 }],
    },
    { audio: elderAudio, contentType: "audio/webm", durationMs: 3000 },
  );
  assert.ok(created.ok && created.creatorToken);
  if (!created.ok) return;
  assert.equal(created.status, "collecting");
  assert.deepEqual(created.missingRoles, ["harmonium", "taali"]);
  assert.ok(created.elder && created.nextStep);

  // 2. Share link target resolves: /m/<id>
  const shared = await client.getMehfil(created.id);
  assert.ok(shared.ok && shared.layers.length === 1);

  // 3. Second player adds harmonium
  client.setPlayerSecret(generateToken());
  const second = await client.addLayer(created.id, shared.ok ? shared.version : 1, {
    role: "harmonium",
    playerName: "Bilal",
    areaLabel: "Saddar",
    events: [{ t_ms: 0, role: "harmonium", sound: "sa", raw_offset_ms: -8 }],
  });
  assert.ok(second.ok && second.missingRoles.length === 1);

  // 4. Third player completes with taali
  client.setPlayerSecret(generateToken());
  const third = await client.addLayer(created.id, 2, {
    role: "taali",
    playerName: "Chachi",
    areaLabel: "North Nazimabad",
    events: [{ t_ms: 0, role: "taali", sound: "taali", raw_offset_ms: 0 }],
  });
  assert.ok(third.ok && third.status === "complete" && third.layers.length === 3);
  assert.ok(third.nextStep?.includes("Capsule"));

  // 5. Example playback data
  const example = await client.getMehfil(EXAMPLE_MEHFIL_ID);
  assert.ok(example.ok && example.isExample && example.status === "complete");
  if (example.ok) {
    assert.deepEqual(
      example.layers.map((l) => l.areaLabel),
      ["Saddar", "Lyari", "North Nazimabad"],
    );
    assert.ok(example.layers.every((l) => l.events.length > 0));
  }

  // 6. Elder placeholder fetch (separate from state)
  const elder = await client.getElderAudio(created.id);
  assert.ok(elder.ok && elder.contentType === "audio/webm" && elder.audioBase64);

  // 7. Creator delete; afterwards generic NOT_FOUND with warm message
  const deleted = await client.deleteMehfil(created.id, created.creatorToken);
  assert.ok(deleted.ok && deleted.status === "deleted");
  const after = await client.getMehfil(created.id);
  assert.ok(!after.ok && after.error === "NOT_FOUND" && after.nextStep);
});
