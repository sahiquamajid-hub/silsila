# Silsila — Claims & Privacy Verification Matrix (Worker 4)

Status: DRAFT for Head (Pookie) review.
Rule (from Head): **a claim that cannot be verified does not go in the
article or README.** Every public claim below needs its evidence before
it is published anywhere — README, article, video description, or in-app
copy. Status today for every row: **NOT YET VERIFIED** (no build has
been tested by Worker 4). Corrected locked values checked
2026-12-30 (Head correction): elder voice 15s / 512 KB /
webm+mp4+ogg, playback factor 0.5 FINAL, name/area 1-40 chars.
No older values remain in this matrix. Update the Status column only with evidence
attached or linked, never from intention or design alone.

Status values: `NOT YET VERIFIED` / `VERIFIED (evidence link)` /
`FAILED (bug ID — claim must be removed or fixed)` / `DROPPED (claim
will not be made)`.

| # | Public claim (as it would appear) | How we verify it | Evidence comes from | Status |
|---|---|---|---|---|
| 1 | "Camera frames stay on your device" | Inspect network traffic during a full camera-mode session (browser devtools / proxy): no image/frame data in any request; inspect storage payload schema: no image fields; code review of the gesture pipeline by its owner | Gesture/camera worker's delivery + Worker 4 manual session recording (manual-qa C1–C2) with network log | NOT YET VERIFIED |
| 2 | "No exact location" — only a coarse area label (18 suggested chips + free-text label, 1-40 chars, no control/bidi chars) | Inspect stored layer payload: it may contain internal fields (id, chain reference, etc.), but must contain **no coordinates, address, or location field** beyond the typed `areaLabel`; nothing location-like is displayed; map is stylised with no exact pins (manual-qa F4). **Also check hosting/server log retention:** IPs may appear in logs, so the claim "no exact location stored or displayed" is verified only after log contents + retention period are known — otherwise the claim is overbroad and must be reworded | Backend/storage worker's schema + a real stored-layer dump (redacted) + Worker 4 payload check | NOT YET VERIFIED |
| 3 | "Links are unlisted" | Confirm no public listing/search/index page exposes chains; link ID is unguessable — verify its **entropy/length** (not sequential, enough random bits that enumeration is impractical); check **referrer leakage** (chain URL must not leak to third parties via Referer headers, analytics, or external assets); `robots`/meta handling checked if applicable but is **not evidence on its own**; guessing neighbouring IDs fails | Backend worker's delivery + Worker 4 manual checks (E6) | NOT YET VERIFIED |
| 4 | "No login needed to play" | Full flow on a fresh device/browser profile: open link → practise → record → share, with no account prompt anywhere (manual-qa A1, E1, F6) | Worker 4 manual QA pass | NOT YET VERIFIED |
| 5 | "Creator can delete their chain" | Manual-qa G1–G4: correct creator token deletes and link dies; wrong/no token cannot; non-creator cannot | Backend worker (token design) + Worker 4 manual QA | NOT YET VERIFIED |
| 6 | "Only the elder voice line is an audio recording" (other sounds are synthesised/triggered) | Inspect stored payload: no per-hit audio blobs; sounds generated via Web Audio at playback; elder upload enforces backend cap (row 16) | Audio worker's delivery + payload dump | NOT YET VERIFIED |
| 7 | "Sounds and art are original or openly licensed" | Every asset listed in CREDITS.md with source + licence; each licence actually permits this use; no asset in the build that is missing from CREDITS.md | Whoever adds each asset + Worker 4 cross-check of build assets vs CREDITS.md | NOT YET VERIFIED |
| 8 | "A non-musician can add a layer within 60 seconds" | Real tester sessions only: ≥8 non-musicians, completion time + unaided success as defined in tester-script-consent.md §4. Publish the claim only if the data supports it, and publish it **with** the data: median + range **and** how many of the non-musicians were within 60 s — never the best time alone. If most don't meet 60 s, the final claim wording is reworded or dropped to match the numbers | Tester sessions (only after user/Head say recruiting may start) | NOT YET VERIFIED |
| 9 | "Earlier layers are locked" | Try to edit/delete an earlier layer via UI and via direct API/storage write; both refused (test-plan L3) | Backend worker + Worker 4 tests once conventions arrive | NOT YET VERIFIED |
| 10 | "Same player can't add two layers in a row" | Manual-qa E3/E4. Publish only with its honest limit: best-effort by player name, not identity proof (test-plan L1). Wording must not overclaim | Worker 4 manual QA | NOT YET VERIFIED |
| 11 | "No realtime server, no paid AI service" | Architecture/billing check: services actually used are listed; running-cost figure in the article comes from the real bill | Head/backend worker's delivery + real cost figure | NOT YET VERIFIED |
| 12 | "Built with React, TypeScript, Vite, MediaPipe Hand Landmarker, Web Audio API, AWS Amplify" | Repo actually contains/uses each; Amplify usage described only as implemented, checked against current official Amplify docs | Repo scaffold delivery from Head | NOT YET VERIFIED |
| 13 | Competition claims (video under 3 min naming the competition, description starts `#AWSAmplifyCompetition`, article tag `#personal-expression`, public repo + README + OSI licence) | Checklist in article-video-outline.md, each box ticked against the actual published artefact, not the plan | Published video/article/repo links | NOT YET VERIFIED |
| 14 | Any tester quote, count, or chain story in article/video | Quote consent on file (§5 of tester script); counts from session records; story matches a real completed chain | Session records | NOT YET VERIFIED |
| 15 | "Your raw timing is kept" (quantize to half-matra, raw offset stored, playback at grid + 0.5×raw_offset, factor 0.5 FINAL) | Stored events show quantized `t_ms` + `raw_offset_ms` reconstructing raw hits (Q16, convention pending D23) AND scheduler S6 shows grid+0.5×offset on the real scheduler | Worker 2 contract + real scheduler run | NOT YET VERIFIED |

| 16 | Elder voice limits as stated anywhere (max 15 seconds, max 512 KB, audio/webm + audio/mp4 + audio/ogg only) | Boundary uploads on the real backend: at-limit accepted, over-duration/over-size/wrong-type rejected with a clear message; client and server caps match | Worker 3 backend contract + Worker 4 boundary run | NOT YET VERIFIED |
| 17 | Name/area limits as stated anywhere (1-40 chars, area chips + free-text label, no control/bidi chars, text-only display) | Boundary entries on the real build/backend: 40 accepted, 41 rejected, control/bidi rejected, HTML-like text displayed escaped never executed | Worker 3 validation contract + Worker 4 boundary run | NOT YET VERIFIED |

## Notes

- Verification is per-claim and per-build: if the implementation
  changes, the row goes back to NOT YET VERIFIED until re-checked.
- Privacy claims (rows 1, 2, 5, 6) also gate the consent wording: we
  only promise testers what this matrix has verified, or we say plainly
  that it is still being checked.
- If a row FAILS, Worker 4 files a bug to Head and the claim is removed
  from drafts the same day; it returns only after a fix is verified.

## Wording audit (Worker 4)

Every row was checked for three things: the exact claim as it
would appear, a concrete verification method, and where the claim
is forbidden before evidence exists.

- Exact claim: rows 1–17 each state the publishable wording (or the
  bounded form, e.g. row 10 best-effort by name, row 2 stored/
  displayed location, row 8 only with median/range/denominator).
  Locked values inside claims match: elder 15s/512KB/types (16),
  name/area 1–40 (17), playback grid + 0.5×offset (15).
- Verification method: each row names an observable check and its
  evidence source (network log, stored dump, boundary run, real
  sessions, real bill, published artefact). No row verifies by
  intention, design, or a local mock.
- Forbidden before evidence: every row is NOT YET VERIFIED, so
  none of these claims may appear as fact in the article, README,
  video description/voiceover, captions, consent wording, or
  in-app copy. Drafts may carry them only with a VERIFY tag tied
  to the row number; consent may promise only verified rows or
  must say plainly that checking is still in progress.
- A FAILED row removes the claim from drafts the same day; a
  changed implementation returns its row to NOT YET VERIFIED.

## Evidence progress (2026-12-30, Head-supplied; status unchanged)

- Row 16: validateElderInput evidence received (types after MIME normalise, size 1..512*1024, durationMs integer 1..15000, magic-byte check) and boundary tests written; BUG-001 (elderVoice 20s/5MB) still open. Status stays NOT YET VERIFIED until real run + BUG-001 fix.
- Row 17: validateText/normalizeName evidence received (code-point 1..40, control/bidi ranges, trim/collapse/lowercase) and validateLayerInput composition evidence (role + name + area + events AND); tests written. Client mirror only; server RPC authority BLOCKED (cloud). Status stays NOT YET VERIFIED until real run and server verification.
- Row 16 nuance (D27 evidence): elder durationMs is declared by the client; the server enforces the byte cap, and duration server-side is UNVERIFIED (stated in code). Any public elder-duration wording must not claim server enforcement until verified. Status stays NOT YET VERIFIED.

Article audit (2026-12-30): body 1,193 words before tagging,
9 VERIFY tags (rows 15, 16, 1, 2, 3, 4, 5, 11, 7), 15 non-VERIFY
placeholders. Three untagged claims found against NOT YET
VERIFIED rows and tagged: row 6 (only elder line is recorded
audio), row 10 (same player cannot add two layers in a row),
row 12 (stack/Amplify). Now 12 VERIFY tags. 60-second figure is
labelled a target with a results placeholder (row 8), not a
claim. No new claim or number added. All 17 rows remain
NOT YET VERIFIED.

Demo audit (2026-12-30): 9 shots, durations 12+16+20+20+14+22+
18+16+14 = 152s = 2:32 planned, inside 2:20-2:40 target, under
3:00 hard limit, UNVERIFIED until filmed/edited. Captions match
shot-for-shot. Family/elder opening 0:00-0:12 (inside first 20s).
Tihai climax 1:44-2:02. Competition name placeholder explicit in
script and captions. Untagged claims found and tagged: row 4
(no login, script + captions), row 9 (earlier layers locked,
script + captions). Row 15 already tagged/conditional. No
staged material presented as real. All rows NOT YET VERIFIED.

README/CREDITS audit (2026-12-30): README 12 VERIFY tags
(rows 1 and 16 twice; rows 1-7, 12, 15-17 covered), no untagged
matrix claim found. README placeholders 8: screenshot, live
link, example link, running cost, run commands, test command,
LICENSE note, competition name. No repo-link placeholder (the
README lives in the repo). MIT licence line present.
CREDITS: 1 VERIFY tag (row 7); asset rows 13 (sounds 7, art/map
5, other libraries 1) plus 5 named library rows and people
placeholder. 18 empty source/licence/notes cells made explicit
as unknown-yet placeholders; no source invented. MIT code
licence line added to CREDITS. All rows NOT YET VERIFIED.

Consent audit (2026-12-30): five separate consents (participation,
quote, elder voice, session recording/photo default no, parent)
present in tester script section 5 and one-page adult/parent
versions; quote/elder not offered for children. Child's own no
overrides parent yes in both. Link-forward warning present;
two gaps fixed: parent one-page now states unlisted is not
secret, script child section now states forward warning.
Camera-frames sentence gated on row 1 in both files, must not be
read as settled fact until verified. Placeholders: 3 distinct
decisions (retention period, who sees notes, withdrawal
contact), 9 occurrences (script 3, one-page 6). None filled.

## Counts (audit 2026-12-30)

17 rows, 0 verified, all 17 NOT YET VERIFIED until evidence.
Rows 16/17 carry evidence-progress notes (elder limits,
name/area limits); row 16 notes durationMs is
client-declared, server enforces the byte cap, duration
server-side UNVERIFIED. Each row: claim, evidence needed,
evidence type, where used with a VERIFY tag. VERIFY tags:
article 12, README 12, demo script 3.

## Evidence closure order (audit 2026-12-30)

17 rows, each unblocked by integration, cloud, device,
session or user evidence. VERIFY tags: article 12,
README 12, demo 3. Verified 0 until evidence arrives.
A memory summary is not evidence.

## Article re-audit (2026-12-30)

Body 1,208 words from the title, 12 VERIFY tags in the
body (rows 15, 6, 16, 1, 2, 3, 4, 5, 10, 12, 11, 7),
15 non-VERIFY placeholders, title locked, sixty seconds
stated as a target with results placeholder, no untagged
matrix claim found, no user words filled in.

Re-audit 2026-12-30: 17 rows, 0 verified, 17 NOT YET
VERIFIED. VERIFY tags article 12, README 12, demo 3.
Row 16: duration client-declared, server byte cap,
duration server-side UNVERIFIED. Memory summary is
not evidence.

Article re-audit 2026-12-30: body 1,208 words from
title, VERIFY tags 12 in body, 27 bracket placeholders
(12 VERIFY + 15 non-VERIFY), title locked, sixty-second
target wording only, untagged matrix claim 0, user
words not filled.

Re-audit 2026-12-30: 17 rows, 0 verified, 17 NOT YET
VERIFIED; VERIFY tags article 12, README 12, demo 3.

Article re-audit 2026-12-30: article body 1,208 words, 12 VERIFY
tags in body, 15 non-VERIFY placeholders, untagged matrix claim 0.

Re-audit 2026-12-30: rows 17, verified 0, NOT YET VERIFIED 17.
