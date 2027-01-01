# Silsila — Adversarial Judge Review (Worker 4)

Status: honest internal review for Head (Pookie), written as a
skeptical hackathon judge would read it, not to please anyone.
Scores are judgement, not measurement. Everything product-side is
still UNVERIFIED: no build, no real chain, no tester data yet.
Context: 6,000+ participants; most entries will have a working demo.
That is the bar.

## Scores (out of 10, today, on evidence available)

| Criterion | Score | Why |
|---|---|---|
| Originality | 7 | Chain-mehfil across mohallas, keherwa grid, tihai finale, elder voice line — this is not a generic AI wrapper. Docked because "async music chain" alone is not new; the Karachi/keherwa/elder specificity is what carries it, and that specificity is not yet proven on screen. |
| Craft | 4 | Docs and test design are strong; the product does not exist yet in any verifiable form. A judge scores what runs. Hand-tracking reliability, audio feel, and the 60-second coach are all unproven. |
| Usefulness | 6 | Real human use case (families apart making something together), no-login link is the right friction level. Docked because usefulness depends entirely on non-musicians succeeding unaided — currently a target, not a result. |
| Storytelling | 7 | "One mohalla starts the taal. The city answers." is a real line. Elder line + intergenerational chain is the emotional core. Docked because the story is still told in placeholders; no real family has been heard yet. |

## The biggest fatal flaw

**Proof gap.** Today Silsila is an excellent plan with zero public
evidence: no live link a judge can tap, no completed real chain, no
non-musician finishing unaided, no elder's voice. In a field of
6,000+, a judge will spend under a minute deciding. If that minute
shows a feature list, a map animation, and claims, we are filed as
"nice concept" and forgotten. If it shows a real grandmother's voice
line answered by her family in another mohalla, landing a tihai
together, we are remembered. Everything else is secondary to closing
that gap: one real chain, filmed honestly, beats every doc we have.

Secondary flaws, in order:
1. **Hand tracking risk.** If gestures misfire for ordinary hands in
   ordinary light, the magic dies in the first ten seconds. Tap mode
   must be a first-class path, not a consolation prize.
2. **The 60-second claim.** Currently a target. Publishing it as a
   result before sessions would be exactly the kind of inflation
   judges punish. Honest numbers only, even if the number is 90.
3. **Map as gimmick.** Route playback is charming only if the chain
   before it was real. Led with the map, it reads as decoration.
4. **Scope creep temptation.** Extra instruments, accounts, feeds —
   any of these dilutes the one idea. The three-role limit is a
   strength; defend it.

## To stand out among 6,000+: cut / choose

Cut:
- Feature-list opening in video and article. Nobody remembers a list.
- Buzzword soup ("AI-powered", "seamless", "revolutionary"). Specific
  Karachi nouns instead: mohalla, dholki, Nazimabad, Lyari, sam, khali.
- Tech-stack bragging beyond one honest paragraph. Judges have seen
  every stack; they have not heard this elder.
- Any number we cannot trace to a session sheet or a bill.

Choose:
- **Open on family/elder chain** (Head decision): a voice, a place, a
  reply from another place — in the first 20 seconds.
- **One complete real chain** as the spine of video and article;
  everything else is supporting evidence.
- **Honest numbers with denominators**: "8 of 11 non-musicians
  finished unaided; median 74 seconds" (shape only — real values
  from sessions) beats "fast and easy" every time.
- **The tihai landing** as the climax shot: ninth hit on sam, family
  reaction if consented. That is the moment no other entry has.
- **MIT licence, public repo, CREDITS complete** (Head decision: MIT):
  boring in the best way; removes every friction for a judge to verify.

## What would change these scores

- Live link + one real intergenerational chain: craft 4 → 7,
  storytelling 7 → 9.
- Tester data showing non-musicians finishing unaided (even slower
  than 60s, reported honestly): usefulness 6 → 8.
- Gesture reliability proven on a mid-range phone in room light,
  or tap mode shown as equally joyful: removes flaw #1.
- Nothing in docs alone moves any score further. The next point is
  earned on a phone, in a home, with a real family.

## Latest-state audit (Worker 4)

Scores unchanged: Originality 7, Craft 4, Usefulness 6,
Storytelling 7. Evidence since the first review is all on the
preparation side: 76 automated tests against a reference double,
fuzz/property/mutation/determinism audits, locked values corrected
(elder 15s/512KB, factor 0.5, name/area 1-40), claims matrix at 17
rows all NOT YET VERIFIED, article/demo/README/consent audited.
None of that is judge-visible product evidence, so no score moves.
Craft stays 4 until a live link runs; usefulness stays 6 until
non-musicians finish unaided in real sessions; storytelling stays
7 until a real elder/family chain is heard.

Fatal flaw unchanged: the proof gap. Cut/choose list unchanged and
still binding: cut feature-list openings, buzzwords, stack bragging,
untraceable numbers; choose family/elder opening, one complete real
chain as spine, honest numbers with denominators, tihai landing as
climax, MIT/public repo/complete CREDITS.

Latest blockers: Worker 2/3 contract evidence (D23-D27/D29/D31/
D33/D34), integration module paths, first build, AWS activation,
recruiting decision through Head, consent placeholders. The next
score point is still earned on a phone, not in docs.

## Top-5 risks (audit 2026-12-30)

Scores unchanged 7/4/6/7; no evidence has changed.
Proof gap: evidence 0 of 5, fallback cut claims.
Hand-tracking: device evidence 0, fallback Tap equal.
60-second claim: session evidence 0, fallback target
wording only. Map gimmick: judge-visible evidence 0,
fallback route playback tied to real chain. Scope creep:
decided 10 partial 2, fallback three roles only.
