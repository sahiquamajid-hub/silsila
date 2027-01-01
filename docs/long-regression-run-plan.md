# Silsila — Long Regression Run Plan (Worker 4)

Status: prepared for Head (Pookie) while Head integration is in
progress, so long testing starts the moment the integrated app
arrives. Nothing here has been run against the real app yet: every
result is UNVERIFIED until executed and evidenced as specified.
No testers are contacted under this plan.

## 0. Entry criteria (do not start the long run without these)

- Integrated build identifier from Head (commit/build number + URL
  or local run instructions) recorded in the evidence folder.
- Integration paths for real modules, so test imports can be swapped
  per `integration-regression-checklist.md`.
- Decision log answers (A1–A8, T6, raw-vs-quantized, scheduler) or an
  explicit Head note of which remain open — open decisions make the
  affected tests BLOCKED (decision), never silently PASS/FAIL.
- If the build is local-only, cloud-dependent rows are
  BLOCKED (cloud), per manual QA checklist.

## 1. Run order

| Phase | What | Repetitions | Device/mode |
|---|---|---|---|
| 1 | Automated suite on real modules, one file at a time (all 22 test files, 159 tests, swap order per integration runbook), then full suite | 1× per file during swap; full suite 3× (catches flaky/order-dependent tests) | Repo environment; `npx vitest run tests/` |
| 2 | Manual QA sections A–B (landing, camera/Tap choice, practice, record) | 2× | Android Chrome (camera), then Tap mode |
| 3 | Manual QA C–D (review, share, add layer, tihai) | 2×, second time on a different device/browser | Android Chrome + iOS Safari if available; otherwise record as device gap |
| 4 | Manual QA E–G (link open, chain completion, route playback, capsule, delete) | 2× | Fresh profile each time; second device for the "friend" role |
| 5 | Manual QA H (accessibility, reduced motion, keyboard, captions/labels) | 1× full, repeats only on failures | Desktop keyboard + phone |
| 6 | Judge first-60-seconds test | 3 runs, fresh profile each, different person if possible | Phone, sound on, recording from before tap |
| 7 | Soak/repeat checks (§2) | As specified per check | Mixed |
| 8 | Proof-gap evidence capture (real chain/elder only when recruiting decision + consent allow; otherwise labelled example, recorded as known weakness) | 1× per available proof item | As available |
| 9 | Regression re-run after fixes: failing phase + Phase 1 full suite + judge test | Until two consecutive clean full passes or Head stops the run | Same matrix |

A phase does not start until the previous phase's failures are filed
as bugs (not necessarily fixed). Blocking failures (app will not
load, cannot record, cannot share, chain cannot complete) stop the
run and go to Head immediately, not at the end.

## 2. Soak / repeat checks

Each check records: attempts, successes, failures, evidence link.
"Mostly worked" is not a result; the count is the result.

| Check | Procedure | Repetitions | Pass condition |
|---|---|---|---|
| Chain creation repeat | Create a new chain, add first layer, save | 10× | 10/10 saved with a working link; no duplicate/ghost chains |
| Share link reopen | Open the same chain link in a fresh profile | 10× | 10/10 load the same state; no stale or empty chain |
| Refresh mid-flow | Refresh during practice, recording, review, and after save | 3× per point | No crash; state either preserved or cleanly restarted with a clear message; saved layer never duplicated |
| Double-save / double-tap | Tap save/share/record repeatedly and fast | 5× per button | Exactly one layer/link results; no duplicates |
| Concurrent add | Two devices open the same missing role; both save | 3× | First accepted wins; second gets clear "chain updated / role already taken"; no silent overwrite (Head decision) |
| Same-player repeat | Same normalized name tries consecutive layers; then a different name on same device | 3× | Same name blocked with clear message; different name allowed (Head decision) |
| Empty layer | Save/share with zero events | 3× | Blocked with "play something first" (Head decision) |
| Slow network | Throttled connection (slow 3G profile) for load, save, link open | 3× each | No silent data loss; clear loading/error states; retry works |
| Offline mid-save | Go offline during save, then reconnect | 3× | Clear error; no half-saved chain; retry does not duplicate |
| Camera denied | Deny permission; also revoke mid-session | 3× | Tap mode offered with equal dignity; no dead end |
| Camera unavailable | Device/browser without camera access | 1× | Tap mode path complete end to end |
| Elder line missing | Chain with no elder voice; chain where elder file fails to load | 3× | Chain plays cleanly without it; no broken player, no fake substitute voice |
| Elder line present | Valid elder recording with consent flag | 3× | Plays in flow, labelled, transcript/caption if provided |
| Long session | App left open 30+ minutes, then record | 1× | No drift/crash; theka still on grid |
| Back-button / navigation | Back/forward through flow at each step | 2× | No lost saved layer; no duplicate submission |
| Link after delete | Creator deletes with token; open link; wrong/missing token attempts | 3× | Correct token deletes and link stops working; wrong/missing token does not (Head decision) |
| Expired/unknown link | Random or malformed chain link | 3× | Clear not-found state; no crash, no other chain's data |

## 3. Evidence folder structure and naming

Every PASS needs evidence; a PASS without evidence is downgraded to
UNVERIFIED in the report.

```
evidence/
  <build-id>/
    00-entry/            build id, URL, decision-log state, device list
    01-automated/        full test output per run (run1.txt …)
    02-manual-A-H/       checklist copy with results + screenshots
    03-judge-60s/        recordings + one-sentence summaries
    04-soak/             counts table + failure recordings
    05-proof-gap/        chain/elder evidence or known-weakness note
    06-bugs/             one file per bug: BUG-001.md …
    report.md            final run report (delivery format)
```

Naming: `<phase>-<check-id>-<device>-<mode>-<attempt>.<ext>`,
e.g. `02-B8-android-camera-1.png`, `03-judge-run2.mp4`,
`04-double-save-tap-3.mp4`. Dates/times in the report, not filenames.
Screenshots show the state claimed; recordings start before the tap
they are evidence for. No real participant's private detail in
evidence filenames or screenshots.

## 4. Bug report format (every failure, no exceptions)

```
BUG-<n>: <one-line title>
Build: <build id / URL>   Phase/check: <e.g. 04 double-save>
Device/browser/mode: <…>   Network: <normal/throttled/offline>
Steps to reproduce: 1… 2… 3…
Expected: <per test plan / Head decision>
Actual: <what happened>
Frequency: <x of y attempts>
Evidence: <file in evidence/…/06-bugs or linked recording>
Severity: blocker / major / minor (blocker = stops the loop)
Notes: <workaround if any; related decision if open>
```

Failing automated tests are bugs, not obstacles: never delete, skip,
or weaken an assertion to go green without a Head decision recorded
in the decision log.

## 5. Exit criteria and report

The long run is complete when: Phase 1 full suite passes 3× on real
modules; manual A–H executed with evidence (cloud rows PASS only on
a deployed build, else BLOCKED (cloud)); judge test run 3× against
the final pass bar (first sound by 50s, loop described by 60s,
unaided); soak counts recorded; every failure filed as a bug.
The final report uses the standard delivery format — files changed,
how to run, tests actually run with counts, what was not tested,
known issues — and updates the coverage map and claims matrix only
where evidence proves a claim.

## Audit (Worker 4)

- Phases: entry criteria, 9-phase run order, soak/repeat checks
  with counts, evidence folder/naming, bug format, exit criteria.
- Soak: automated full suite 3x, manual A-H, judge 60s test 3 runs,
  repeat/soak counts recorded; failures filed, never silently retried
  to green.
- Evidence: every row result needs its named evidence file;
  PASS without evidence downgrades to UNVERIFIED; cloud rows on a
  local build are BLOCKED (cloud), never PASS.
- Blocker rules: a blocker (stops the loop) stops that phase and
  goes to Head immediately with the bug report; independent phases
  continue. No skipping/deleting failing tests to go green.

## Phase status vs latest evidence (audit 2026-12-30)

No phase has started on the real app; no start is claimed.
Suite: 22 test files, 159 tests, 159/159 against reference double
only. Phase 1 file list updated from 5 named files to all 22.

| Phase | Entry condition | Blocked on |
|---|---|---|
| 1 automated real modules | build ID + repo paths from Head | integration run |
| 2 manual A-B | phase 1 failures filed + build | build + device |
| 3 manual C-D | phase 2 done | build + device (iOS gap if unavailable) |
| 4 manual E-G | phase 3 done | cloud for link/chain/delete rows |
| 5 manual H | build | build + device |
| 6 judge 60s | build, fresh phone, sound on | device |
| 7 soak/repeat | phases 1-6 failures filed | build + cloud rows BLOCKED (cloud) local |
| 8 proof-gap capture | recruiting decision + consent | session (user decision via Head) |
| 9 regression re-run | fixes landed | integration run + build |

Exact counts: 9 phases, 0 started, 0 complete. Blocked-on
primary: integration 2 (1, 9), build/device 4 (2, 3, 5, 6),
cloud 2 (4, 7), session 1 (8).

Re-audit 2026-12-30: 9 phases, 0 started, 0 complete.
Blocked by primary unblocker: integration 2, build/device
4, cloud 2, session 1. Phase 1 is all 22 test files,
159 tests, against real modules at integration. No phase
start claimed without evidence.

Re-audit 2026-12-30: 9 phases, 0 started, 0 complete,
blocked primary integration 2, build/device 4, cloud 2,
session 1, phase 1 all 22 test files and 159 tests, no
phase start claimed.

Re-audit 2026-12-30: phases 9, started 0, complete 0,
blocked integration 2/build-device 4/cloud 2/session 1.
