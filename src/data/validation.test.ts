/**
 * Pure-logic tests (no backend). Run with Node's built-in runner once the
 * project tooling is in place, e.g. `node --test src/data/validation.test.ts`
 * on Node 24 (type stripping), adjusting import extensions if needed.
 */
import assert from "node:assert/strict";
import test from "node:test";
import {
  HALF_MATRA_MS,
  LAYER_WINDOW_MS,
  MAX_T_MS,
} from "./constants.ts";
import { generateToken, sha256Hex } from "./tokens.ts";
import {
  isOnHalfMatraGrid,
  normalizeName,
  quantizeToHalfMatra,
  validateElderInput,
  validateEvents,
  validateLayerInput,
  validateText,
} from "./validation.ts";
import type { LayerEvent } from "./types.ts";

const dha = (t_ms: number): LayerEvent => ({
  t_ms,
  role: "dholak",
  sound: "dha",
  raw_offset_ms: 0,
});

test("keherwa timing: 90 BPM, 2 cycles", () => {
  assert.equal(Math.round(LAYER_WINDOW_MS), 10667);
  assert.equal(MAX_T_MS, 10666);
  assert.ok(Math.abs(HALF_MATRA_MS - 333.3333) < 0.001);
  assert.equal(quantizeToHalfMatra(0), 0);
  assert.equal(quantizeToHalfMatra(340), 333);
  assert.equal(quantizeToHalfMatra(1000), 1000);
  assert.ok(isOnHalfMatraGrid(10667 - 1)); // last half-matra slot, rounded
  assert.ok(!isOnHalfMatraGrid(500)); // between grid points
});

test("events validation", () => {
  assert.ok(validateEvents("dholak", [dha(0), dha(667), dha(1333)]));
  assert.ok(!validateEvents("dholak", []));
  assert.ok(!validateEvents("dholak", [dha(500)])); // off grid
  assert.ok(!validateEvents("dholak", [dha(10667)])); // past window
  assert.ok(!validateEvents("dholak", [dha(667), dha(0)])); // unsorted
  assert.ok(!validateEvents("dholak", [dha(0), dha(0)])); // duplicate
  assert.ok(
    !validateEvents("dholak", [{ ...dha(0), sound: "sa" }]), // wrong role sound
  );
  assert.ok(
    !validateEvents("dholak", [{ ...dha(0), raw_offset_ms: 168 }]),
  );
  assert.ok(
    !validateEvents("dholak", [
      { ...dha(0), extra: 1 } as LayerEvent,
    ]),
  );
  assert.ok(
    validateEvents("taali", [
      { t_ms: 0, role: "taali", sound: "taali", raw_offset_ms: 5 },
    ]),
  );
});

test("layer input + text validation", () => {
  assert.ok(
    validateLayerInput({
      role: "harmonium",
      playerName: "  Ayesha  ",
      areaLabel: "Other",
      events: [{ t_ms: 0, role: "harmonium", sound: "sa", raw_offset_ms: -10 }],
    }),
  );
  // Free-text area labels are accepted (label only, never exact location);
  // empty/overlong/control-char labels are rejected.
  assert.ok(
    validateLayerInput({
      role: "harmonium",
      playerName: "Ayesha",
      areaLabel: "My Mohalla",
      events: [{ t_ms: 0, role: "harmonium", sound: "sa", raw_offset_ms: 0 }],
    }),
  );
  assert.ok(
    !validateLayerInput({
      role: "harmonium",
      playerName: "Ayesha",
      areaLabel: "   ",
      events: [{ t_ms: 0, role: "harmonium", sound: "sa", raw_offset_ms: 0 }],
    }),
  );
  assert.ok(
    !validateLayerInput({
      role: "harmonium",
      playerName: "Ayesha",
      areaLabel: "x".repeat(41),
      events: [{ t_ms: 0, role: "harmonium", sound: "sa", raw_offset_ms: 0 }],
    }),
  );
  assert.ok(validateText("Bilal"));
  assert.ok(!validateText(""));
  assert.ok(!validateText("x".repeat(41)));
  assert.ok(!validateText("bad\u202ename"));
  assert.equal(normalizeName("  Ayesha   Khan "), "ayesha khan");
});

test("elder validation: type, magic bytes, caps", async () => {
  const webm = new Blob([new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 1, 2])], {
    type: "audio/webm",
  });
  assert.ok(
    await validateElderInput({
      audio: webm,
      contentType: "audio/webm",
      durationMs: 5000,
    }),
  );
  assert.ok(
    !(await validateElderInput({
      audio: webm,
      contentType: "audio/ogg", // magic bytes disagree
      durationMs: 5000,
    })),
  );
  assert.ok(
    !(await validateElderInput({
      audio: webm,
      contentType: "audio/webm",
      durationMs: 15001,
    })),
  );
});

test("tokens: shape and hashing", async () => {
  const token = generateToken();
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  const hash = await sha256Hex(token);
  assert.match(hash, /^[0-9a-f]{64}$/);
  assert.equal(hash, await sha256Hex(token)); // deterministic
  assert.notEqual(hash, await sha256Hex(generateToken()));
});

import { parseRpcResult } from "./rpc-result.ts";
import { EXAMPLE_MEHFIL_ID, isExampleMehfil } from "./example.ts";
import { buildEvent, normalizeElderContentType } from "./validation.ts";

test("hardening: grid boundary and buildEvent", () => {
  assert.equal(quantizeToHalfMatra(10667), 10666); // clamped into window
  assert.equal(quantizeToHalfMatra(-50), 0);
  const end = buildEvent("dholak", "dha", 10660);
  assert.ok(end.t_ms <= 10666 && Math.abs(end.raw_offset_ms) <= 167);
  assert.ok(validateEvents("dholak", [end]));
  const early = buildEvent("dholak", "ge", 700);
  assert.equal(early.t_ms, 667);
  assert.equal(early.raw_offset_ms, 33);
});

test("hardening: elder content-type normalisation", () => {
  assert.equal(normalizeElderContentType("audio/webm;codecs=opus"), "audio/webm");
  assert.equal(normalizeElderContentType("Audio/MP4; codecs=mp4a"), "audio/mp4");
  assert.equal(normalizeElderContentType("audio/wav"), null);
});

test("hardening: RPC result shapes", () => {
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
  assert.equal(parseRpcResult({ nope: 1 }, "get_mehfil"), null);
});

test("example mehfil ID is the seeded public ID", () => {
  assert.equal(EXAMPLE_MEHFIL_ID, "00000000-0000-4000-8000-000000000001");
  assert.ok(isExampleMehfil(EXAMPLE_MEHFIL_ID));
  assert.ok(!isExampleMehfil("00000000-0000-4000-8000-000000000002"));
});
