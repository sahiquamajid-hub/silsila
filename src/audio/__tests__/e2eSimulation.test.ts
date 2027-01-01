// Worker 2 build-8: end-to-end contract simulation, public API only.
// Fake clock/audio throughout. Proves the contract holds together the way
// Worker 1 (frontend) and Worker 3 (backend) will consume it.
// Run: node --test src/audio/__tests__/e2eSimulation.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";

import { EXAMPLE_MEHFIL } from "../exampleMehfil.ts";
import { buildPlaybackSchedule } from "../schedule.ts";
import { CoachStream, TihaiCoach, layerFeedback } from "../coach.ts";
import { LayerRecorder } from "../recorder.ts";
import { validateAppend, validateLayerPayload } from "../validator.ts";
import type { LayerPayload } from "../validator.ts";
import { LAYER_MS, MATRA_MS } from "../quantizer.ts";
import { TapInput } from "../../input/tapInput.ts";
import type { GestureEvent } from "../../input/types.ts";

const SAM = 100_000; // fake sam anchor, performance.now() timebase

test("e2e: example -> record -> review -> share -> append -> tihai -> route", () => {
  // 1. Example mehfil playback schedule.
  const exampleSchedule = buildPlaybackSchedule(EXAMPLE_MEHFIL.layers, SAM, 1);
  assert.ok(exampleSchedule.length > 0);
  assert.ok(Math.abs(exampleSchedule[0].atMs - SAM) < 50); // sam, human timing kept
  for (let i = 1; i < exampleSchedule.length; i++)
    assert.ok(exampleSchedule[i].atMs >= exampleSchedule[i - 1].atMs);

  // 2. Tap-mode record of a dholak layer against Coach expected hits.
  const coach = new CoachStream("dholak", SAM);
  const expected = coach.hitsInWindow(SAM, SAM + LAYER_MS);
  assert.equal(expected.length, 12); // 6 per cycle x 2 cycles
  assert.ok(expected.every((h) => h.cueAtMs === h.atMs - MATRA_MS));

  const tap = new TapInput({ now: () => SAM });
  const recorder = new LayerRecorder();
  recorder.start(SAM);
  tap.onGesture((e) => recorder.capture(e));
  // Player plays every expected hit, 20 ms late, plus a closing-sam Na.
  for (const hit of expected) tap.tap(hit.sound, hit.atMs + 20);
  tap.tap("Na", SAM + LAYER_MS - 30);
  const dholakEvents = recorder.stop();
  assert.equal(dholakEvents.length, 13);
  const boundary = dholakEvents[dholakEvents.length - 1];
  assert.equal(boundary.t_ms, LAYER_MS); // grid 32 stored unwrapped
  assert.ok(Math.abs(boundary.raw_offset_ms + 30) < 1e-6);

  // 3. Review feedback data.
  const feedback = layerFeedback(dholakEvents);
  assert.equal(feedback.count, 13);
  assert.ok(feedback.meanScore !== null && feedback.meanScore > 0.8);

  // 4. Share payload validated against the backend spec fixture.
  const dholakPayload: LayerPayload = {
    role: "dholak",
    playerName: "Ayesha",
    areaLabel: "Gulshan",
    events: dholakEvents,
  };
  assert.deepEqual(validateLayerPayload(dholakPayload), { ok: true, errors: [] });

  // 5. Friend appends a missing role (harmonium via Tap pads).
  const chain = [{ role: "dholak" as const, playerId: "ayesha" }];
  assert.equal(
    validateAppend(chain, { role: "harmonium", playerId: "bilal" }).ok,
    true,
  );
  // Same player twice in a row rejected at the product-rule layer.
  const twice = validateAppend(chain, { role: "harmonium", playerId: "ayesha" });
  assert.equal(twice.ok, false);
  assert.ok(twice.errors.includes("same-player-twice-in-a-row"));
  // Role already present rejected.
  assert.ok(
    validateAppend(chain, { role: "dholak", playerId: "bilal" }).errors
      .includes("role-already-present"),
  );

  const harmoniumRecorder = new LayerRecorder();
  harmoniumRecorder.start(SAM);
  const harmoniumCoach = new CoachStream("harmonium", SAM);
  for (const hit of harmoniumCoach.hitsInWindow(SAM, SAM + LAYER_MS)) {
    harmoniumRecorder.capture({
      role: "harmonium",
      sound: hit.sound,
      capturedAtMs: hit.atMs - 15,
      source: "tap",
    });
  }
  const harmoniumPayload: LayerPayload = {
    role: "harmonium",
    playerName: "Bilal",
    areaLabel: "Nazimabad",
    events: harmoniumRecorder.stop(),
  };
  assert.equal(validateLayerPayload(harmoniumPayload).ok, true);
  chain.push({ role: "harmonium", playerId: "bilal" });

  // Third layer: taali from a third player, sam + khali.
  assert.equal(
    validateAppend(chain, { role: "taali", playerId: "chacha" }).ok,
    true,
  );
  const taaliRecorder = new LayerRecorder();
  taaliRecorder.start(SAM);
  for (const matra of [0, 4, 8, 12]) {
    taaliRecorder.capture({
      role: "taali",
      sound: "taali",
      capturedAtMs: SAM + matra * MATRA_MS + 10,
      source: "tap",
    });
  }
  const taaliPayload: LayerPayload = {
    role: "taali",
    playerName: "Chacha",
    areaLabel: "Saddar",
    events: taaliRecorder.stop(),
  };
  assert.equal(validateLayerPayload(taaliPayload).ok, true);
  chain.push({ role: "taali", playerId: "chacha" });
  // Mehfil complete: no fourth layer.
  assert.equal(
    validateAppend(chain, { role: "taali", playerId: "dana" }).ok,
    false,
  );

  // 6. Guided tihai to landing.
  const tihaiSam = SAM + LAYER_MS;
  const tihai = new TihaiCoach(tihaiSam);
  const sequence = ["Dha", "Ge", "Na", "Dha", "Ge", "Na", "Dha", "Ge", "Na"];
  sequence.forEach((sound, i) => {
    const snap = tihai.snapshot(tihaiSam + i * MATRA_MS);
    assert.equal(snap.expectingIndex, i);
    assert.equal(snap.nextHit?.sound, sound);
    assert.equal(tihai.feed(sound, tihaiSam + i * MATRA_MS + 25), "advanced");
  });
  const done = tihai.snapshot(tihaiSam + 8 * MATRA_MS + 100);
  assert.equal(done.phase, "done");
  assert.equal(done.result.complete, true);

  // 7. Route playback across all layers; grid-32 lands on boundary sam.
  const layers = [dholakPayload, harmoniumPayload, taaliPayload];
  const route = buildPlaybackSchedule(layers, SAM, 2);
  const boundaryHits = route.filter((h) => h.onBoundarySam);
  assert.equal(boundaryHits.length, 2); // one per cycle
  // Human timing: boundary hit keeps 50% of its -30 ms raw offset.
  assert.ok(Math.abs(boundaryHits[0].atMs - (SAM + LAYER_MS - 15)) < 1e-6);
  assert.ok(Math.abs(boundaryHits[1].atMs - (SAM + 2 * LAYER_MS - 15)) < 1e-6);
  // Grid mode irons flat: boundary hit exactly on boundary sam.
  const gridRoute = buildPlaybackSchedule(layers, SAM, 2, "grid");
  const gridBoundary = gridRoute.filter((h) => h.onBoundarySam);
  assert.equal(gridBoundary[0].atMs, SAM + LAYER_MS);
  for (let i = 1; i < route.length; i++)
    assert.ok(route[i].atMs >= route[i - 1].atMs);
});

test("e2e: keyboard-only Tap flow records a complete layer", () => {
  const tap = new TapInput({ now: () => SAM });
  const recorder = new LayerRecorder();
  recorder.start(SAM);
  const seen: GestureEvent[] = [];
  tap.onGesture((e) => {
    seen.push(e);
    recorder.capture(e);
  });
  // g=Dha f=Ge h=Na, number row harmonium, space=taali. No pointer/camera.
  const keys: [string, number][] = [
    ["g", 0], ["f", 1], ["h", 2], ["h", 4], ["g", 6], ["h", 7],
  ];
  for (const [key, matra] of keys)
    assert.equal(tap.handleKey(key, SAM + matra * MATRA_MS + 12), true);
  assert.equal(tap.handleKey("x", SAM), false); // unmapped key ignored
  assert.equal(tap.handleKey("g", SAM + 100, true), false); // key repeat ignored
  const events = recorder.stop();
  assert.deepEqual(
    events.map((e) => e.sound),
    ["Dha", "Ge", "Na", "Na", "Dha", "Na"],
  );
  assert.ok(seen.every((e) => e.source === "tap"));
  assert.equal(
    validateLayerPayload({
      role: "dholak",
      playerName: "Keyboard Tester",
      areaLabel: "Clifton",
      events,
    }).ok,
    true,
  );
});

test("validator fixture: spec invalid cases all rejected with reasons", () => {
  const base: LayerPayload = {
    role: "dholak",
    playerName: "Ayesha",
    areaLabel: "Gulshan",
    events: [{ t_ms: 0, role: "dholak", sound: "Dha", raw_offset_ms: 0 }],
  };
  const invalid: [string, unknown][] = [
    ["off-grid", { ...base, events: [{ t_ms: 123, role: "dholak", sound: "Dha", raw_offset_ms: 0 }] }],
    ["beyond-layer", { ...base, events: [{ t_ms: 11000, role: "dholak", sound: "Dha", raw_offset_ms: 0 }] }],
    ["negative", { ...base, events: [{ t_ms: -333.33, role: "dholak", sound: "Dha", raw_offset_ms: 0 }] }],
    ["wrong-role-sound", { ...base, events: [{ t_ms: 0, role: "dholak", sound: "Sa", raw_offset_ms: 0 }] }],
    ["theka-bol", { ...base, events: [{ t_ms: 0, role: "dholak", sound: "Ti", raw_offset_ms: 0 }] }],
    ["offset-too-big", { ...base, events: [{ t_ms: 0, role: "dholak", sound: "Dha", raw_offset_ms: 400 }] }],
    ["unknown-field", { ...base, events: [{ t_ms: 0, role: "dholak", sound: "Dha", raw_offset_ms: 0, velocity: 0.9 }] }],
    ["empty-events", { ...base, events: [] }],
    ["duplicate-grid", { ...base, events: [base.events[0], { ...base.events[0], sound: "Ge" }] }],
    ["unsorted", { ...base, events: [
      { t_ms: MATRA_MS, role: "dholak", sound: "Ge", raw_offset_ms: 0 },
      { t_ms: 0, role: "dholak", sound: "Dha", raw_offset_ms: 0 },
    ] }],
    ["blank-name", { ...base, playerName: "  " }],
    ["coordinates-area", { ...base, areaLabel: "24.8607, 67.0011" }],
    ["capital-taali", {
      role: "taali", playerName: "X", areaLabel: "Y",
      events: [{ t_ms: 0, role: "taali", sound: "Taali", raw_offset_ms: 0 }],
    }],
  ];
  for (const [name, payload] of invalid) {
    const result = validateLayerPayload(payload);
    assert.equal(result.ok, false, name);
    assert.ok(result.errors.length > 0, name);
  }
  // Spec valid example, verbatim shape.
  assert.equal(validateLayerPayload({
    role: "dholak",
    playerName: "Ayesha",
    areaLabel: "Gulshan",
    events: [
      { t_ms: 0, role: "dholak", sound: "Dha", raw_offset_ms: -18 },
      { t_ms: 666.6666666666666, role: "dholak", sound: "Ge", raw_offset_ms: 24 },
      { t_ms: 2666.6666666666665, role: "dholak", sound: "Na", raw_offset_ms: -27 },
      { t_ms: 10666.666666666666, role: "dholak", sound: "Na", raw_offset_ms: -40 },
    ],
  }).ok, true);
});
