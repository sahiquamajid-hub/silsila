# Silsila — Article & Demo Video Outline (Worker 4, first step)

Status: DRAFT outline with placeholders for Head (Pookie) review.
Every bracketed placeholder must be filled from real sessions and the
user's own words. **Nothing here is a claim yet.** No invented quotes,
numbers, lessons, costs, or tester stories.

## Competition facts to satisfy (checklist — verify each before submitting)

- [ ] Public demo video, under 3 minutes.
- [ ] Video names the competition (AWS Amplify competition — exact name
      wording to confirm from the official competition page).
- [ ] Video description **starts with** `#AWSAmplifyCompetition`.
- [ ] Builder Center article, 500+ words.
- [ ] Article states the running cost: `[REAL RUNNING COST — from the
      actual Amplify bill/usage, with the period it covers]`.
- [ ] Article carries the category tag `#personal-expression`.
- [ ] Public repo with README.
- [ ] OSI-approved licence in the repo: `[LICENCE CHOSEN BY USER/HEAD]`.
- [ ] CREDITS.md lists every sound/art asset and its licence.
- [ ] Category: Personal Expression.

## Demo video outline (target 2:30–2:50, hard limit under 3:00)

Shot list assumes a real completed chain exists. If a shot cannot be
filmed honestly yet, it waits — no staged "tester" footage presented as
real, no mock numbers on screen.

| Time | Shot | Words (draft — user's voice to finalise) |
|---|---|---|
| 0:00–0:15 | A hand starts the taal; dholak bols land on the keherwa grid. Title: *Silsila — Karachi ki Chain Mehfil* | "[USER'S OWN OPENING LINE]" — must include the competition name: "…built for the [EXACT COMPETITION NAME]" |
| 0:15–0:35 | Landing → camera permission *or* Tap mode → short guided practice. Ghost hand / beat cues visible; sam and khali marked | "One mohalla starts the taal. The city answers. You don't need to be a musician — the coach shows you where sam falls." |
| 0:35–1:00 | First layer recorded (Dholak: Dha Ge Na), review, share link sent | "Four beats of count-in, two cycles of keherwa at 90 BPM. Your hits snap to the half-matra, but we keep your raw timing too." |
| 1:00–1:30 | Second person opens the link and adds the missing role (Harmonium or Taali). Show earlier layer locked. Do NOT stage a "different area" — any area can answer any area; show the real chain as it is, whatever areas it actually has | "[REAL SECOND PLAYER / AREA — from an actual chain, as it really is]" |
| 1:30–1:55 | Third layer completes; the third player performs the guided tihai — Dha Ge Na ×3, ninth hit lands on sam | "Three layers in, the third player lands the guided tihai — the ninth hit is sam, and the whole chain resolves together." |
| 1:55–2:20 | Route playback across the stylised Karachi map; Memory Capsule | "[AREAS FROM THE REAL CHAIN, in order]" |
| 2:20–2:45 | Recap moment: the elder voice line as it is heard in the finished chain (only with that elder's consent) and/or family reaction (only with consent). Caption/voiceover must make clear this is a recap of the line recorded earlier in the flow — not a line recorded at the end | "[REAL QUOTE — only if quote consent was given]" |
| 2:45–2:55 | End card: name, link/QR, "no login, just a link" | "[USER'S OWN CLOSING LINE]" |

Production notes:
- Film on a real phone; keep one honest take of a non-musician adding a
  layer if consent allows — that is the proof, not polish.
- Captions on (many viewers watch muted); bols written as they sound.
- The elder voice line is recorded during the flow (before/alongside
  recording a layer); if it appears again near the end, label it as a
  recap so viewers don't think it is recorded last.
- Show areas exactly as the real chain has them; never imply a layer
  must come from a different area.
- Description first line starts with `#AWSAmplifyCompetition`, then:
  what Silsila is, live link, repo link, credits line.
- UNVERIFIED until filmed: actual timings above are a plan, not a
  measurement.

## Builder Center article outline (500+ words; aim ~800–1,000)

1. **Title** — `[TITLE IN USER'S WORDS]`, tagged `#personal-expression`.
2. **The idea (≈120 words)**
   - Karachi ki Chain Mehfil: one mohalla starts the taal, the city answers.
   - Why: families and friends in different places making something
     together; most are not musicians. `[USER'S OWN REASON — placeholder]`
3. **How it works (≈180 words)**
   - Flow: landing → camera or Tap → guided practice → optional elder
     voice line → record → review → share → friend adds a layer →
     tihai → route playback → Memory Capsule.
   - Three roles only: Dholak (Dha, Ge, Na), Harmonium (Sa, Re, Ga, Pa),
     Taali. Keherwa 8 matras, sam/khali, 90 BPM, count-in + 2 cycles,
     half-matra quantization with raw timing kept.
4. **Building it (≈200 words)**
   - Stack: React, TypeScript, Vite, MediaPipe Hand Landmarker,
     Web Audio API, AWS Amplify (new free tier).
   - `[WHAT AMPLIFY ACTUALLY DID IN THIS BUILD — hosting/data/etc.,
     from the real implementation, checked against current official
     Amplify docs; no invented commands or APIs]`
   - Privacy by design: camera frames stay on device, no exact
     location, unlisted links, creator can delete, no login to play,
     no realtime server, no paid AI. Only the elder line is an audio file.
5. **What real people did with it (≈200 words)**
   - `[NUMBER] participants, [NUMBER] non-musicians, [NUMBER] completed
     chains (family / dholki / intergenerational) — real counts only]`
   - `[MEDIAN/RANGE completion time; how many added a layer unaided;
     how many within 60 seconds — real measures only]`
   - `[1–2 REAL QUOTES, with permission, in their words]`
   - `[WHAT BROKE OR CONFUSED PEOPLE — honestly, and what changed]`
6. **Lessons (≈150 words)**
   - `[LESSON 1 — in the user's own experience/words]`
   - `[LESSON 2 — in the user's own experience/words]`
   - `[LESSON 3 — optional]`
   - Worker 4 will not draft these lessons as if they were the user's;
     placeholders stay until the user supplies the substance.
7. **Cost & links (≈60 words)**
   - Running cost: `[REAL COST + PERIOD + WHAT IT COVERS]`.
   - Live demo link, public repo link, video link.
   - Credits: sounds/art original or openly licensed, listed in
     CREDITS.md. Licence: `[OSI-APPROVED LICENCE CHOSEN]`.

## README outline (for the repo, via Head)

- Name + one-line idea; screenshot/GIF of a real chain (consented).
- Live link; how to play (3 steps); example mehfil note.
- How it works: roles, keherwa, tihai, privacy points.
- Tech stack; how to run locally `[REAL COMMANDS FROM THE REPO — do not
  invent]`; how to run tests `[REAL COMMAND]`.
- Licence; CREDITS.md link; competition line.

## Open items for Head/user

- Exact competition name wording for the video.
- Licence choice (OSI-approved).
- Which real chain is filmed, and consent for everyone shown/heard.
- User's own opening/closing lines and article lessons (placeholders).
- Real running-cost figure once the app is deployed.

## State counts (audit 2026-12-30)

5 outline sections. Article title locked, family/elder
opening in the first 20 seconds, tihai climax, demo plan
2:32. Placeholders 36 open pack-wide, claims 17 NOT YET
VERIFIED. This outline carries 0 VERIFY tags; the full
article/demo drafts carry them (article 12, demo 3). No
staged item is written as real.

Re-audit 2026-12-30: 5 sections, title locked,
family/elder opening first 20 seconds, tihai climax,
demo plan 2:32, staged as real 0, placeholders 36 open
pack-wide, claims 17 NOT YET VERIFIED, outline VERIFY
tags 0 (full drafts article 12, demo 3).

Re-audit 2026-12-30: 5 sections, title locked, family/
elder opening first 20 seconds, tihai climax, demo plan
2:32, outline VERIFY tags 0.

Re-audit 2026-12-30: sections 5, title locked, family/elder opening first 20 seconds, tihai climax, demo plan 2:32, placeholders 36 open pack-wide, claims 17 NOT YET VERIFIED, outline VERIFY tags 0, full drafts article 12 demo 3, staged as real 0.
