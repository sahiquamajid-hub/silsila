# Deterministic replay pack — Worker 3

Same scenarios, same assertions, three venues:
1. **Now (mock):** `src/data/replay.test.ts` — runs in the test suite.
2. **Integration:** re-run the suite in the scaffold; identical results.
3. **Activation day (preview):** `verification/access-matrix.mjs`
   covers the same assertions against the real backend (happy path,
   race/idempotency, generic errors, example, delete, create
   idempotency). Capture output as proof.

## Scenarios (deterministic, seeded where random)
| # | Scenario | Expected outcome |
|---|---|---|
| R1 | Create dholak + elder → share → harmonium → taali | complete, 3 layers, elder metadata split |
| R2 | Same player twice in a row | `SAME_PLAYER`, warm, state unchanged |
| R3 | Race for same role (50 racers) | 1 winner, rest `LAYER_TAKEN` |
| R4 | Create retry same key (incl. 30-way storm) | same mehfil, `duplicate:true`, one token |
| R5 | Add retry same key | `duplicate:true`, one layer |
| R6 | Wrong/unknown/deleted/example delete | identical generic `NOT_FOUND` |
| R7 | Example get/add/delete | labelled complete; add `LAYER_TAKEN`; delete generic |
| R8 | Elder invalid (magic/size/duration) | `VALIDATION` warm, nothing stored |
| R9 | Delete completeness | nothing retrievable via any path |
| R10 | Flaky timeout-after-apply per operation | retry safe, no duplicates, no stranded creator |
| R11 | Corrupt local storage | warm reset to example/landing |
| R12 | Soak 3000 mixed ops | invariants hold, deleted stays deleted |

## Re-run commands
- Local/integration: test suite (see manifest order), dry-run, audit.
- Preview: `AMPLIFY_BACKEND_URL=… AMPLIFY_BACKEND_PUBLISHABLE_KEY=… node verification/access-matrix.mjs`
  (preview only, never first against production).
- Any divergence between mock and preview on R1–R12 is a bug to fix
  same turn, with the failing scenario named in the report.
| R13 | Attach elder after create | elder metadata, version +1 |
| R14 | Attach retry same key / second attach | duplicate:true / VALIDATION warm |
| R15 | Attach wrong token / example / after completion | generic NOT_FOUND / NOT_FOUND / allowed |
| R16 | Attach racing delete | delete lands, elder gone after |
