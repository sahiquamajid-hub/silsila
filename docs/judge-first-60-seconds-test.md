# Silsila — Judge's First 60 Seconds Test (Worker 4)

Status: test design for Head (Pookie), tied to
`proof-gap-closing-plan.md`. A judge in a 6,000+ field gives the live
link under a minute. This test defines what that minute must contain,
what it must never contain, and the evidence each step needs.
**Not yet run** — no live link exists; every row is UNVERIFIED until
run on the deployed build, on a fresh phone, by someone who did not
build it.

## Setup (evidence for the whole test)

- Fresh device/browser profile, no prior visit, no login, ordinary
  network, sound on. Screen recording from before the tap.
- Timer starts when the judge taps the live link.
- Tester says nothing and helps with nothing. Hesitation is data.

## The minute, step by step

| Time | Judge must see/hear | Evidence |
|---|---|---|
| 0–5s | Page loads fast; one clear idea in specific nouns — mohalla, taal, chain — not a feature list. A way to hear a mehfil immediately | Recording with load time; screenshot of first screen |
| 5–15s | A real elder voice and/or a real chain playing; sam/khali labelled in words; example mehfil clearly labelled if that is what plays | Recording with sound; consent flags for voices heard |
| 15–30s | One obvious action: start your layer / answer the chain. Camera-or-Tap presented as a choice, Tap equally dignified | Screenshot of choice; no permission wall before value |
| 30–50s | Guided practice/coach: ghost hand or beat cues, first sound made by the judge themselves, theka underneath at 90 BPM | Recording; time of judge's first sound noted |
| 50–60s | Judge understands the loop without explanation: record → link → someone answers → tihai on sam. They can say it back in one sentence | Tester's note of judge's own one-sentence summary, verbatim |

Pass bar (**Head decision, final**): judge makes a first sound by 50s
and can describe the loop by 60s, unaided. Anything less is a
finding to fix, not a number to massage.

## What must NOT appear in the first minute

- Feature list, buzzword soup ("AI-powered", "seamless",
  "revolutionary"), or tech-stack bragging.
- Login wall, account prompt, or email capture before playing.
- Empty example: a labelled example that plays nothing, or an
  unlabelled example pretending to be a real chain.
- Staged footage/people presented as a real family chain.
- Camera permission demanded before the judge has heard anything,
  with no Tap alternative visible.
- Any number (60-second result, participant counts, cost) that
  session/bill records cannot trace.
- Exact location, or any private detail of real participants.
- A map animation as the opening hook — map is payoff, not opener.

Each "must not" is a fail row: screenshot/recording timestamp is the
evidence, filed as a bug to Head (test-plan §8 format).

## Link to the proof-gap plan

- Step 1 (live link) makes this test runnable at all.
- Step 2/3 (real chain + elder voice) supply the 5–15s content;
  without them, the honest version plays the labelled example and
  the test records that as a known weakness, not a pass.
- Step 4 (non-musician results) predicts the 30–50s step: if real
  non-musicians needed prompts, a judge will too.
- Re-run after every fix; keep recordings. A judge-minute that only
  passes once, on the builder's phone, has not passed.

## Counts (audit 2026-12-30)

Pass bar final: first sound by 50 seconds, loop described by
60 seconds, unaided. Example mehfil flow Saddar -> Lyari ->
taali -> tihai -> capsule (Head-reported integrated flow,
UNVERIFIED by Worker 4). Judge runs on fresh profile: 0 run
yet; protocol is ready, live link does not exist.

Re-audit 2026-12-30: pass bar first sound by 50 seconds,
loop described by 60 seconds, unaided. Fresh-profile judge
runs 0 run yet, no live link. Staged never written real.

Re-audit 2026-12-30: pass bar first sound by 50
seconds, loop described by 60 seconds, unaided.
Fresh-profile judge runs 0 run yet, protocol ready,
no live link.

Re-audit 2026-12-30: judge pass bar first sound by 50s and loop described
by 60s unaided, fresh-profile judge runs 0, proof steps 5 with evidence
0/5, staged never real, example mehfil not a real chain.
