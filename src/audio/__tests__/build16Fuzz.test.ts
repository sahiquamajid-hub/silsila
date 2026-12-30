// Worker 2 build-16 property fuzz (synthetic, deterministic seeds).
// Seeds: 1, 42, 1337, 20261230 (mulberry32). 12,000 random hits.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  HALF_MATRA_MS,
  LAYER_MS,
  quantize,
} from "../quantizer.ts";
import { LayerRecorder } from "../recorder.ts";
import { validateLayerPayload } from "../validator.ts";
import { CoachStream, TihaiCoach, layerFeedback } from "../coach.ts";
import { checkTihai, TIHAI_FINAL_TOLERANCE_MS, TIHAI_SEQUENCE } from "../tihai.ts";
import type { GestureEvent, Role, Sound } from "../../input/types.ts";

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SEEDS = [1, 42, 1337, 20261230];
const ROLE_SOUNDS: Record<Role, Sound[]> = {
  dholak: ["Dha", "Ge", "Na"],
  harmonium: ["Sa", "Re", "Ga", "Pa"],
  taali: ["taali"],
};
const ROLES = Object.keys(ROLE_SOUNDS) as Role[];

test("fuzz: quantizer/recorder invariants over 12,000 seeded hits", () => {
  let total = 0;
  for (const seed of SEEDS) {
    const rand = mulberry32(seed);
    const recorder = new LayerRecorder();
    const sam = 100_000;
    recorder.start(sam);
    // Expected dedupe winner per role/grid: smallest |offset|.
    const expected = new Map<string, number>();
    let inWindow = 0;
    let ignored = 0;
    for (let i = 0; i < 3000; i++) {
      total++;
      const role = ROLES[Math.floor(rand() * 3)];
      const sounds = ROLE_SOUNDS[role];
      const sound = sounds[Math.floor(rand() * sounds.length)];
      // Range includes count-in and past-the-end hits.
      const rawMs = -2000 + rand() * (LAYER_MS + 4000);
      const event: GestureEvent = {
        role,
        sound,
        source: "tap",
        capturedAtMs: sam + rawMs,
      };
      recorder.capture(event);
      const q = quantize(rawMs);
      if (!q) {
        ignored++;
        continue;
      }
      inWindow++;
      assert.ok(Math.abs(q.raw_offset_ms) <= HALF_MATRA_MS / 2 + 1e-9);
      assert.equal(q.t_ms + q.raw_offset_ms, rawMs); // exact reconstruction
      assert.ok(q.grid_index >= 0 && q.grid_index <= 32);
      if (q.grid_index === 32) assert.equal(q.t_ms, LAYER_MS); // unwrapped
      const key = `${role}:${q.grid_index}`;
      const prev = expected.get(key);
      if (prev === undefined || Math.abs(q.raw_offset_ms) < Math.abs(prev))
        expected.set(key, q.raw_offset_ms);
    }
    const events = recorder.events();
    const summary = recorder.summary();
    // No silent loss: in-window = stored + deduped; ignored accounted.
    assert.equal(events.length + summary.deduped, inWindow);
    assert.equal(summary.ignored, ignored);
    assert.equal(events.length, expected.size);
    const seen = new Set<string>();
    for (const e of events) {
      const grid = Math.round(e.t_ms / HALF_MATRA_MS);
      assert.ok(Math.abs(e.t_ms - grid * HALF_MATRA_MS) < 1e-9);
      assert.ok(Math.abs(e.raw_offset_ms) <= HALF_MATRA_MS / 2 + 1e-9);
      const key = `${e.role}:${grid}`;
      assert.ok(!seen.has(key), `duplicate ${key}`);
      seen.add(key);
      // Smallest |offset| winner; float timebase epsilon ~1e-11 ms.
      assert.ok(Math.abs(e.raw_offset_ms - (expected.get(key) as number)) < 1e-6);
    }
    // Sorted for storage.
    for (let i = 1; i < events.length; i++)
      assert.ok(events[i].t_ms >= events[i - 1].t_ms);
  }
  assert.equal(total, 12_000);
});

test("fuzz: validator round-trip + mutation kill rate", () => {
  let payloads = 0;
  let mutations = 0;
  let killed = 0;
  for (const seed of SEEDS) {
    const rand = mulberry32(seed * 7 + 1);
    for (let take = 0; take < 50; take++) {
      const role = ROLES[Math.floor(rand() * 3)];
      const recorder = new LayerRecorder();
      recorder.start(0);
      const hits = 5 + Math.floor(rand() * 40);
      for (let i = 0; i < hits; i++) {
        const sounds = ROLE_SOUNDS[role];
        recorder.capture({
          role,
          sound: sounds[Math.floor(rand() * sounds.length)],
          source: "tap",
          capturedAtMs: rand() * LAYER_MS,
        });
      }
      const events = recorder.events();
      if (events.length === 0) continue;
      const payload = {
        role,
        playerName: "Fuzz Player",
        areaLabel: "Nazimabad",
        events,
      };
      assert.ok(validateLayerPayload(payload).ok, "round-trip must pass");
      payloads++;

      // Invalid mutations: each must be rejected.
      const clone = () => JSON.parse(JSON.stringify(payload));
      const invalidMutations: ((p: ReturnType<typeof clone>) => void)[] = [
        (p) => { p.events[0].t_ms = -1; },
        (p) => { p.events[0].t_ms = LAYER_MS + 1000; },
        (p) => { p.events[0].t_ms += 17; }, // off-grid
        (p) => { p.events[0].raw_offset_ms = 999; },
        (p) => { p.events[0].raw_offset_ms = Number.NaN; },
        (p) => { p.events[0].role = role === "taali" ? "dholak" : "taali"; },
        (p) => { p.events[0].sound = "Taali"; }, // wrong case / not in role
        (p) => { p.events[0].sound = "Bogus"; },
        (p) => { p.role = "tabla"; },
        (p) => { p.playerName = ""; },
        (p) => { p.areaLabel = "24.86, 67.00"; }, // coordinates rejected
        (p) => { p.events.push({ ...p.events[0] }); }, // duplicate grid
        (p) => { p.events.reverse(); if (p.events.length > 1) p.events[0].t_ms = LAYER_MS; },
        (p) => { p.extraField = true; },
        (p) => { p.events[0].extra = 1; },
        (p) => { p.events = []; },
      ];
      for (const mutate of invalidMutations) {
        const p = clone();
        mutate(p);
        mutations++;
        if (!validateLayerPayload(p).ok) killed++;
      }
    }
  }
  console.log(
    `validator fuzz: ${payloads} payloads round-tripped, ` +
      `mutation kill rate ${killed}/${mutations}`,
  );
  assert.ok(payloads > 150);
  assert.equal(killed, mutations); // 100% kill on invalid mutations
});

test("fuzz: coach/tihai invariants under random player streams", () => {
  for (const seed of SEEDS) {
    const rand = mulberry32(seed * 13 + 5);
    for (const role of ROLES) {
      const coach = new CoachStream(role, 50_000);
      for (let i = 0; i < 500; i++) {
        const from = 50_000 + (rand() - 0.2) * 60_000;
        const hits = coach.hitsInWindow(from, from + rand() * 20_000);
        for (const hit of hits) {
          assert.equal(hit.role, role);
          assert.ok(hit.matraIndex >= 0 && hit.matraIndex <= 7);
          assert.equal(hit.isSam, hit.matraIndex === 0);
          assert.equal(hit.isKhali, hit.matraIndex === 4);
          assert.ok(hit.cueAtMs < hit.atMs);
        }
        const snap = coach.snapshot(from);
        assert.ok(snap.nextHit.atMs >= from - 1e-9);
      }
    }
    // Random tihai attempts: completion only under the locked rule.
    for (let attempt = 0; attempt < 2000; attempt++) {
      const sam = 200_000;
      const hits = TIHAI_SEQUENCE.map((sound, i) => ({
        sound: rand() < 0.85 ? sound : "Ge",
        t_ms: sam + i * (60000 / 90) + (rand() - 0.5) * 800,
      }));
      const result = checkTihai(hits, sam);
      if (result.complete) {
        assert.ok(result.sequenceCorrect);
        assert.ok(result.finalOnSam);
        assert.ok(
          Math.abs(hits[8].t_ms - (sam + 8 * (60000 / 90))) <=
            TIHAI_FINAL_TOLERANCE_MS + 1e-9,
        );
        assert.equal(hits[8].sound, TIHAI_SEQUENCE[8]);
      }
      // Live coach never crashes on random feeds.
      const tihaiCoach = new TihaiCoach(sam);
      for (let i = 0; i < 12; i++) {
        tihaiCoach.feed(
          ["Dha", "Ge", "Na", "Sa"][Math.floor(rand() * 4)],
          sam + rand() * 8000,
        );
        const snap = tihaiCoach.snapshot(sam + rand() * 8000);
        assert.ok(["armed", "expecting", "done"].includes(snap.phase));
      }
    }
    // Feedback over random layers never crashes, bands sane.
    const recorder = new LayerRecorder();
    recorder.start(0);
    for (let i = 0; i < 200; i++) {
      recorder.capture({
        role: "dholak",
        sound: "Dha",
        source: "tap",
        capturedAtMs: rand() * LAYER_MS,
      });
    }
    const feedback = layerFeedback(recorder.events());
    assert.ok(feedback.count <= 33);
  }
});
