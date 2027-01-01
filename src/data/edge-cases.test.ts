import assert from "node:assert/strict";
import test from "node:test";
import { parseRpcResult } from "./rpc-result.ts";
import { EXAMPLE_MEHFIL_ID } from "./example.ts";
import { ERROR_MESSAGES } from "./messages.ts";
import { createMockSilsilaClient } from "./mock.ts";
import { generateToken } from "./tokens.ts";
import type { LayerInput } from "./types.ts";
import {
  quantizeToHalfMatra,
  validateEvents,
  validateLayerInput,
  validateText,
} from "./validation.ts";

const layer = (over: Partial<LayerInput> = {}): LayerInput => ({
  role: "dholak",
  playerName: "Ayesha",
  areaLabel: "Lyari",
  events: [{ t_ms: 0, role: "dholak", sound: "dha", raw_offset_ms: 0 }],
  ...over,
});

test("edge: text validation rejects control/bidi/empty/overlong", () => {
  assert.ok(validateText("Gulshan-e-Iqbal"));
  assert.ok(!validateText(""));
  assert.ok(!validateText("   "));
  assert.ok(!validateText("x".repeat(41)));
  assert.ok(!validateText("bad\u0007name"));
  assert.ok(!validateText("spoof\u202Ename"));
  assert.ok(!validateText("line\nbreak"));
});

test("edge: events reject extra keys, dupes, unsorted, off-grid, wrong role/sound", () => {
  const ev = { t_ms: 0, role: "dholak" as const, sound: "dha", raw_offset_ms: 0 };
  assert.ok(validateEvents("dholak", [ev]));
  assert.ok(!validateEvents("dholak", [{ ...ev, extra: 1 } as never]));
  assert.ok(!validateEvents("dholak", [ev, ev]));
  assert.ok(
    !validateEvents("dholak", [
      { ...ev, t_ms: 667, sound: "ge" },
      { ...ev, t_ms: 0 },
    ]),
  );
  assert.ok(!validateEvents("dholak", [{ ...ev, t_ms: 100 }]));
  assert.ok(!validateEvents("dholak", [{ ...ev, t_ms: 10667 }]));
  assert.ok(!validateEvents("dholak", [{ ...ev, raw_offset_ms: 168 }]));
  assert.ok(!validateEvents("harmonium", [ev]));
  assert.ok(!validateEvents("dholak", [{ ...ev, sound: "taali" }]));
  assert.ok(!validateEvents("dholak", []));
  assert.ok(
    !validateEvents(
      "taali",
      Array.from({ length: 65 }, (_, i) => ({
        t_ms: Math.min(i * 333, 10666),
        role: "taali" as const,
        sound: "taali",
        raw_offset_ms: 0,
      })),
    ),
  );
});

test("edge: quantize clamps to window and grid", () => {
  assert.equal(quantizeToHalfMatra(-500), 0);
  assert.equal(quantizeToHalfMatra(99999), 10666); // clamps to MAX_T_MS
  assert.equal(quantizeToHalfMatra(160), 0);
  assert.equal(quantizeToHalfMatra(170), 333);
});

test("edge: every error message is warm and leaks no raw code", () => {
  for (const [code, msg] of Object.entries(ERROR_MESSAGES)) {
    assert.ok(msg.title && msg.message && msg.nextStep, code);
    assert.ok(!`${msg.title} ${msg.message} ${msg.nextStep}`.includes(code), code);
  }
});

test("edge: rpc result wrappings all parse, garbage does not", () => {
  const obj = { ok: true, id: "x" };
  assert.deepEqual(parseRpcResult(obj, "get_mehfil"), obj);
  assert.deepEqual(parseRpcResult([obj], "get_mehfil"), obj);
  assert.deepEqual(parseRpcResult(JSON.stringify(obj), "get_mehfil"), obj);
  assert.deepEqual(parseRpcResult({ get_mehfil: obj }, "get_mehfil"), obj);
  assert.deepEqual(
    parseRpcResult({ get_mehfil: JSON.stringify(obj) }, "get_mehfil"),
    obj,
  );
  assert.equal(parseRpcResult(null, "get_mehfil"), null);
  assert.equal(parseRpcResult("not json", "get_mehfil"), null);
  assert.equal(parseRpcResult({ other: 1 }, "get_mehfil"), null);
});

test("edge: mock abuse paths — example add, elder caps, delete cooling-off", async () => {
  const client = createMockSilsilaClient({
    storageKey: null,
    playerSecret: generateToken(),
  });
  const addExample = await client.addLayer(EXAMPLE_MEHFIL_ID, 3, layer());
  assert.ok(!addExample.ok && addExample.error === "LAYER_TAKEN");

  const badElder = await client.createMehfil(layer(), {
    audio: new Blob([new Uint8Array([1, 2, 3, 4])], { type: "audio/webm" }),
    contentType: "audio/webm",
    durationMs: 3000,
  });
  assert.ok(!badElder.ok && badElder.error === "VALIDATION");

  const bigElder = await client.createMehfil(layer(), {
    audio: new Blob([new Uint8Array(512 * 1024 + 1)], { type: "audio/webm" }),
    contentType: "audio/webm",
    durationMs: 3000,
  });
  assert.ok(!bigElder.ok && bigElder.error === "VALIDATION");

  const created = await client.createMehfil(layer());
  assert.ok(created.ok && created.creatorToken);
  if (!created.ok) return;
  for (let i = 0; i < 5; i++) {
    const wrong = await client.deleteMehfil(created.id, generateToken());
    assert.ok(!wrong.ok && wrong.error === "NOT_FOUND");
  }
  const cooled = await client.deleteMehfil(created.id, generateToken());
  assert.ok(!cooled.ok && cooled.error === "TRY_LATER" && cooled.nextStep);

  const noElder = await client.getElderAudio(created.id);
  assert.ok(!noElder.ok && noElder.error === "NOT_FOUND" && noElder.nextStep);
});

test("edge: same-player by normalised name, stale version carries fresh state", async () => {
  const client = createMockSilsilaClient({
    storageKey: null,
    playerSecret: generateToken(),
  });
  const created = await client.createMehfil(layer());
  assert.ok(created.ok);
  if (!created.ok) return;
  client.setPlayerSecret(generateToken());
  const sameName = await client.addLayer(created.id, 1, {
    role: "harmonium",
    playerName: "  AYESHA ",
    areaLabel: "Saddar",
    events: [{ t_ms: 0, role: "harmonium", sound: "sa", raw_offset_ms: 0 }],
  });
  assert.ok(!sameName.ok && sameName.error === "SAME_PLAYER");

  const stale = await client.addLayer(created.id, 42, {
    role: "harmonium",
    playerName: "Bilal",
    areaLabel: "Saddar",
    events: [{ t_ms: 0, role: "harmonium", sound: "sa", raw_offset_ms: 0 }],
  });
  assert.ok(
    !stale.ok &&
      stale.error === "VERSION_CONFLICT" &&
      stale.version === 1 &&
      stale.missingRoles?.includes("harmonium"),
  );
});

test("edge: invalid layer inputs never reach storage", async () => {
  const client = createMockSilsilaClient({
    storageKey: null,
    playerSecret: generateToken(),
  });
  assert.ok(!validateLayerInput(layer({ playerName: "" })));
  const bad = await client.createMehfil(layer({ areaLabel: "x".repeat(41) }));
  assert.ok(!bad.ok && bad.error === "VALIDATION" && bad.nextStep);
  const unknown = await client.getMehfil("not-a-uuid");
  assert.ok(!unknown.ok && unknown.error === "NOT_FOUND");
});
