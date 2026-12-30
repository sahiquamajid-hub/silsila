# Proof-pack index — Worker 3

Every proof item, where it comes from, and its status.
Local = evidenced now. Activation = waits for AWS account activation.

## Already evidenced locally
| Proof | Source | Evidence |
|---|---|---|
| Unit/edge/fuzz/load behaviour | test suite (51 tests, SDK-free) | test run output, seeded fuzz |
| Mock full chain | `chain-smoke.test.ts` + smoke doc | passing test |
| Contract = code | `contract-audit.mjs` | all-pass output |
| Tree consistency, no placeholders/secrets | `pre-activation-dry-run.mjs` | all-pass output |
| Example bundle = seed | contract audit event-for-event | all-pass output |
| Race loser behaviour (mock) | mock + load + create-race tests | 1 winner / 49–29 duplicates |
| Create idempotency (mock) | elder-fuzz + create-race tests | same ID/token, duplicate flag |
| Pending-token lifecycle | create-race tests | reuse/expiry/corrupt/throwing storage |
| Human messages, no raw codes | message consistency test | mechanical check |
| SQL static safety | `sql-static-review.md` + audit guards | review + all-pass audit |
| Migration ordering logic | `migration-order-simulation.md` | static proof |
| Privacy/abuse posture | `privacy-abuse-review.md` | review, decisions logged |
| Cross-operation races + corruption recovery | cross-race tests | add/delete, delete/delete, elder/delete, junk storage |
| Soak + delete completeness + example parity | soak tests | 3000 ops, nothing retrievable after delete, bundle=mock=seed |
| Payload budgets + flaky retry + replay pack | payload/replay tests | measured KB, timeout-after-apply safe, R1-R12 |
| Judge-day failure states | `judge-day-failure-drill.md` | state-by-state, mock-proven |

## Waits for activation (capture in first hour, contract §11)
| Proof | Capture |
|---|---|
| AWS CLI + Amplify skill installed (Head env) | `aws --version` output |
| Credentials/permissions verified | identity output, redacted |
| Basic plan, overage OFF, $0 billing alert | console screenshot |
| `amplify.jsonc` blocks re-applied after init | diff + dry-run output |
| SDK import shape + typecheck | typecheck output |
| Env vars set before first build | env names (values redacted), preview loads |
| Preview migrations + seed applied | deploy/lint output |
| Example mehfil live, route + labelling | screenshot |
| Access matrix all-pass on preview (incl. create idempotency) | matrix output saved |
| Two-device chain, tihai, capsule, elder playback | recordings/screenshots, Bjli listens |
| Rollback drill on preview | deployment IDs, timing, URL proof |
| Production deploy (Bjli's yes) + matrix re-run | production URL + screenshots |
| Keep-warm check before judging | scheduled check evidence |
| Phone/camera/ears | Bjli's device testing |

## Never in the proof pack
Credentials, secret keys, creator tokens, player secrets, unredacted
env values, personal data beyond test fixtures.
