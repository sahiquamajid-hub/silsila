# Silsila — Manual QA Checklist (Worker 4)

Status: DRAFT for Head (Pookie) review. Nothing here has been run yet —
every row is **UNVERIFIED** until someone runs it on a real device and
attaches the evidence named in the last column. A row passes only with
evidence; "looked fine" without evidence is not a pass.

## How to run a pass

- Record for the whole pass: date, build/link tested, device + OS +
  browser, tester name/role, network (Wi-Fi/mobile).
- Run the full checklist once in Tap mode and once in Camera mode.
- Run at least: one Android phone (mid-range if possible), one iPhone,
  one desktop browser. Note which rows each device covered.
- File failures with the bug-report format in `test-plan.md` §8 and link
  the bug ID in the Result column.
- Evidence naming: `QA-<row>-<device>-<yyyymmdd>.<ext>`
  (e.g. `QA-C3-android-20260101.mp4`). Screenshots must not show private
  notifications, exact location, or anyone who has not consented.

Result values: `PASS (evidence attached)` / `FAIL (bug ID)` /
`BLOCKED (why)` / `NOT RUN`.
**Local-only build caveat:** rows that depend on real cloud share/delete
(most of E and G, and any live-URL behaviour) are marked
`BLOCKED (cloud)` on a local-only/mock build — never PASS. A local mock
pass is not evidence for a cloud claim.

## A. Landing & example mehfil

| # | Step | Expected result | Evidence needed |
|---|---|---|---|
| A1 | Open the app link fresh (no prior visit) | Landing explains the idea in one screen; clear way to start; no login prompt | Screenshot of landing |
| A2 | Open the example mehfil | Clearly labelled as an example; plays theka + layers; does not create a chain or count as your layer | Screenshot showing the example label + short video of playback |
| A3 | From example, start your own chain | You reach mode choice (camera/tap) without confusion or a dead end | Video of the path |

## B. Tap mode

| # | Step | Expected result | Evidence needed |
|---|---|---|---|
| B1 | Choose Tap mode | Practice/coach starts; ghost hand or beat cues visible; sam (1) and khali (5) distinguishable | Screenshot + video |
| B2 | In practice, tap each Dholak sound (Dha, Ge, Na) | Each tap sounds immediately, correct bol, no noticeable lag. Practice may let you hear sounds, but recording is one assigned/missing role only (see B8) | Video with sound on |
| B3 | In practice, tap each Harmonium sound (Sa, Re, Ga, Pa) and Taali | Correct sounds; in practice only the sounds being checked are offered, and recording stays single-role (B8) | Video with sound on |
| B4 | Record a layer: 4-beat count-in, then 2 cycles | Count-in clearly 4 beats; recording window is 2 keherwa cycles at 90 BPM; theka plays all 8 matras under you | Video with sound; note any timing feel issue |
| B5 | Try to save an empty layer (tap nothing) | Save/share blocked; clear message to play something first; no link produced | Screenshot of message |
| B6 | Review your layer | Playback sounds like what you tapped, snapped to the grid; you can re-record or continue | Video with sound |
| B7 | Complete layer + share | Share link produced; name/area label asked once, clearly | Screenshot (hide the actual link if sharing evidence widely) |
| B8 | During recording, try to switch role or trigger another role's sounds | Not possible: one layer = one assigned/missing role. No role switch and no other role's sounds are available while recording (practice sound-checks in B2/B3 do not carry into the recorded layer) | Video showing controls during record |

## C. Camera mode & permission

| # | Step | Expected result | Evidence needed |
|---|---|---|---|
| C1 | Choose camera mode, allow permission | Camera preview starts; hand tracking responds; a permission explanation is visible before/at permission. **Note:** the exact in-app wording about camera frames must match the verified claim only — do not treat any draft wording as final copy until claims matrix row 1 is VERIFIED; flag any mismatch as a bug | Screenshot of permission explanation + video of tracking |
| C2 | Play Dha/Ge/Na with hand gestures in ordinary room light | Gestures trigger the intended bols reliably enough for a non-musician; false triggers noted honestly | Video (hands only is fine) + note of miss/false-trigger count |
| C3 | Deny camera permission | Clear fallback to Tap mode offered immediately; no dead end, no repeated nagging | Screenshot of fallback |
| C4 | Revoke permission in browser settings, reload, try camera again | Same graceful fallback as C3 | Screenshot |
| C5 | No camera / camera busy (another app using it) | Clear message + Tap fallback | Screenshot |
| C6 | Hand out of frame / two hands / low light during record | No crash; cues tell you what to do; layer still saves what was played | Video + notes |
| C7 | Background the tab / lock phone mid-record, return | No crash; state is recoverable or clearly restarted; no half-saved layer | Notes + screenshot of state on return |

## D. Elder voice line

| # | Step | Expected result | Evidence needed |
|---|---|---|---|
| D1 | Skip the elder line entirely | Chain proceeds normally; no nagging | Video/screenshot |
| D2 | Record an elder line, play it back before saving | Recording/playback clear; can delete and redo | Video with sound (only with the speaker's consent) |
| D3 | Deny microphone permission | Clear message; can continue without the line | Screenshot |
| D4 | Open the shared chain on another device | Elder line plays where placed; rest of chain unaffected | Video with sound on second device |
| D5 | Chain whose elder audio fails to load (e.g. offline) | Line is silent, chain still plays; no error wall | Notes + screenshot |

## E. Share link & friend adds a layer

| # | Step | Expected result | Evidence needed |
|---|---|---|---|
| E1 | Open share link on a different device/browser, no login | Chain plays; missing role is clear; no account prompt | Video on second device |
| E2 | Friend adds the missing role and saves | New layer joins; earlier layer unchanged (locked) | Before/after screenshots or video |
| E3 | Same `playerName` tries to add the next layer too | Blocked with clear message; chain unchanged. (Best-effort identity only — see test-plan L1) | Screenshot of message |
| E4 | Different name on the same phone adds next layer | Allowed (shared family phone path) | Video/screenshot |
| E5 | Two people add the same missing role at nearly the same time | First accepted wins; second sees clear "chain updated / role already taken" message; nothing silently overwritten | Screenshots from both devices + notes on timing |
| E6 | Open a broken/edited link | Friendly error; no crash, no partial playback | Screenshot |
| E7 | Refresh / double-tap save during adding | No duplicate layer created | Screenshot of layer count |

## F. Tihai, route playback, Memory Capsule

| # | Step | Expected result | Evidence needed |
|---|---|---|---|
| F1 | Complete the third layer | Guided tihai is offered (Dha Ge Na ×3), cues followable by a non-musician | Video with sound |
| F2 | Land the tihai | Ninth hit lands on sam; resolution feels together, not drifting | Video with sound; ear judgement noted — UNVERIFIED until user hears it |
| F3 | Fail/skip the tihai | A way forward exists (retry/skip); three layers not lost | Screenshot of options |
| F4 | Route playback | Stylised Karachi map; areas appear in layer order; no exact location pins; timing matches the grid | Video |
| F5 | Memory Capsule | Shows finished chain (players, areas, date), replays it, nothing private beyond what players entered | Screenshot |
| F6 | Reopen capsule link later / on another device | Same capsule, plays without login | Screenshot on second device |

## G. Delete flow

| # | Step | Expected result | Evidence needed |
|---|---|---|---|
| G1 | Creator deletes the chain (correct creator token path) | Confirmation asked; chain deleted; link no longer plays it | Screenshots: confirm, deleted, link-after |
| G2 | Non-creator (only the share link) tries to delete | No delete path, or delete refused; chain intact | Screenshot |
| G3 | Delete twice / delete already-deleted chain | Clean message, no crash | Screenshot |
| G4 | Friend with old link after deletion | Friendly "not available" state, no partial data | Screenshot |

## H. Cross-cutting

| # | Step | Expected result | Evidence needed |
|---|---|---|---|
| H1 | Whole flow on a small phone screen | Controls reachable, text legible, cues not overlapped | Screenshots per screen |
| H2 | Slow/flaky network during save | Failure surfaced; recorded layer not silently lost; retry possible | Notes + screenshot of failure state |
| H3 | Sound check with headphones and phone speaker | Bols recognisable, harmonium in tune, taali not harsh, theka steady at 90 BPM | Listener notes — UNVERIFIED until user listens |
| H4 | Urdu/Roman Urdu wording pass | Wording warm and clear; no confusing English-only instruction at a key step | List of screens checked + any wording bugs |
| H5 | Accessibility basics | Sam/khali are NOT identified by colour alone (label/shape/position also distinguishes them); visual beat cues are understandable with sound off; desktop keyboard navigation and screen-reader basics work for the main flow; tap targets are comfortably tappable; large text does not break layout. Reduced motion: if it is not offered, record it as a **known gap** — do not leave it as 'if offered' | Notes + screenshots; muted video of beat cues; list of any gaps found |

## Pass record template

```
Date:            Build/link:            Tester:
Device/OS/browser:                      Network:
Mode: tap / camera
Rows run:        PASS:   FAIL (bug IDs):   BLOCKED:   NOT RUN:
Evidence folder/link:
Overall notes (timing feel, confusion points):
```

## Audit (Worker 4)

- Sections A-H all present: landing/example, Tap, camera, elder
  voice, share link/friend layer, tihai/route/capsule, delete,
  cross-cutting. Every row has step, expected result, evidence.
- Evidence rule: a row passes only with the named evidence
  attached; "looked fine" is not a pass. Results are PASS
  (evidence attached) / FAIL (bug ID) / BLOCKED (why) / NOT RUN.
- Cloud rows on a local-only/mock build are BLOCKED (cloud),
  never PASS; a local mock pass is not evidence for a cloud claim.
- Locked values: no stale values (quantized only / 10 seconds /
  2 MB / max 80). Elder limits 15s/512KB/webm-mp4-ogg and name/area
  1-40 apply where those rows check them, pending backend evidence.
- Priority order for the first build is manual-qa-priority-order.md;
  results land in evidence-log-template.md rows, blockers first.

## Section counts (audit 2026-12-30)

45 checks: A landing/example 3, B Tap 8, C camera 7,
D elder voice 5, E share/friend layer 7, F tihai/route/
capsule 6, G delete 4, H cross-cutting 5. All 45 need the
build; device/ear rows sit in B, C, D, F and H; cloud
BLOCKED rows are E, F and G end-to-end plus D4/D5 and F6.
BUG marks: BUG-001 on D, BUG-002 on F4, BUG-003 on B/F1,
BUG-004 on B5/B7 validation. No check is PASS without
named evidence attached.

Re-audit 2026-12-30: 45 checks, A3 B8 C7 D5 E7 F6 G4
H5. BUG-001 on D, BUG-002 on F4, BUG-003 on B/F1,
BUG-004 on B5/B7. Cloud BLOCKED E/F/G end-to-end
plus D4/D5/F6 on local build. No PASS without evidence.

Re-audit 2026-12-30: 45 checks A3 B8 C7 D5 E7 F6 G4
H5, PASS 0; BUG-001 on D, BUG-002 on F4, BUG-003 on
B/F1, BUG-004 on B5/B7.

Re-audit 2026-12-30: total 45, sections A3 B8 C7 D5 E7 F6 G4 H5, PASS 0.
