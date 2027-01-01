# Silsila — Test-Quality / Mutation Audit (Worker 4)

Method: each mutant was applied to a throwaway copy of the
reference double in a temp directory (never to the pack copy),
then the full 76-test suite was run. A mutant is "killed" when
at least one test fails. This audits the tests, not the product:
the real implementation remains UNVERIFIED, and no mutation claim
is made for pending rules (D23–D27, D29, D31, D33, D34).

## Locked rules: mutant → result (all killed)

| Locked rule | Mutant | Result |
|---|---|---|
| Playback factor 0.5 FINAL | factor = 0 (grid only) | killed, 2 tests fail (scheduler S6, property invariants) |
| Playback factor 0.5 FINAL | factor = 1 (full raw offset) | killed, 3 tests fail |
| Playback factor 0.5 FINAL | factor = −0.5 (sign flip) | killed, 2 tests fail |
| Elder max 512 KB | cap 512 KB + 1 byte | killed, 2 tests fail (negative-security, fuzz boundaries) |
| Elder max 15 s | cap 16 s | killed, 2 tests fail |
| Elder types webm/mp4/ogg only | audio/mpeg added | killed, 2 tests fail |
| Name/area max 40 | cap 41 (41-char name accepted) | killed, 3 tests fail |
| No control/bidi chars | bidi ranges removed from check | killed, 2 tests fail (negative-security, fuzz boundaries) |
| Taali sound exactly "taali" | sound changed to "Taali" | killed, 4 tests fail |
| Text-only display / escaping | ampersand escaping removed | killed, 2 tests fail |
| Tempo 90 BPM | 91 BPM | killed, 1 test fails |

11 mutants applied, 11 killed, 0 survived. No new test was
needed for these locked rules; the existing assertions already
pin the exact values (at-limit accept + just-over reject), which
is why off-by-one mutants cannot pass.

## What this does not prove

- Pending rules have no mutation claim: tie direction, t_ms
  convention, layer window, event cap/duplicates/order, tihai
  shape/origin, scheduler interface. Their tests label double
  behaviour only; a mutant there would test the double against
  itself.
- Mutants were applied to the double, so a killed mutant proves
  the test would catch that wrong value in any implementation
  exposing the same constants/functions. At integration the same
  audit should be re-run against the real modules once imports
  are swapped (integration checklist §1.5).
- Surviving-mutant risk remains for behaviour with no locked
  value yet (e.g. elder error shape, grapheme counting); those
  get boundary tests when contract evidence arrives.

## Re-audit at suite 156 (2026-12-30)

12 mutants applied one at a time to throwaway copies of the
reference double; full suite run each time. All 12 killed, none
survived, none left unapplied.

| Mutant | Result |
|---|---|
| elder duration 15s -> 16s | killed, 2 fail |
| elder bytes 512KB -> +1KB | killed, 3 fail |
| human factor 0.5 -> 0 | killed, 3 fail |
| human factor 0.5 -> 1 | killed, 4 fail |
| name cap 40 -> 41 code points | killed, 3 fail |
| MAX_EVENTS 64 -> 33 (BUG-004 audio value) | killed, 1 fail |
| closing-sam clamp 10666 -> 10667 | killed, 1 fail |
| tihai final tolerance 166.67 -> 200 | killed, 1 fail |
| pan bound 0.35 -> 0.5 | killed, 3 fail |
| khali velocity 0.55 -> 0.9 (not lightest) | killed, 2 fail |
| tempo 90 -> 91 BPM | killed, 5 fail |
| taali stored -> Taali capitalised | killed, 4 fail |

Weakest kills (1 fail each): MAX_EVENTS, closing-sam,
tihai tolerance — each rests on a single boundary test; noted,
not hidden. Re-audit on real modules at integration.

Weak kills strengthened (2026-12-30): one independent boundary
test added per rule — MAX_EVENTS constant 64 plus 34 events
accepted (events-validation, now 11); closing-sam raw hits at
10500 and LAYER_MS-1 store 10666 (d23-d26-evidence, now 12);
tihai final 180ms off sam outside tolerance both directions.
Suite now 159/159 baseline. Re-run: MAX_EVENTS 33 mutant
2 fail, closing-sam 10667 mutant 2 fail, tihai tolerance 200
mutant 2 fail. Each rule now rests on at least two tests.

## Re-audit at suite 159 (2026-12-30)

12 mutants, one at a time on throwaway double copies,
full 159-test suite each time. All 12 killed, 0 survived.

| Mutant | Fail count |
|---|---|
| elder duration 15s -> 16s | 3 |
| elder bytes 512KB -> 513KB | 3 |
| human factor 0.5 -> 0 | 3 |
| human factor 0.5 -> 1 | 4 |
| name cap 40 -> 41 | 6 |
| MAX_EVENTS 64 -> 33 | 2 |
| closing-sam clamp 10666 -> 10667 | 2 |
| tihai tolerance 166.67 -> 200 | 3 |
| pan bound 0.35 -> 0.5 | 3 |
| khali velocity 0.55 -> 0.9 | 2 |
| tempo 90 -> 91 BPM | 7 |
| taali stored -> Taali | 5 |

Weakest kills: 2 fails each (MAX_EVENTS, closing-sam,
khali). No 1-fail kill remains; none hidden. Counts are
higher than the suite-156 audit where both enforcement
surfaces in the double were mutated together and the
suite has grown. Re-audit on real modules at integration;
this audits tests against the double, not the product.
