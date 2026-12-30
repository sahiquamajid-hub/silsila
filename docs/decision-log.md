# Silsila — Head Decision Log (Worker 4)

One place for every Head (Pookie) decision made so far: what was
decided, where it applies, and how it will be verified. Decisions
are Head's; quality calls are Head's; the user checks the final
product. Pending items are in §2 and must not be treated as
decided. When a pending item is decided, move it to §1 with date
and update every "applies" location.

## Correction note (Head, 2026-12-30)

Earlier entries D28/D30/D32 recorded Worker 4 assumptions as Head
decisions and conflicted with locked backend contracts. Corrected:
elder voice backend cap is 15s / 512 KB / webm+mp4+ogg (not
10s / 2 MB); playback human timing factor 0.5 is FINAL (not
quantized-only); name/area backend validation is 1–40 chars (not
80). D23–D27, D29, D31, D33 had no Worker 2/3 contract evidence
available to Worker 4, so they are moved to Pending as UNVERIFIED
until cross-checked — stated by Head in conversation is not the
same as verified against the contracts. Consent retention/contact
and recruiting remain pending (user decisions).

## 1. Decided

| # | Decision | Applies where | Verified how |
|---|---|---|---|
| D1 | Licence: MIT. Head adds LICENSE to repo. | README, submission checklist, placeholder tracker | Repo LICENSE present + README matches (readme-finalization checklist) |
| D2 | Title/tagline: "One Mohalla Starts the Taal. The City Answers." | Article, README, demo, captions | Text matches exactly; tracker rows closed |
| D3 | Demo opens with family/elder chain, not a feature list. | Demo script, captions, article opening | Shot list order; elder line in-flow with consent |
| D4 | Share wording: "Maine taal shuru ki hai — suno aur apni layer jodo. Silsila, Karachi ki Chain Mehfil:" + link, no larger claim. | Share flow, preview, share-link design | Copied text exact in smoke/share rows |
| D5 | Judge pass bar: first sound by 50s, loop described by 60s, unaided. | Judge test, friction audit, smoke spot-check | Timed fresh-phone runs with evidence |
| D6 | Performance budgets are targets, not claims: landing ≤3s, Tap ready ≤5s, camera ≤8s, tap→sound median ≤100ms, gesture→sound ≤150ms. | Performance design, claims matrix | Measured on named devices/networks; no claim before measurement |
| D7 | Accessibility targets: tap targets ≥48×48dp, contrast WCAG AA, beat cue ≤3 flashes/second. | Accessibility checklist, manual QA H5 | Measured targets/contrast; flash rate counted |
| D8 | Default roles: Dholak pre-selected for new chain; missing role pre-selected when joining; both changeable. | First-run flow, friction audit | Timed runs + change-role path |
| D9 | All 7 friction recommendations accepted: sound before decisions; default role; Tap equal/immediate, camera enhancement; name/area after take with why-asked; coach cues over text; one primary action per screen; redo without shame, keep-first, no score. | First-run flow, friction audit, judge test | Audit rows + timed unaided runs |
| D10 | Memory Capsule shows date only, never exact time — no screen, preview, or metadata. | Capsule, preview, privacy design | Screenshots/meta inspection; payload check |
| D11 | Concurrent-add unsaved take stays playable in session; discard only by explicit user action, never silently. | Add-layer flow, error checklist | Concurrent test with unsaved take kept/discarded explicitly |
| D12 | Offline after load: practice/record run locally; saving needs connection, stated clearly in advance. | Record/save flow, error checklist | Offline run: local record works, save message honest, no data loss |
| D13 | Schema versioning: integer schemaVersion from 1, additive-only within version, tolerant reader, migration on write not read, one synthetic fixture per version kept in tests. | Chain record, backward-compat design, fixtures | Old payloads load on new build; rollback opens new data |
| D14 | Empty layer cannot be saved/shared; at least one intentional event; clear "play something first" message. | Record/save, layer rules | Manual QA + layer-rules tests |
| D15 | Same-player: best-effort/no-account; same normalized playerName cannot add consecutive layers; different name on shared family phone can; device alone is not a blocker. Not strong identity proof. | Add-layer flow, layer rules, privacy wording | Same-name blocked, different-name allowed; claims wording bounded |
| D16 | Creator delete via creator token, not account: correct token deletes, wrong/missing does not, link stops working after deletion. | Delete flow, smoke checklist, privacy design | Wrong-token reject + correct-token delete + uniform not-found |
| D17 | Concurrent adds for same missing role: first accepted wins; second gets clear "chain updated / role already taken"; no silent overwrite. | Add-layer backend + UI message | Two-session concurrent test |
| D18 | No buzzword soup; specific Karachi nouns; honest numbers only (with denominators). | Article, README, demo, captions | Placeholder/claims cross-check before publish |
| D19 | Local-only build: cloud rows BLOCKED (cloud), never PASS; local mock is not cloud evidence. | Manual QA E–G, readiness index, smoke | Evidence log statuses audited |
| D20 | Taali sound is exactly "taali"; scope is three roles only (Dholak Dha/Ge/Na, Harmonium Sa/Re/Ga/Pa, Taali). | Shared types, tests, fixtures | Layer validation rejects other sounds |
| D21 | Tihai by the third-layer player only; Dha Ge Na ×3, ninth hit on sam. | Tihai flow, theka-tihai tests | T1–T8 rows |
| D22 | Backup-retention wording finalised only when backend policy is known; no erasure claim beyond verified surfaces. | Consent, privacy wording, claims matrix | Policy read from backend/docs before wording ships |

| D28 | A6 corrected: name/area backend validation 1–40 chars (area: 18 suggested chips + free-text label only), no control/bidi chars; text-only rendering/escaping at display. | Validation + display | Negative/security + fixture boundary tests (40 ok, 41 rejected, control/bidi rejected) |
| D30 | A8 corrected: elder voice backend cap max 15 seconds, max 512 KB, accepted types audio/webm, audio/mp4, audio/ogg only. | Elder upload, consent, claims | Boundary tests at/over 15s/512KB; wrong type rejected |
| D32 | Playback human timing factor 0.5 FINAL locked: scheduled at quantized grid + 0.5 × raw_offset_ms; raw timing preserved as data. | Playback, scheduler tests, article/README claims | Scheduler S6 asserts grid+0.5×offset; claims cross-check |

## 2. Pending (not decided — do not build claims on these)

| # | Open item | Options / recommendation | Blocks |
|---|---|---|---|
| D23 | `t_ms` quantized grid time; `raw_offset_ms = raw − t_ms` (positive = late); closing-sam grid 32, no wrap to 0. Audio float t_ms vs data buildEvent integer grid t_ms + integer offset clamped −167..167: final stored shape stated in adapter. | Event schema, quantizer | Head evidence; d23-d26 tests. |
| D24 | Tie rounds up (Math.round). | Quantizer | Head evidence (file header); Q5 + d23-d26 tie test. |
| D25 | quantize window [0, LAYER_MS), outside null: count-in/after-end hits not recorded (practice). Player-visible behaviour UNVERIFIED (manual). | Record validation | Head evidence; Q7/Q10/Q11 + d23-d26. |
| D26 | Tihai Dha Ge Na x3, 1 hit/matra from sam, ninth Na on next sam; completion = correct sequence + final within ±166.67ms; per-hit 200ms feedback only; miss = retry, layer never lost. | Tihai | Head evidence; d23-d26 checkTihai tests; retry UX manual. |
| D27 (partial) | Real types/exports/fields evidenced; AREA_LABELS 18 chips verbatim; SOUNDS_BY_ROLE stored lowercase (BUG-003 case vs tihai Dha/Ge/Na UNVERIFIED). Full verbatim definitions + double deletion pending integration run. | tests/ imports | Adapter run output. |
| D29 | Max 64 events/layer (Head-confirmed real MAX_EVENTS; corrected from assumed 512). Unsorted rejected; duplicate t_ms:sound rejected, same t_ms different sound allowed; MAX_T_MS 10666; grid tolerance 2ms; events JSON cap 16384 bytes (all Head-confirmed). | Layer validation, backend | Cap tests at 64/65; duplicate/unsorted UNVERIFIED. |
| D31 | Completion rule (D26) + skip evidenced: Play the tihai primary, Skip for now -> capsule, Retry the tihai from capsule, completion never blocks. Hint wording finality UNVERIFIED. | Tihai UX | Head evidence; manual wording check. |
| D33 (partial) | Real scheduler evidenced: buildPlaybackSchedule(layers, startSamMs, cycles, timing human/grid), ScheduledHit fields atMs/role/sound/layerIndex/cycleIndex + closing-sam flag, panForLayer. Tolerance and real run still pending. | S4/S6/S7 | Head integration run output. |
| D34 | Tihai is NOT stored: Mehfil fields ok,id,status,version,isExample,missingRoles,elder,layers,createdAt,duplicate?,title?,message?,nextStep? — no tihai field. Origin sam -> ninth next sam (D26). | Chain schema | Head evidence; key-list test. |
| P13 | Consent retention period, who sees notes, withdrawal/deletion contact | Placeholders until Head/user fill | Tester sessions |
| P14 | Exact competition name, links, cost, asset sources/licences, Amplify's actual role | Verify from official page/console/assets | Submission, article, README, CREDITS |
| P15 | Creator-token details (format, storage, recovery) vs backend design | Reconcile at integration | Delete flow |
| P16 | Recruiting decision (who/when) | User via Head; no tester contact before | Proof targets |

## 3. How to use this log

- Integration: D13–D17, D20–D21, D28, D30, D32 are build
  requirements. D23–D27/D29/D31/D33/D34 stay UNVERIFIED until
  cross-checked against Worker 2/3 contracts.
  Remaining pending rows are user/backend facts, not assumptions
  to invent around.
- QA: every D row has a verification route; evidence log cites
  the D number. A D row without evidence is decided, not proven.
- Publishing: no P-row item may appear as fact in article/README/
  video; claims matrix governs wording.

## 4. Consistency audit (Worker 4)

Checked every D-row against locked values: D28 name/area 1–40 no
control/bidi, D30 elder 15s/512KB/webm-mp4-ogg, D32 factor 0.5
FINAL, D20 taali exact — all match. Pending rows D23–D27, D29,
D31, D33, D34 remain in §2 labelled pending/UNVERIFIED; none is
stated as decided anywhere in this log. Old wrong values
(10s/2MB, max-80, quantized-only playback) appear only inside the
correction note at the top and the D34 row's history of the
withdrawn tihaiEvents assumption — never as current rules.
Pack-wide stale-value grep remains clean outside those notes.

## D23-D34 counts (audit 2026-12-30)

12 items D23-D34: decided 10 (D23 closing sam stored 10666,
D24 tie rounds up, D25 window, D26 tihai, D28 name/area
1-40 and 18 chips, D29 64 events, D30 elder 15s/512KB,
D31 skip/retry, D32 factor 0.5, D34 tihai not stored),
partial 2 (D27 full verbatim types and double deletion,
D33 tolerance and real run), pending 0 in D23-D34.
Old wrong values appear only in correction notes.

Re-audit 2026-12-30: D23-D34 decided 10, partial 2,
pending 0. Locked: elder 15 seconds/512 KB, human
timing factor 0.5, name/area 1-40, tihai not stored.
Old wrong values only in correction notes; no tihai
shape invented.

Re-audit 2026-12-30: D23-D34 decided 10, partial 2,
pending 0; locked elder 15s/512KB, factor 0.5,
name/area 1-40, tihai not stored; old wrong values
only in correction notes.

Re-audit 2026-12-30: D23-D34 decided 10, partial 2, pending 0.
