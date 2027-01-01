# Silsila — Evidence Log (skeleton, Worker 4)

Status: EMPTY SKELETON. No result is pre-filled. Fill one row per executed check when the integrated build arrives, per `long-regression-run-plan.md`. Result values: PASS / FAIL / BLOCKED (cloud) / BLOCKED (decision) / UNVERIFIED. A PASS without an evidence filename is downgraded to UNVERIFIED. Evidence naming: `<phase>-<check-id>-<device>-<mode>-<attempt>.<ext>` inside `evidence/<build-id>/…`. No real participant's private detail in filenames.

Run header (fill at start): Run ID: ____  Build ID/URL: ____  Started: ____  Tester: ____  Devices: ____

| Run ID | Phase | Row / check | Device / mode | Result | Evidence filename | Bug ID | Retest result |
|---|---|---|---|---|---|---|---|
|  | 1-automated | swap+run quantizer.test.ts |  |  |  |  |  |
|  | 1-automated | swap+run theka-tihai.test.ts |  |  |  |  |  |
|  | 1-automated | swap+run layer-rules.test.ts |  |  |  |  |  |
|  | 1-automated | swap+run privacy-claims.test.ts |  |  |  |  |  |
|  | 1-automated | swap+run negative-security.test.ts |  |  |  |  |  |
|  | 1-automated | swap+run remaining 17 test files (22 total) |  |  |  |  |  |
|  | 1-automated | full suite run 1 |  |  |  |  |  |
|  | 1-automated | full suite run 2 |  |  |  |  |  |
|  | 1-automated | full suite run 3 |  |  |  |  |  |
|  | 2-5-manual | section A pass 1 |  |  |  |  |  |
|  | 2-5-manual | section A pass 2 |  |  |  |  |  |
|  | 2-5-manual | section B pass 1 |  |  |  |  |  |
|  | 2-5-manual | section B pass 2 |  |  |  |  |  |
|  | 2-5-manual | section C pass 1 |  |  |  |  |  |
|  | 2-5-manual | section C pass 2 |  |  |  |  |  |
|  | 2-5-manual | section D pass 1 |  |  |  |  |  |
|  | 2-5-manual | section D pass 2 |  |  |  |  |  |
|  | 2-5-manual | section E pass 1 |  |  |  |  |  |
|  | 2-5-manual | section E pass 2 |  |  |  |  |  |
|  | 2-5-manual | section F pass 1 |  |  |  |  |  |
|  | 2-5-manual | section F pass 2 |  |  |  |  |  |
|  | 2-5-manual | section G pass 1 |  |  |  |  |  |
|  | 2-5-manual | section G pass 2 |  |  |  |  |  |
|  | 2-5-manual | section H pass 1 |  |  |  |  |  |
|  | 2-5-manual | section H pass 2 |  |  |  |  |  |
|  | 6-judge-60s | judge run 1 |  |  |  |  |  |
|  | 6-judge-60s | judge run 2 |  |  |  |  |  |
|  | 6-judge-60s | judge run 3 |  |  |  |  |  |
|  | 7-soak | chain creation 10x |  |  |  |  |  |
|  | 7-soak | share link reopen 10x |  |  |  |  |  |
|  | 7-soak | refresh mid-flow |  |  |  |  |  |
|  | 7-soak | double-save/double-tap |  |  |  |  |  |
|  | 7-soak | concurrent add |  |  |  |  |  |
|  | 7-soak | same-player repeat |  |  |  |  |  |
|  | 7-soak | empty layer |  |  |  |  |  |
|  | 7-soak | slow network |  |  |  |  |  |
|  | 7-soak | offline mid-save |  |  |  |  |  |
|  | 7-soak | camera denied |  |  |  |  |  |
|  | 7-soak | camera unavailable |  |  |  |  |  |
|  | 7-soak | elder line missing |  |  |  |  |  |
|  | 7-soak | elder line present |  |  |  |  |  |
|  | 7-soak | long session 30min |  |  |  |  |  |
|  | 7-soak | back-button navigation |  |  |  |  |  |
|  | 7-soak | link after delete |  |  |  |  |  |
|  | 7-soak | expired/unknown link |  |  |  |  |  |
|  | 8-proof-gap | real chain / elder evidence or known-weakness note |  |  |  |  |  |
|  | 9-regression | re-run after fixes (failing phase + full suite + judge) |  |  |  |  |  |

## Priority 20 — first integrated build (blank, fill on build arrival)

Order and blocker rationale: docs/manual-qa-priority-order.md. Cloud rows on a local-only build: BLOCKED (cloud), never PASS. PASS without evidence filename downgrades to UNVERIFIED.

| Run ID | Phase | Row | Device/mode | Result | Evidence filename | Bug ID | Retest result |
|---|---|---|---|---|---|---|---|
|  | 0-priority20 | P01 landing + example labelled (A1/A2) [blocker] |  |  |  |  |  |
|  | 0-priority20 | P02 judge first-60s first sound 50s [blocker] |  |  |  |  |  |
|  | 0-priority20 | P03 Tap mode immediate + sound (B1/B2) [blocker] |  |  |  |  |  |
|  | 0-priority20 | P04 count-in/theka sam-khali cues (B4) [blocker] |  |  |  |  |  |
|  | 0-priority20 | P05 dholak layer record/review/redo (B3/B5) [blocker] |  |  |  |  |  |
|  | 0-priority20 | P06 empty layer blocked (B5) |  |  |  |  |  |
|  | 0-priority20 | P07 name/area after take 1-40 (B7) |  |  |  |  |  |
|  | 0-priority20 | P08 save chain + share link (E1) [blocker] |  |  |  |  |  |
|  | 0-priority20 | P09 second phone opens link hears layer 1 (E2) [blocker] |  |  |  |  |  |
|  | 0-priority20 | P10 missing role pre-selected changeable (E2) |  |  |  |  |  |
|  | 0-priority20 | P11 same name cannot add next (E3) |  |  |  |  |  |
|  | 0-priority20 | P12 different name same phone can add (E4) |  |  |  |  |  |
|  | 0-priority20 | P13 layer 2+3 complete chain (E2/F1) [blocker] |  |  |  |  |  |
|  | 0-priority20 | P14 guided tihai ninth on sam (F1) [blocker] |  |  |  |  |  |
|  | 0-priority20 | P15 route playback (F4) |  |  |  |  |  |
|  | 0-priority20 | P16 capsule date only no exact time (F5) |  |  |  |  |  |
|  | 0-priority20 | P17 elder voice within 15s cap (D1-D5) |  |  |  |  |  |
|  | 0-priority20 | P18 camera denied Tap fallback (C3) |  |  |  |  |  |
|  | 0-priority20 | P19 broken/old link clear error (E6) |  |  |  |  |  |
|  | 0-priority20 | P20 creator delete link dies (G1-G4) |  |  |  |  |  |

## Tally (fill at end, counts only — no invented numbers)

- Rows executed: __ / __  PASS: __  FAIL: __  BLOCKED (cloud): __
  BLOCKED (decision): __  UNVERIFIED: __
- Bugs filed: __ (blocker __ / major __ / minor __)
- Judge 60s: first sound by 50s in __/3 runs; loop described by 60s
  in __/3 runs (Head pass bar, final).


## Priority 20 evidence map (audit 2026-12-30)

P01-P20 map one-to-one onto manual-qa-priority-order.md checks
1-20: 20 rows, 20 checks, no orphan row, no check without a row.
Filename rule for every row: phase, P-number, device class, mode,
attempt only. Never a participant name, contact, exact location,
chain link, token, or elder-voice content in a filename.

| Row | Check | Evidence needed | Filename pattern |
|---|---|---|---|
| P01 | check 1 | screenshot landing + example label | `0-priority20-P01-<device>-<mode>-<attempt>.<ext>` |
| P02 | check 2 | timing note + screen recording | `0-priority20-P02-<device>-<mode>-<attempt>.<ext>` |
| P03 | check 3 | screen recording with audio | `0-priority20-P03-<device>-<mode>-<attempt>.<ext>` |
| P04 | check 4 | audio recording + screenshot cues | `0-priority20-P04-<device>-<mode>-<attempt>.<ext>` |
| P05 | check 5 | screen recording record/review/redo | `0-priority20-P05-<device>-<mode>-<attempt>.<ext>` |
| P06 | check 6 | screenshot blocked message | `0-priority20-P06-<device>-<mode>-<attempt>.<ext>` |
| P07 | check 7 | screenshots 40 accepted / 41 rejected | `0-priority20-P07-<device>-<mode>-<attempt>.<ext>` |
| P08 | check 8 | screenshot share link (link itself redacted in log) | `0-priority20-P08-<device>-<mode>-<attempt>.<ext>` |
| P09 | check 9 | second-phone screen recording | `0-priority20-P09-<device>-<mode>-<attempt>.<ext>` |
| P10 | check 10 | screenshot pre-selected role + changed role | `0-priority20-P10-<device>-<mode>-<attempt>.<ext>` |
| P11 | check 11 | screenshot same-player block | `0-priority20-P11-<device>-<mode>-<attempt>.<ext>` |
| P12 | check 12 | screen recording different name adds | `0-priority20-P12-<device>-<mode>-<attempt>.<ext>` |
| P13 | check 13 | screenshots layer 2 and 3 complete | `0-priority20-P13-<device>-<mode>-<attempt>.<ext>` |
| P14 | check 14 | screen recording tihai ninth on sam | `0-priority20-P14-<device>-<mode>-<attempt>.<ext>` |
| P15 | check 15 | screen recording route playback | `0-priority20-P15-<device>-<mode>-<attempt>.<ext>` |
| P16 | check 16 | screenshot capsule date, no exact time | `0-priority20-P16-<device>-<mode>-<attempt>.<ext>` |
| P17 | check 17 | audio file metadata: duration/bytes/type (no voice content in log) | `0-priority20-P17-<device>-<mode>-<attempt>.<ext>` |
| P18 | check 18 | screen recording denied -> Tap fallback | `0-priority20-P18-<device>-<mode>-<attempt>.<ext>` |
| P19 | check 19 | screenshot broken-link error | `0-priority20-P19-<device>-<mode>-<attempt>.<ext>` |
| P20 | check 20 | screenshots delete + dead link | `0-priority20-P20-<device>-<mode>-<attempt>.<ext>` |

Gap fixed in this audit: phase 1 listed only 5 named test-file
swap rows; suite is now 22 test files, so a remaining-17 row was
added. All rows remain blank; nothing is PASS.

Re-audit 2026-12-30: P01-P20 one-to-one with priority
checks 1-20, every P-row carries evidence type and
filename rule, phase-1 swap rows cover 22 test files
(5 named plus remaining-17), all rows blank. PASS
without an evidence filename downgrades to UNVERIFIED.

Re-audit 2026-12-30: P01-P20 one-to-one with priority
checks, orphan 0, evidence type and filename rule on
every P row, phase 1 swap rows 22 files (5 named plus
remaining 17), all rows blank, PASS without evidence
filename downgrades to UNVERIFIED.

Re-audit 2026-12-30: P01-P20 one-to-one, orphan 0, evidence type har row,
PASS without evidence filename = UNVERIFIED.
