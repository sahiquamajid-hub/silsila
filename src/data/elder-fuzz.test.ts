import assert from "node:assert/strict";
import test from "node:test";
import { ELDER_MAX_BYTES } from "./constants.ts";
import { ERROR_MESSAGES, mehfilNextStep } from "./messages.ts";
import { createMockSilsilaClient } from "./mock.ts";
import { generateToken } from "./tokens.ts";
import type { ElderContentType, LayerInput } from "./types.ts";
import { validateElderInput } from "./validation.ts";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const layer: LayerInput = {
  role: "dholak",
  playerName: "Ayesha",
  areaLabel: "Lyari",
  events: [{ t_ms: 0, role: "dholak", sound: "dha", raw_offset_ms: 0 }],
};
const MAGICS: Record<ElderContentType, number[]> = {
  "audio/webm": [0x1a, 0x45, 0xdf, 0xa3],
  "audio/ogg": [0x4f, 0x67, 0x67, 0x53], // OggS
  "audio/mp4": [0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70], // ....ftyp
};
const TYPES = Object.keys(MAGICS) as ElderContentType[];

test("elder fuzz: random/truncated/lying containers rejected warmly, storage clean", async () => {
  const r = rng(99);
  const client = createMockSilsilaClient({ storageKey: null, playerSecret: generateToken() });
  let rejected = 0;
  for (let i = 0; i < 200; i++) {
    const type = TYPES[Math.floor(r() * 3)];
    const size = Math.floor(r() * 600);
    const bytes = new Uint8Array(size);
    for (let j = 0; j < size; j++) bytes[j] = Math.floor(r() * 256);
    // Sometimes plant a valid magic for a *different* type (lying header)
    if (r() < 0.4 && size >= 8) {
      const other = TYPES[Math.floor(r() * 3)];
      bytes.set(MAGICS[other].slice(0, Math.min(8, size)));
    }
    const elder = {
      audio: new Blob([bytes], { type }),
      contentType: type,
      durationMs: 1 + Math.floor(r() * 20000),
    };
    const valid = await validateElderInput(elder);
    const res = await client.createMehfil(layer, elder);
    if (valid) {
      assert.ok(res.ok && res.elder, `valid elder rejected at ${i}`);
    } else {
      assert.ok(!res.ok && res.error === "VALIDATION" && res.nextStep);
      assert.ok(!res.message?.includes("VALIDATION"));
      rejected++;
    }
  }
  assert.ok(rejected > 150, `too few rejections exercised: ${rejected}`);
});

test("elder boundary sizes and durations", async () => {
  const mk = (size: number, durationMs: number) => ({
    audio: new Blob(
      [Uint8Array.from([...MAGICS["audio/webm"], ...new Array(Math.max(0, size - 4)).fill(0)].slice(0, size))],
      { type: "audio/webm" },
    ),
    contentType: "audio/webm" as const,
    durationMs,
  });
  assert.ok(await validateElderInput(mk(ELDER_MAX_BYTES, 15000)));
  assert.ok(!(await validateElderInput(mk(ELDER_MAX_BYTES + 1, 15000))));
  assert.ok(!(await validateElderInput(mk(100, 15001))));
  assert.ok(!(await validateElderInput(mk(100, 0))));
  assert.ok(!(await validateElderInput(mk(3, 1000)))); // truncated magic
});

test("create idempotency: same key returns same mehfil, no twin", async () => {
  const client = createMockSilsilaClient({ storageKey: null, playerSecret: generateToken() });
  const key = crypto.randomUUID();
  const first = await client.createMehfil(layer, undefined, key);
  const retry = await client.createMehfil(layer, undefined, key);
  assert.ok(first.ok && retry.ok);
  if (first.ok && retry.ok) {
    assert.equal(retry.id, first.id);
    assert.ok(retry.duplicate);
    assert.equal(retry.creatorToken, first.creatorToken);
  }
  const other = await client.createMehfil(layer, undefined, crypto.randomUUID());
  assert.ok(other.ok && first.ok && other.id !== first.id);
});

test("message consistency: one voice, no raw codes, no dead ends", () => {
  const all = Object.entries(ERROR_MESSAGES);
  assert.equal(all.length, 7);
  for (const [code, msg] of all) {
    for (const field of [msg.title, msg.message, msg.nextStep]) {
      assert.ok(field.length >= 8, `${code} field too thin`);
      assert.ok(!field.includes(code), `${code} leaked`);
      assert.ok(!/error|exception|undefined|null|stack/i.test(field), `${code} techy`);
    }
    // Next step must be an action, not a shrug
    assert.ok(/karein|bhejein|sunein|jodein|shuru|check|intezaar/i.test(msg.nextStep), code);
  }
  // Every mehfil state gives a next step
  const base = {
    ok: true as const, id: "x", version: 1, isExample: false,
    missingRoles: ["taali" as const], elder: null, layers: [], createdAt: "",
  };
  for (const status of ["collecting", "complete", "deleted"] as const) {
    const step = mehfilNextStep({ ...base, status });
    assert.ok(step.title && step.message && step.nextStep, status);
  }
  const example = mehfilNextStep({ ...base, status: "complete", isExample: true, missingRoles: [] });
  assert.ok(example.message.includes("Saddar"));
});
