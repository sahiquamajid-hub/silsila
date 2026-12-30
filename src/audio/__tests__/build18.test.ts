// Worker 2 build-18 tests: persona simulation + adaptation.
// Synthetic, seeds documented (seedBase 18000 in report).

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  PERSONAS,
  personaRoleStats,
  recommendAdaptation,
  simulatePersona,
  sparsePatternFor,
} from "../personaSim.ts";
import { PRACTICE_PATTERNS } from "../coach.ts";
import type { Role } from "../../input/types.ts";

const ROLES: Role[] = ["dholak", "harmonium", "taali"];

test("personas: deterministic, all complete within gate synthetically", () => {
  for (const persona of PERSONAS) {
    for (const role of ROLES) {
      const a = simulatePersona(persona, role, 18000);
      const b = simulatePersona(persona, role, 18000);
      assert.deepEqual(a, b); // seeded determinism
      const stats = personaRoleStats(persona, role, 100, 18000);
      assert.ok(stats.completionRate >= 0.95, `${persona.id}/${role}`);
      assert.ok((stats.meanTimeToLayerSec ?? 99) < 60);
      assert.ok(stats.meanFidelity > 0.5 && stats.meanFidelity <= 1);
    }
  }
});

test("personas: musician fidelity beats nervous; child false hits highest", () => {
  const byId = (id: string) => PERSONAS.find((p) => p.id === id)!;
  const musician = personaRoleStats(byId("musician"), "dholak", 200, 18000);
  const nervous = personaRoleStats(byId("nervous"), "dholak", 200, 18000);
  const child = personaRoleStats(byId("child"), "dholak", 200, 18000);
  assert.ok(musician.meanFidelity > nervous.meanFidelity + 0.2);
  assert.ok(child.meanFalseHits > musician.meanFalseHits + 2);
  assert.ok(nervous.meanMissedHits > musician.meanMissedHits);
});

test("adaptation: density adapts between takes, taal never does", () => {
  const nervous = PERSONAS.find((p) => p.id === "nervous")!;
  const stats = personaRoleStats(nervous, "harmonium", 200, 18000);
  const expected =
    PRACTICE_PATTERNS.harmonium.filter((s) => s !== null).length * 2;
  const offer = recommendAdaptation(stats, expected);
  assert.ok(offer.sparsePattern); // fidelity below threshold
  assert.equal(offer.applyBetweenTakesOnly, true);
  assert.equal(offer.tempoLockedBpm, 90);
  assert.ok(offer.extraPracticeCycles >= 1);
  // Sparse pattern anchors sam + khali only.
  const sparse = sparsePatternFor("harmonium");
  assert.ok(sparse[0] && sparse[4]);
  assert.equal(sparse.filter((s) => s !== null).length, 2);
  // Musician needs no adaptation.
  const musician = PERSONAS.find((p) => p.id === "musician")!;
  const mStats = personaRoleStats(musician, "harmonium", 200, 18000);
  const mOffer = recommendAdaptation(mStats, expected);
  assert.equal(mOffer.sparsePattern, null);
  assert.equal(mOffer.extraPracticeCycles, 0);
});
