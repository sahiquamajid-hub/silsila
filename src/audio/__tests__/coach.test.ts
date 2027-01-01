// Worker 2 build-3 tests: coach data hooks + example mehfil.
// Run: node --test src/audio/__tests__/coach.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  CoachStream,
  PRACTICE_PATTERNS,
  TihaiCoach,
  feedbackForEvent,
  ghostForSound,
  layerFeedback,
  patternRolesValid,
} from "../coach.ts";
import { EXAMPLE_MEHFIL, validateExampleMehfil } from "../exampleMehfil.ts";
import { CYCLE_MS, LAYER_MS, MATRA_MS } from "../quantizer.ts";
import { checkTihai } from "../tihai.ts";

const near = (a: number, b: number, eps = 0.01) =>
  assert.ok(Math.abs(a - b) <= eps, `${a} !~= ${b}`);

test("practice patterns are role-valid and cover sam/khali", () => {
  assert.equal(patternRolesValid(), true);
  for (const role of ["dholak", "harmonium", "taali"] as const) {
    assert.equal(PRACTICE_PATTERNS[role].length, 8);
    assert.ok(PRACTICE_PATTERNS[role][0] !== null, `${role} plays sam`);
  }
  assert.deepEqual(
    PRACTICE_PATTERNS.taali.map((s) => s !== null),
    [true, false, false, false, true, false, false, false],
  );
});

test("dholak stream: next hit, cue one matra ahead, ghost descriptor", () => {
  const sam = 10000;
  const coach = new CoachStream("dholak", sam);
  const first = coach.nextHit(sam);
  assert.equal(first.sound, "Dha");
  assert.equal(first.isSam, true);
  near(first.atMs, sam);
  near(first.cueAtMs, sam - MATRA_MS);
  assert.deepEqual(first.ghost, { kind: "strike", hand: "right" });

  const hits = coach.hitsInWindow(sam, sam + CYCLE_MS);
  assert.deepEqual(
    hits.map((h) => h.sound),
    ["Dha", "Ge", "Na", "Na", "Dha", "Na"],
  );
  const khali = hits.find((h) => h.isKhali)!;
  assert.equal(khali.sound, "Na");
  near(khali.atMs, sam + 4 * MATRA_MS);
  // Loops into cycle 2 identically.
  const cycle2 = coach.hitsInWindow(sam + CYCLE_MS, sam + 2 * CYCLE_MS);
  assert.deepEqual(
    cycle2.map((h) => h.sound),
    hits.map((h) => h.sound),
  );
  assert.equal(cycle2[0].cycleIndex, 1);
});

test("harmonium + taali streams and ghost kinds", () => {
  const sam = 0;
  const harmonium = new CoachStream("harmonium", sam);
  assert.deepEqual(
    harmonium.hitsInWindow(0, CYCLE_MS).map((h) => h.sound),
    ["Sa", "Re", "Ga", "Pa", "Ga", "Re", "Sa"],
  );
  assert.deepEqual(ghostForSound("Pa"), {
    kind: "height-zone",
    hand: "right",
    zone: "Pa",
  });
  assert.deepEqual(ghostForSound("Na"), { kind: "pinch", hand: "right" });
  assert.deepEqual(ghostForSound("Ge"), { kind: "strike", hand: "left" });
  assert.deepEqual(ghostForSound("taali"), { kind: "hands-meet", hand: "both" });

  const taali = new CoachStream("taali", sam);
  const hits = taali.hitsInWindow(0, LAYER_MS);
  assert.equal(hits.length, 4); // sam + khali, two cycles
  assert.ok(hits.every((h) => h.isSam || h.isKhali));
});

test("beat cues mark sam and khali; snapshot phase + current beat", () => {
  const sam = 5000;
  const coach = new CoachStream("taali", sam);
  const cues = coach.beatCuesInWindow(sam, sam + CYCLE_MS);
  assert.equal(cues.length, 8);
  assert.equal(cues[0].isSam, true);
  assert.equal(cues[4].isKhali, true);
  near(cues[4].cueAtMs, cues[4].atMs - MATRA_MS);

  assert.equal(coach.snapshot(sam - 100).phase, "count-in");
  const snap = coach.snapshot(sam + 4.5 * MATRA_MS);
  assert.equal(snap.phase, "playing");
  assert.equal(snap.currentBeat.isKhali, true);
  assert.equal(snap.nextHit.sound, "taali"); // next cycle sam
  near(snap.nextHit.atMs, sam + CYCLE_MS);
});

test("tihai coach: armed -> expecting -> done, cue one matra ahead", () => {
  const sam = 20000;
  const coach = new TihaiCoach(sam);
  let snap = coach.snapshot(sam - 500);
  assert.equal(snap.phase, "armed");
  assert.equal(snap.expectingIndex, 0);
  assert.equal(snap.nextHit?.sound, "Dha");
  near(snap.nextHit!.cueAtMs, sam - MATRA_MS);
  assert.equal(snap.nextHit?.isSam, true);

  // Play the phrase on time.
  const sequence = ["Dha", "Ge", "Na", "Dha", "Ge", "Na", "Dha", "Ge", "Na"];
  sequence.forEach((sound, i) => {
    snap = coach.snapshot(sam + i * MATRA_MS);
    if (i < 9) {
      assert.equal(snap.phase, "expecting");
      assert.equal(snap.expectingIndex, i);
      assert.equal(snap.nextHit?.sound, sound);
    }
    assert.equal(coach.feed(sound, sam + i * MATRA_MS + 20), "advanced");
  });
  snap = coach.snapshot(sam + CYCLE_MS + 100);
  assert.equal(snap.phase, "done");
  assert.equal(snap.nextHit, null);
  assert.equal(snap.result.complete, true);
  assert.equal(snap.result.finalOnSam, true);
});

test("tihai coach: missed hits show in results, landing still cued", () => {
  const sam = 0;
  const coach = new TihaiCoach(sam);
  coach.feed("Dha", 10);
  // Freeze until matra 7: hits 1..5 expire, guide still cues the rest.
  const snap = coach.snapshot(6 * MATRA_MS);
  assert.equal(snap.expectingIndex, 6);
  assert.equal(snap.nextHit?.sound, "Dha");
  assert.equal(snap.results[1].status, "missing");
  assert.equal(snap.results[0].status, "hit");
});

test("feedback data: band, signed offset, direction, bias", () => {
  const early = feedbackForEvent({
    t_ms: 0, role: "dholak", sound: "Dha", raw_offset_ms: -120,
  });
  assert.equal(early.direction, "early");
  assert.equal(early.band, "close");
  const onGrid = feedbackForEvent({
    t_ms: 0, role: "dholak", sound: "Dha", raw_offset_ms: 10,
  });
  assert.equal(onGrid.direction, "on-grid");
  assert.equal(onGrid.band, "sam-perfect");

  const layer = layerFeedback([
    { t_ms: 0, role: "dholak", sound: "Dha", raw_offset_ms: 80 },
    { t_ms: MATRA_MS, role: "dholak", sound: "Ge", raw_offset_ms: 100 },
  ]);
  assert.equal(layer.count, 2);
  near(layer.meanSignedOffsetMs!, 90); // systematic late bias
  assert.equal(layer.bandCounts["in-the-taal"], 2);
});

test("example mehfil validates against grid/schema rules", () => {
  assert.deepEqual(validateExampleMehfil(), []);
  assert.equal(EXAMPLE_MEHFIL.isExample, true);
  assert.match(EXAMPLE_MEHFIL.label, /Example/);
  assert.equal(EXAMPLE_MEHFIL.layers.length, 3);
  for (const layer of EXAMPLE_MEHFIL.layers) {
    assert.ok(layer.events.length > 0);
    assert.ok(layer.events.every((e) => e.t_ms >= 0 && e.t_ms <= LAYER_MS));
  }
  // Taali layer is sam + khali only.
  const taali = EXAMPLE_MEHFIL.layers.find((l) => l.role === "taali")!;
  assert.deepEqual(
    taali.events.map((e) => Math.round(e.t_ms / MATRA_MS) % 8),
    [0, 4, 0, 4],
  );
});

test("example tihai completes with final hit on sam", () => {
  const hits = EXAMPLE_MEHFIL.tihai.events.map((e) => ({
    sound: e.sound,
    t_ms: e.t_ms + e.raw_offset_ms,
  }));
  const result = checkTihai(hits, 0);
  assert.equal(result.complete, true);
  assert.equal(result.finalOnSam, true);
  near(EXAMPLE_MEHFIL.tihai.events[8].t_ms, CYCLE_MS);
});

test("validator catches a broken example", () => {
  const broken = structuredClone(EXAMPLE_MEHFIL);
  broken.layers[0].events[0].t_ms = 123; // off grid
  broken.layers[0].events[1].raw_offset_ms = 400; // implausible
  const issues = validateExampleMehfil(broken);
  assert.ok(issues.some((i) => i.includes("off half-matra grid")));
  assert.ok(issues.some((i) => i.includes("implausible")));
});
