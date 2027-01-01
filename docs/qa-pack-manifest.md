# Silsila — QA Pack Manifest (Worker 4)

Status: for Head (Pookie) at integration. The SHA-256 prefix identifies the LATEST version of each file. In the shared folder, older copies of the same name carry different suffixes — **integrate only the copy whose hash prefix matches this manifest**; every other copy is superseded. States are Worker 4's understanding from Head's messages; Head confirms. This manifest does not list itself (its own hash would change on every edit); the latest manifest is the one Head most recently accepted.

| File | SHA-256 (first 12) | State | Blocked on | Integration destination |
|---|---|---|---|---|
| `docs/test-plan.md` | `3c33210334be` | Accepted this stage | §9 conventions 1,2,3,5,9 via decision brief | docs/ |
| `docs/tester-script-consent.md` | `c1d2b165ecdf` | Accepted this stage | Claims row 1 verification; retention/contact | docs/ |
| `docs/article-video-outline.md` | `b7ef500e150f` | Accepted; superseded as drafting base by article draft + demo script | Real data placeholders | docs/ (reference) |
| `docs/manual-qa-checklist.md` | `a34886bf6f67` | Accepted | Build/link to run; cloud rows BLOCKED (cloud) | docs/ |
| `docs/claims-privacy-verification-matrix.md` | `faf2e4d67ab2` | Accepted | All rows NOT YET VERIFIED; build/cloud/sessions | docs/ |
| `docs/README-draft.md` | `b6862b18ef1b` | Draft, MIT updated | Links/commands/screenshot/cost placeholders | Repo root as README.md after finalization checklist |
| `docs/CREDITS-draft.md` | `03dc3f51bc8d` | Draft | Real asset sources/licences | Repo root as CREDITS.md after completion |
| `docs/licence-comparison.md` | `ca830b62b696` | Accepted; decision made (MIT) | None — historical | docs/ (reference) |
| `docs/session-data-sheet-template.md` | `6778671aa00e` | Accepted | Sessions (recruiting decision) | docs/ |
| `docs/qa-readiness-index.md` | `351780aa62e2` | Accepted | Build/link, §9 conventions | docs/ |
| `docs/builder-center-article-draft.md` | `10af9a5bd557` | Tightened draft, awaiting Head review | Placeholders A-2..A-16, VERIFY rows | docs/ until submission |
| `docs/demo-video-script.md` | `797adee568c9` | Tightened draft, awaiting Head review | Real chain/elder/consent, competition name | docs/ until filming |
| `docs/demo-video-captions.md` | `2d2db0dbf04d` | Draft, awaiting Head review | Elder transcript, user lines, real quote | docs/ until filming |
| `docs/placeholder-tracker.md` | `fd88a4ff5ed0` | Current; A-1/A-6/R-5 filled (title/MIT) | All other placeholders open | docs/ |
| `docs/coverage-map.md` | `f603cc79b964` | Accepted | Gaps listed inside | docs/ |
| `docs/integration-regression-checklist.md` | `d490328ad8ed` | Accepted | Integration paths from Head | docs/ |
| `docs/coverage-gaps-test-design.md` | `887c1ee5d617` | Awaiting Head review | T6, raw-vs-quantized, scheduler decisions | docs/ |
| `docs/head-decision-brief.md` | `ea1a3a4c20a0` | Awaiting Head decisions | Decision log to be filled by Head | docs/ |
| `docs/tester-consent-one-page.md` | `64b1094e7114` | Draft, awaiting Head review | Final wording, retention/contact, claims row 1 | docs/; print only after approval |
| `docs/submission-day-checklist.md` | `49d7f21e6d01` | MIT updated, awaiting review | Official-page verification on the day | docs/ |
| `docs/readme-finalization-checklist.md` | `b0fa7d5dc6ab` | MIT updated, awaiting review | README placeholders/VERIFY tags | docs/ |
| `docs/adversarial-judge-review.md` | `2232f8b84d85` | Awaiting Head review | Proof gap (build/chain/sessions) | docs/ (internal) |
| `docs/proof-gap-closing-plan.md` | `997b1bc24c34` | Awaiting Head review | Build, consent final, recruiting decision | docs/ |
| `docs/judge-first-60-seconds-test.md` | `41ac56fa6de8` | Accepted; pass bar final (Head decision) | Live link to run | docs/ |
| `docs/long-regression-run-plan.md` | `59a2768da36d` | Awaiting Head review | Integrated build + paths | docs/ |
| `docs/evidence-log-template.md` | `cc71e461561c` | Skeleton, awaiting build | Integrated build | docs/ |
| `docs/bug-log-template.md` | `0a28aed3acbe` | Skeleton, awaiting build | Integrated build | docs/ |
| `docs/performance-test-design.md` | `d2235cad2fb4` | Budgets accepted as targets (Head) | Integrated build + mid-range Android | docs/ |
| `docs/urdu-wording-review-checklist.md` | `5b8edea79bcf` | Awaiting Head review; final wording Head's | Integrated build screens | docs/ |
| `docs/accessibility-deep-checklist.md` | `dd6f763cf2d3` | Targets accepted (Head); awaiting run | Integrated build + assistive tech | docs/ |
| `docs/privacy-abuse-case-test-design.md` | `7823cc8ad5a9` | Date-only capsule decided (Head); awaiting run | Deployed build (cloud rows) | docs/ |
| `docs/no-spend-cost-guardrail-test-design.md` | `382ba8468a1b` | Awaiting Head review | AWS activation + official docs | docs/ |
| `docs/browser-device-compatibility-matrix.md` | `5d6d7c79d9c4` | Awaiting Head review | Integrated build + devices | docs/ |
| `docs/share-link-journey-test-design.md` | `8a06f4c2e9fd` | Share wording decided (Head); awaiting run | Deployed build + real phones | docs/ |
| `docs/error-empty-state-review-checklist.md` | `50a1bac626df` | Take/offline decisions recorded (Head); awaiting run | Integrated build | docs/ |
| `docs/first-run-friction-audit-design.md` | `382f936beab5` | 7 recommendations accepted (Head); awaiting run | Integrated build | docs/ |
| `docs/return-visit-test-design.md` | `d0f658577803` | Awaiting Head review | Deployed build + aged links | docs/ |
| `docs/backward-compatibility-test-design.md` | `297f49980577` | Schema versioning accepted (Head); awaiting run | Two deployed builds | docs/ |
| `docs/deploy-smoke-rollback-checklist.md` | `5ac852725f29` | Awaiting Head review | AWS activation + deploys | docs/ |
| `docs/incident-playbook.md` | `e0c8a8b249a4` | Preparation only; no incident | Live deployment | docs/ |
| `docs/user-final-check-script.md` | `1d69c16cb9fb` | Awaiting Head review | Integrated build | docs/ |
| `docs/decision-log.md` | `5dcc43c09ade` | Awaiting Head review | Head decisions as made | docs/ |
| `docs/pending-decisions-evidence-list.md` | `a8226cfcad70` | Awaiting Head evidence | Worker 2/3 contracts | docs/ |
| `docs/adversarial-fuzz-design.md` | `3a23b8d56572` | Awaiting Head review | Worker 3 contract | docs/ |
| `docs/mutation-audit.md` | `3eef172f3716` | Awaiting Head review | Real modules re-audit | docs/ |
| `docs/determinism-flakiness-audit.md` | `5fed1e7881dd` | Awaiting Head review | Repo Vitest run | docs/ |
| `docs/server-half-test-design.md` | `6f647423cf30` | Awaiting Head review | Backend contract + deploy | docs/ |
| `docs/integration-day-runbook.md` | `23760782632f` | Awaiting Head review | Contracts/build | docs/ |
| `docs/manual-qa-priority-order.md` | `3cfae67f01e9` | Awaiting Head review | First build | docs/ |
| `tests/quantizer.test.ts` | `e2a165c292f4` | 49/49 suite vs reference double | Real module import (A1-A3) | tests/ |
| `tests/theka-tihai.test.ts` | `047db6f5483c` | 49/49 suite vs reference double | Real modules (A4) | tests/ |
| `tests/layer-rules.test.ts` | `c5462fdcd109` | 49/49 suite vs reference double | Real modules (A5) | tests/ |
| `tests/privacy-claims.test.ts` | `b8246f5e7625` | 49/49 suite vs reference double | Real payload fixture | tests/ |
| `tests/negative-security.test.ts` | `5957ffae8fc4` | 49/49 suite vs reference double | Real validation (A6-A8) | tests/ |
| `tests/fixtures/synthetic-fixtures.ts` | `c72ee42e5376` | Synthetic only, labelled | Real shared types (A5) | tests/fixtures/ |
| `tests/fixtures.test.ts` | `6f00db2c36e5` | 55/55 suite vs reference double | Real shared types (A5) | tests/ |
| `tests/support/reference-implementation.ts` | `4b0a9f8fceed` | TEST DOUBLE ONLY — delete at integration | Replaced by real modules | tests/support/ temporarily; never ship in app |
| `tests/scheduler.test.ts` | `1c884f409713` | S4/S6/S7 vs double; interface assumed | Real scheduler API from Head | tests/ |
| `tests/fuzz-boundaries.test.ts` | `36cf12fedd8d` | 8 tests vs double | Real validation modules | tests/ |
| `tests/property-invariants.test.ts` | `e4501a915a4b` | 6 tests vs double | Real quantizer/scheduler | tests/ |

## Superseded — do not integrate

- Any shared-folder copy whose hash prefix does **not** match the
  table above, including earlier `test-plan`, `tester-script-consent`,
  `article-video-outline`, `manual-qa-checklist`, `claims-…`,
  `README-draft`, `CREDITS-draft`, `session-data-sheet-template`,
  `qa-readiness-index`, `builder-center-article-draft`,
  `demo-video-script`, `demo-video-captions`, `placeholder-tracker`,
  `reference-implementation`, `submission-day-checklist`, and
  `readme-finalization-checklist` copies.
- `docs/article-video-outline.md` as a drafting base (kept as
  reference; the article draft + demo script supersede it).
- `docs/licence-comparison.md` as a decision document (MIT decided;
  kept as reference).
- `tests/support/reference-implementation.ts` in the shipped app —
  test double only, deleted per integration checklist.

## Integration order reminder

1. Head decisions (decision brief log) → 2. test imports swapped one
file at a time (integration checklist) → 3. reference double deleted
only after verification → 4. README/CREDITS to repo root after their
checklists → 5. LICENSE (MIT) added by Head.
| `docs/import-swap-readiness.md` | `630b5fa116b5` |
| `docs/import-swap-mapping.md` | `2253d4f99302` |
| `tests/pan.test.ts` | `4775c5e4e63d` |
| `tests/support/real-adapter.ts` | `760378519403` |
| `tests/events-validation.test.ts` | `bfdf38b66150` |
| `tests/d23-d26-evidence.test.ts` | `1f778b913509` |
| `tests/constants-evidence.test.ts` | `448a116cf1cd` |
| `tests/elder-validation.test.ts` | `fbde30b7309a` |
| `tests/name-validation.test.ts` | `37b38f554301` |
| `tests/layer-input.test.ts` | `6fd17b3a7069` |
| `tests/scheduler-evidence.test.ts` | `077176b78423` |
| `tests/timing-coach.test.ts` | `c3c82206fbc4` |
| `tests/tihai-detail.test.ts` | `cae11a010459` |
| `tests/validate-append.test.ts` | `ddc81d948491` |
| `tests/theka-groove.test.ts` | `2387e26c608b` |
| `tests/data-shapes.test.ts` | `b1c169d29997` |

## State counts (audit 2026-12-30)

78 files: 53 docs, 22 tests, 1 fixtures, 1 test double, 1
adapter. 76 manifest rows; the manifest does not list
itself. Orphan files 0 apart from the manifest itself,
manifest rows without a file 0.

| `docs/integration-handoff-summary.md` | `73e1230b2d45` |

## Count refresh (2026-12-30)

78 files: 53 docs, 22 tests, 1 fixtures, 1 test double,
1 adapter. Manifest rows 77 (manifest does not list
itself), orphan files 0, rows without a file 0.

## Final manifest reconciliation (2026-12-30)

78 files: 53 docs, 22 tests, 1 fixtures, 1 double,
1 adapter. Manifest rows 77 (manifest itself not listed),
orphan files 0 apart from the manifest, rows without a
file 0, every listed hash verified, zip clean.

Re-audit 2026-12-30: 78 files, 53 docs, 22 test files,
manifest rows 77, orphan 0 apart from manifest itself,
row without file 0, hash mismatch 0, zip testzip clean.

Re-audit 2026-12-30: files 78, docs 53, test files 22,
rows 77, orphan 0, row without file 0, hash mismatch 0,
zip testzip clean.
