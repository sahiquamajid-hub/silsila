# Silsila — First Integrated Build: Manual QA Priority Order (Worker 4)

The first 20 checks, in run order, for the first integrated build.
Each: why it is early, and whether a failure is a blocker (stops
further QA / goes to Head immediately) or a logged bug (QA
continues). Cloud-dependent checks on a local-only build are
BLOCKED (cloud), never PASS, and do not count as failures.
Manual row IDs refer to `docs/manual-qa-checklist.md`.

| # | Check | Why first | Fail = | Status vs latest evidence (not PASS) |
|---|---|---|---|---|
| 1 | Landing loads, example mehfil labelled (A1/A2) | Nothing else matters if first screen fails | Blocker | Manual (build) |
| 2 | Judge first-60s: first sound by 50s unaided | Head pass bar; core promise | Blocker | Device (real phone, unaided) |
| 3 | Tap mode immediate, sound on tap (B1/B2) | Tap is the equal path; audio unlock | Blocker | Device (tap/ear) |
| 4 | Count-in + theka audible, sam/khali cues (B4) | Musical spine of every layer | Blocker | Device (ear) |
| 5 | Record a dholak layer, review, redo (B3/B5) | Core loop step 1 | Blocker | Manual (build) — BUG-003 case mapping to watch |
| 6 | Empty layer blocked with clear message (B5) | Locked decision, easy regression | Bug | Automated-covered: tests/events-validation.test.ts, tests/layer-rules.test.ts — BUG-004 divergence to watch |
| 7 | Name/area after take, 1–40 enforced (B7) | Locked limits, friction point | Bug | Automated-covered: tests/name-validation.test.ts, tests/layer-input.test.ts — BUG-004 name-length divergence to watch |
| 8 | Save chain, share link produced (E1) | Core loop step 2; cloud row if local | Blocker | Cloud BLOCKED (cloud) on local build |
| 9 | Second phone opens link, hears layer 1 (E2) | The chain premise itself | Blocker | Cloud BLOCKED (cloud) |
| 10 | Missing role pre-selected, changeable (E2) | Locked default-role decision | Bug | Manual (build) |
| 11 | Same name cannot add next layer (E3) | Locked same-player rule | Bug | Automated-covered: tests/validate-append.test.ts (server half cloud) |
| 12 | Different name same phone can add (E4) | Shared family phone reality | Bug | Automated-covered: tests/validate-append.test.ts |
| 13 | Layer 2 + layer 3 complete the chain (E2/F1) | Full loop exists | Blocker | Cloud BLOCKED (cloud) for saved layers |
| 14 | Guided tihai, ninth hit lands on sam (F1) | Signature moment; D31 behaviour recorded | Blocker | Automated-covered: tests/tihai-detail.test.ts, tests/d23-d26-evidence.test.ts (guided UI still manual) — BUG-003 case mapping |
| 15 | Route playback across map (F4) | Payoff screen | Bug | Manual (build) — BUG-002 closing-sam/onBoundarySam to watch |
| 16 | Memory Capsule: date only, no exact time (F5) | Locked privacy decision | Bug | Manual (build) |
| 17 | Elder voice record/play within 15s cap (D1–D5) | Emotional core; locked limits | Bug | Device (mic/ear) — BUG-001 elder cap conflict, blocker-class |
| 18 | Camera permission denied → Tap fallback (C3) | Most likely real-world failure | Bug | Device (real phone camera) |
| 19 | Broken/old link shows clear error (E6) | Forwarded links will break | Bug | Cloud BLOCKED (cloud) |
| 20 | Creator delete works, link dies (G1–G4) | Locked delete promise; cloud row if local | Bug | Cloud BLOCKED (cloud) |

## After the 20

Continue manual sections in order (C camera gestures on a real
phone — UNVERIFIED until device/ear test, H accessibility/network),
then long regression plan phases. Any blocker above: stop, file
the bug with evidence (screenshot/video, device/browser, build ID,
steps verbatim), report to Head immediately, and do not proceed
to tester sessions or claims updates on a broken core loop.

## Evidence map audit (2026-12-30)

Exact counts of 20 by primary blocker: manual 5 (1, 5, 10, 15,
16), device 5 (2, 3, 4, 17, 18), automated-covered 5 (6, 7, 11,
12, 14 — against the reference double; real-module run still
pending, so covered does not mean product-verified), cloud 5
(8, 9, 13, 19, 20 — BLOCKED (cloud) on a local build).
BUG marks: BUG-001 on 17, BUG-002 on 15, BUG-003 on 5 and 14,
BUG-004 on 6 and 7. No check is PASS; this is a preparation map
only. Automated-covered checks still get their manual row run on
the real build.

Re-audit 2026-12-30: fail-as-blocker 9 (1, 2, 3, 4, 5, 8,
9, 13, 14), fail-as-logged-bug 11. Primary blocker counts
manual 5, device 5, automated-covered 5, cloud 5.
BUG-001 on 17, BUG-002 on 15, BUG-003 on 5 and 14,
BUG-004 on 6 and 7. Cloud rows BLOCKED (cloud) on a
local build. No check PASS.

Re-audit 2026-12-30: fail-as-blocker 9, fail-as-logged
bug 11, primary blocker manual 5, device 5, automated
5, cloud 5, BUG-001 on 17, BUG-002 on 15, BUG-003 on
5 and 14, BUG-004 on 6 and 7, cloud rows BLOCKED
(cloud) on local build, PASS 0.

Re-audit 2026-12-30: fail-as-blocker 9, fail-as-logged-bug 11,
primary blocker manual/device/automated/cloud 5 each, PASS 0.
