import assert from "node:assert/strict";
import test from "node:test";
import { SOUNDS_BY_ROLE } from "./constants.ts";
import { createMockSilsilaClient } from "./mock.ts";
import { generateToken } from "./tokens.ts";
import type { LayerInput, Role } from "./types.ts";
import { validateLayerInput } from "./validation.ts";

/** Deterministic RNG so fuzz failures reproduce exactly. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
const pick = <T>(r: () => number, xs: readonly T[]): T =>
  xs[Math.floor(r() * xs.length)];

const ROLES: Role[] = ["dholak", "harmonium", "taali"];
const GRID = [0, 333, 667, 1000, 1333, 1667, 2000, 2333, 2667, 3000, 3333,
  3667, 4000, 4333, 4667, 5000, 5333, 5667, 6000, 6333, 6667, 7000, 7333,
  7667, 8000, 8333, 8667, 9000, 9333, 9667, 10000, 10333, 10666];

function validLayer(r: () => number, role?: Role): LayerInput {
  const chosen = role ?? pick(r, ROLES);
  const count = 1 + Math.floor(r() * 8);
  const times = [...GRID].sort(() => r() - 0.5).slice(0, count).sort((a, b) => a - b);
  return {
    role: chosen,
    playerName: pick(r, ["Ayesha", "Bilal", "Chachi", "Dada Jaan", "Erum"]),
    areaLabel: pick(r, ["Lyari", "Saddar", "My Mohalla", "Kemari", "Other"]),
    events: times.map((t) => ({
      t_ms: t,
      role: chosen,
      sound: pick(r, SOUNDS_BY_ROLE[chosen]),
      raw_offset_ms: Math.floor(r() * 335) - 167,
    })),
  };
}

function mutate(r: () => number, layer: LayerInput): LayerInput {
  const copy = structuredClone(layer) as unknown as Record<string, unknown>;
  const events = copy.events as Record<string, unknown>[];
  switch (Math.floor(r() * 8)) {
    case 0: copy.playerName = pick(r, ["", "x".repeat(60), "bad\u0007", "spoof\u202E"]); break;
    case 1: copy.areaLabel = pick(r, ["", "y".repeat(41), "\u0000"]); break;
    case 2: if (events[0]) events[0].t_ms = pick(r, [-1, 10667, 100, 999999999]); break;
    case 3: if (events[0]) events[0].sound = pick(r, ["bogus", "taali", ""]); break;
    case 4: if (events[0]) events[0].extra = true; break;
    case 5: if (events[0]) events[0].raw_offset_ms = pick(r, [168, -999, 1.5]); break;
    case 6: copy.role = pick(r, ["tabla", "", "DHOLAK"]); break;
    case 7: copy.events = pick(r, [[], null, "nope"]); break;
  }
  return copy as unknown as LayerInput;
}

test("fuzz: valid layers always accepted, mutations rejected with warm message", async () => {
  const r = rng(20261230);
  const client = createMockSilsilaClient({ storageKey: null, playerSecret: generateToken() });
  let validOk = 0;
  let rejected = 0;
  for (let i = 0; i < 300; i++) {
    const good = validLayer(r);
    // Dedupe (t,sound) collisions the generator can create
    good.events = good.events.filter(
      (e, idx, xs) => xs.findIndex((x) => x.t_ms === e.t_ms && x.sound === e.sound) === idx,
    );
    assert.ok(validateLayerInput(good), `valid rejected: ${JSON.stringify(good)}`);
    const created = await client.createMehfil(good);
    assert.ok(created.ok, `mock rejected valid layer ${i}`);
    validOk++;

    const bad = mutate(r, validLayer(r));
    if (!validateLayerInput(bad)) {
      const res = await client.createMehfil(bad);
      assert.ok(!res.ok && res.error === "VALIDATION" && res.nextStep);
      assert.ok(!res.message?.includes("VALIDATION"));
      rejected++;
    }
  }
  assert.equal(validOk, 300);
  assert.ok(rejected > 100, `too few mutations exercised: ${rejected}`);
});

test("fuzz: token mutations never delete, never leak distinction", async () => {
  const r = rng(42);
  const client = createMockSilsilaClient({ storageKey: null, playerSecret: generateToken() });
  const created = await client.createMehfil(validLayer(r, "dholak"));
  assert.ok(created.ok && created.creatorToken);
  if (!created.ok) return;
  const token = created.creatorToken;
  // Fresh mehfil per batch so cooling-off does not mask the check
  for (let i = 0; i < 40; i++) {
    const pos = Math.floor(r() * token.length);
    const mutated =
      token.slice(0, pos) + (token[pos] === "A" ? "B" : "A") + token.slice(pos + 1);
    const res = await client.deleteMehfil(created.id, mutated);
    assert.ok(!res.ok && (res.error === "NOT_FOUND" || res.error === "TRY_LATER"));
    assert.ok(res.nextStep && !res.message?.includes(res.error));
  }
  const stillThere = await client.getMehfil(created.id);
  assert.ok(stillThere.ok);
});

test("fuzz: random add sequences keep invariants", async () => {
  const r = rng(7);
  const client = createMockSilsilaClient({ storageKey: null, playerSecret: generateToken() });
  const created = await client.createMehfil(validLayer(r, "dholak"));
  assert.ok(created.ok);
  if (!created.ok) return;
  let version = 1;
  for (let i = 0; i < 60; i++) {
    if (r() < 0.7) client.setPlayerSecret(generateToken());
    const res = await client.addLayer(
      created.id,
      r() < 0.8 ? version : Math.floor(r() * 5),
      validLayer(r),
    );
    if (res.ok) {
      version = res.version;
      assert.ok(res.layers.length <= 3);
      assert.equal(new Set(res.layers.map((l) => l.role)).size, res.layers.length);
      assert.deepEqual(
        res.layers.map((l) => l.position),
        res.layers.map((_, idx) => idx + 1),
      );
    } else {
      assert.ok(res.nextStep && res.title);
    }
  }
  const final = await client.getMehfil(created.id);
  assert.ok(final.ok && final.layers.length >= 1 && final.layers.length <= 3);
});
