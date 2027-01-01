# Silsila — Submission-Day Checklist (Worker 4)

Status: checklist for Head (Pookie). Nothing here is verified yet.
Every item needs its named evidence on the day; a tick without
evidence does not count. Placeholder IDs refer to
`placeholder-tracker.md`; claim rows refer to
`claims-privacy-verification-matrix.md`.

## 0. First: verify competition facts from the official page

- [ ] Open the official competition page and re-check, on the day:
      exact competition name wording (placeholder V-2), category name
      and tag, video length limit, description hashtag rule, article
      requirements (word count, running cost, tag), repo/licence
      requirements, deadline and timezone.
- [ ] Record: page URL, date/time checked, screenshot. If anything
      differs from our drafts, drafts change to match the page —
      never the other way round. Worker 4 does not finalise wording
      from memory.

## 1. Demo video

| Item | Evidence needed | Linked placeholder/claim |
|---|---|---|
| Public video, under 3:00 (target 2:20–2:40) | Published URL + actual runtime from the platform | V-8 |
| Video names the competition | Timestamp in video where the exact official name is spoken/shown | V-2 |
| Description starts with `#AWSAmplifyCompetition` | Screenshot of description first line | — |
| Captions on, bols/sam/khali labelled in words | Caption file/track visible on published video | demo-video-captions.md |
| Everyone shown/heard consented | Consent flags on file per person (participate/quote/voice/recording) | V-3, V-4, V-5 |
| No unverified claim spoken/shown (60s result, camera, raw timing) | Script checked against claims matrix rows 1, 8, 15 | V-6, A-V1, A-V2 |
| Live link + repo link in description/end card work | Click-through from published description | V-7, A-14, A-15 |

## 2. Builder Center article

| Item | Evidence needed | Linked placeholder/claim |
|---|---|---|
| 500+ words (draft body 1,193 words at audit, placeholders open) | Final word count after placeholders fill | — |
| Category tag `#personal-expression` present | Screenshot of published article tags | — |
| Running cost stated with period | Figure traced to real bill (not estimate) | A-5 |
| Lessons in user's own words | User-supplied text on file | A-11, A-12, A-13 |
| Numbers/quotes/times are real | Session data sheet rows + quote consents | A-3, A-7, A-8, A-9 |
| Every VERIFY tag resolved | Claims matrix rows 1, 2, 3, 4, 5, 7, 11, 15 VERIFIED with evidence, or claim cut | A-V1..A-V8 |
| Links work (live, repo, video) | Click-through from published article | A-14, A-15, A-16 |
| No placeholder brackets remain | Full-text search for `[` in final article = 0 hits (except legitimate code) | All A-* |

## 3. Public repo, README, licence, CREDITS

| Item | Evidence needed | Linked placeholder/claim |
|---|---|---|
| Repo is public and is the silsila repo only | Repo URL, visibility screenshot | A-15 |
| README complete, no placeholders/VERIFY tags | README finalization checklist signed off | R-1..R-5 |
| OSI-approved licence file present | `LICENSE` in repo root is the MIT text (Head decision; Head adds the file) | A-6, R-5 |
| CREDITS lists every shipped asset + licence | Build asset list cross-checked against CREDITS rows, incl. MediaPipe model file and map data | C-1, A-V7 |
| No secrets/keys/tokens in repo or history | Secret scan result recorded | — |
| Tests present and green against real code | `npx vitest run tests/` output attached; reference double deleted per integration checklist | — |
| Run instructions in README actually work | Fresh-clone run by someone other than the author, notes recorded | R-3 |

## 4. Live link

| Item | Evidence needed | Linked placeholder/claim |
|---|---|---|
| Live URL loads, example mehfil labelled | Screenshot + manual QA A1/A2 evidence | R-1 |
| Full chain completable end to end | Manual QA pass record (sections A–H), cloud rows not BLOCKED | Claims rows 4, 5 |
| Creator delete works; deleted link dies | Manual QA G1–G4 evidence | A-V6 |
| No login needed to play | Fresh-device check, manual E1 | A-V5 |

## 5. Final sweep before pressing submit

- [ ] Placeholder tracker: every row filled with date + evidence, or
      its sentence/shot cut. No open row ships.
- [ ] Claims matrix: every published claim VERIFIED; every FAILED
      claim removed from article/README/video description.
- [ ] Consent file complete for every named/quoted/shown person.
- [ ] User (via Head) has seen the final video, article, and repo.
- [ ] Submission confirmation saved (screenshot/receipt + timestamp).

## Audit (Worker 4)

- Section 0 first: exact competition name, category/tag, video
  limit, hashtag rule, article requirements, repo/licence rules all
  re-verified from the official page on the day — never from memory.
- Video: published URL + actual runtime, competition named at a
  timestamp, captions on, live/repo links click-tested.
- Article: word count, category tag, every VERIFY tag resolved to
  a VERIFIED claims row or the claim cut, no placeholder brackets.
- Repo: public, README complete, MIT LICENSE in root (Head adds),
  CREDITS cross-checked against shipped assets incl. MediaPipe
  model and map data, secret scan recorded.
- Live link: loads, example labelled, full chain end to end with
  cloud rows not BLOCKED, delete works, no login on fresh device.
- Final sweep: no open placeholder row ships, FAILED claims removed
  everywhere, consent file complete, user has seen final artefacts,
  submission confirmation saved.

## State counts (audit 2026-12-30)

7 submission items: video under 3 minutes, description starts
#AWSAmplifyCompetition, article 500+ words with actual cost and
period, category tag #personal-expression, public repo README,
MIT LICENSE, CREDITS for every asset.
- Ready as decided/drafted: 3 (article body 1,208 words,
  #personal-expression, MIT decision).
- Blocked on placeholder: 2 (actual cost/period in article,
  CREDITS asset sources).
- Blocked on evidence: 2 (filmed video, public repo README
  with live link and LICENSE file in repo root).
Exact competition name stays placeholder until verified from
the official page. 36 placeholders open pack-wide; claims
17 NOT YET VERIFIED. Nothing here is submission proof yet.

## Final-week order (audit 2026-12-30)

Proof 5 steps, article 1,208 words with 12 VERIFY tags,
demo 2:32 with 3 VERIFY tags, README 8 placeholders,
MIT LICENSE, CREDITS 13 unknown rows. Every item closes
only with evidence; staged is never presented as real.

Re-audit 2026-12-30: 7 submission items, ready/decided 3,
placeholder-blocked 2, evidence-blocked 2. Placeholders open
pack-wide 36, claims NOT YET VERIFIED 17 of 17.

Re-audit 2026-12-30: 7 submission items, ready/decided
3, placeholder-blocked 2, evidence-blocked 2,
placeholders open 36, claims NOT YET VERIFIED 17/17.

Re-audit 2026-12-30: items 7, ready/decided 3, placeholder-blocked 2,
evidence-blocked 2, placeholders open 36, claims NOT YET VERIFIED 17/17.
