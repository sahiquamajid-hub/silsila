# Silsila — README Finalization Checklist (Worker 4)

Status: checklist for Head (Pookie). README draft is
`docs/README-draft.md`; placeholders are tracked in
`placeholder-tracker.md` (R-1..R-5); claims in
`claims-privacy-verification-matrix.md`. Licence is not chosen here.

## Order placeholders fill in

Fill in this order, because later items depend on earlier ones:

1. **Repo facts (R-3)** — once the scaffold exists: real install/dev/
   build/test commands, copied from the repo, never invented.
   Verify by running them.
2. **Licence line (R-5)** — MIT (Head decision). README already says
   MIT; final check is that `LICENSE` (added by Head) lands in the
   repo root and matches the README line exactly.
3. **Credits link target** — after CREDITS.md is complete (C-1:
   every shipped asset row filled, incl. MediaPipe model file and
   map data/attribution) and the file exists at the linked path.
4. **Live + example links (R-1)** — after deployment; click both from
   the rendered README, not from a draft.
5. **Screenshot/GIF (R-2)** — from a real, consenting chain only;
   example-mehfil imagery must keep its example label visible.
6. **Running cost (R-4, optional in README)** — only if Head wants it
   here, and then the identical figure/period as the article (A-5),
   from the real bill. Otherwise delete the line entirely; a stale or
   estimated cost is worse than none.
7. **Competition line** — exact competition name verified from the
   official page on submission day (see submission-day checklist §0).

## When VERIFY tags come off

A `[VERIFY: row N]` tag is removed only when **all** of these hold:

- [ ] Claims matrix row N status is `VERIFIED (evidence link)`.
- [ ] The README sentence still matches the verified claim exactly —
      if verification narrowed the claim (e.g. log retention), the
      sentence is reworded first, then the tag comes off.
- [ ] The evidence is from the deployed build where the claim needs
      cloud (rows 1, 2, 3, 5); local-mock evidence never removes a tag.

Tag-by-tag:

| README claim | Tag | Removes when |
|---|---|---|
| No login, just a link | row 4 | Manual QA A1/E1 pass on live build |
| Camera frames stay on device | row 1 | Network inspection evidence filed |
| Raw timing kept | row 15 | Stored-event evidence + Head convention A1 decided |
| No exact location | row 2 | Payload + log-retention evidence filed |
| Unlisted links (+ forward caveat) | row 3 | ID entropy + referrer evidence filed |
| Creator can delete | row 5 | Manual QA G1–G4 pass on live build |
| Only elder line is recorded audio | row 6 | Payload evidence filed |
| Sounds/art original or openly licensed | row 7 | CREDITS complete + cross-checked |
| Stack / Amplify role | row 12 | Repo + deployed build match the sentence |

If a row FAILS verification, the sentence is cut or reworded the same
day — the tag never just comes off.

## Cross-check against the claims matrix before publishing

1. Print/list every factual claim sentence in the final README.
2. For each, find its claims-matrix row. A claim with no row gets a
   row added and verified, or the sentence is cut.
3. For each row marked VERIFIED, open the evidence link and confirm
   it proves the sentence as written (not a weaker/stronger version).
4. Search the README for `[` — zero placeholders remain; search for
   `VERIFY` — zero tags remain.
5. Check numbers: any count/time/cost in README matches article and
   session/bill records exactly.
6. Render check: links, image, headings, licence/CREDITS links work
   from the public repo page.
7. Head sign-off recorded (date + who checked) before the repo is
   announced anywhere.

## State counts (audit 2026-12-30)

3 checklist sections. Ready: 1, the MIT line (LICENSE
file added at integration). Placeholder-blocked: 8 README
placeholders, live link and cost only from real evidence.
Evidence-blocked: 12 README VERIFY tags, removed only when
their claims rows verify.

## Re-audit (2026-12-30)

README VERIFY tags 12 in body, placeholders 8, untagged
matrix claim 0, MIT line present with LICENSE pending at
integration. CREDITS asset rows 13 plus 5 named library
rows and people placeholder; 18 empty source/licence
cells are explicit unknown-yet placeholders; an asset
with an empty cell does not ship.

Re-audit 2026-12-30: 3 checklist sections, ready 1
(MIT line, LICENSE at integration), placeholder-blocked
8 README placeholders (live link/cost only from real
evidence), evidence-blocked 12 README VERIFY tags.
VERIFY tags removed only when claims verify.

Re-audit 2026-12-30: README VERIFY tags 12, placeholders
8, untagged claim 0. CREDITS asset rows 13, unknown
cells 18, MIT line present.

Re-audit 2026-12-30: 3 checklist sections, ready 1,
placeholder-blocked 8, evidence-blocked 12 VERIFY tags.

README/CREDITS re-audit 2026-12-30: README VERIFY 12, placeholders
8, untagged 0; CREDITS asset rows 13, unknown cells 18, MIT line.
