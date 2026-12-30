// Worker 2 build-19 tests: failure-recovery states.
// Reachable, escapable, no dead end, nothing recorded ever lost,
// bounded prompts, copy audit (no arcade, no blame).

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  BANNED_COPY_WORDS,
  RECOVERY_STATES,
  RecoveryPromptBudget,
  type RecoveryStateId,
} from "../recovery.ts";

const IDS = Object.keys(RECOVERY_STATES) as RecoveryStateId[];

test("every failure state reachable from playing and escapable to it", () => {
  // Reachable: BFS from playing.
  const seen = new Set<RecoveryStateId>(["playing"]);
  const queue: RecoveryStateId[] = ["playing"];
  while (queue.length) {
    const current = queue.shift()!;
    for (const next of RECOVERY_STATES[current].transitionsTo) {
      assert.ok(RECOVERY_STATES[next], `unknown state ${next}`);
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  assert.deepEqual([...seen].sort(), [...IDS].sort());
  // Escapable: every state can reach playing (reverse BFS).
  const canEscape = new Set<RecoveryStateId>(["playing"]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const id of IDS) {
      if (canEscape.has(id)) continue;
      if (RECOVERY_STATES[id].transitionsTo.some((t) => canEscape.has(t))) {
        canEscape.add(id);
        changed = true;
      }
    }
  }
  assert.deepEqual([...canEscape].sort(), [...IDS].sort());
  // No dead ends.
  for (const id of IDS)
    assert.ok(RECOVERY_STATES[id].transitionsTo.length > 0, id);
});

test("no state loses a recorded layer or elder line", () => {
  for (const id of IDS) {
    const state = RECOVERY_STATES[id];
    assert.equal(state.preserved.recordedLayer, true, id);
    assert.equal(state.preserved.elderLine, true, id);
    assert.ok(state.nextAction.en.length > 0);
    assert.ok(state.nextAction.romanUrdu.length > 0);
  }
  // Camera failures always offer the Tap path.
  for (const id of ["camera-denied", "camera-busy", "camera-missing"] as const) {
    const state = RECOVERY_STATES[id];
    const offersTap =
      state.nextAction.id === "play-with-tap" ||
      state.alternative?.id === "play-with-tap";
    assert.ok(offersTap, id);
  }
});

test("retry prompts bounded: no infinite prompt loops", () => {
  const budget = new RecoveryPromptBudget();
  for (const id of IDS) {
    if (id === "playing") continue;
    let shown = 0;
    while (budget.mayPrompt(id)) {
      shown++;
      assert.ok(shown <= 10, `${id} prompt loop`);
    }
    assert.equal(shown, RECOVERY_STATES[id].maxPrompts, id);
    assert.ok(shown >= 1 && shown <= 3, id);
  }
  budget.reset();
  assert.ok(budget.mayPrompt("low-light"));
});

test("copy audit: bilingual, no arcade, no blame", () => {
  for (const id of IDS) {
    const state = RECOVERY_STATES[id];
    const strings = [
      state.whatHappened.en, state.whatHappened.romanUrdu,
      state.preserved.note.en, state.preserved.note.romanUrdu,
      state.nextAction.en, state.nextAction.romanUrdu,
      state.alternative?.en ?? "", state.alternative?.romanUrdu ?? "",
    ];
    for (const text of strings) {
      const lower = ` ${text.toLowerCase()} `;
      for (const banned of BANNED_COPY_WORDS)
        assert.ok(
          !lower.includes(` ${banned} `) && !lower.includes(` ${banned}.`),
          `${id}: banned word "${banned}" in "${text}"`,
        );
    }
    // Both languages present for the main strings.
    assert.ok(state.whatHappened.en !== state.whatHappened.romanUrdu);
  }
});
