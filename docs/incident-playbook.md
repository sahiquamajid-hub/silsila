# Silsila — Incident Playbook (Worker 4)

Status: preparation only for Head (Pookie). **No incident has
happened; none is invented here.** Decisions are Head's (and the
user's where consent/cost is involved). Worker 4's job in an
incident: evidence, scope, and options ready within 30 minutes —
not unilateral action, not pushing, not messaging users/testers
unless Head explicitly instructs it for Silsila. First move in
every case: tell Head immediately with what is known, what is
unknown, and what is being checked; preserve evidence before
changing anything.

## Universal first 30 minutes

0–5 min: Confirm it is real (own synthetic chain + fresh profile,
second device). Record time, build ID, exact symptom, screenshot/
recording. Notify Head with known/unknown.
5–15 min: Scope: all links or some? new chains or old? one
browser/device or all? data exposed, data lost, or only display?
Check last deploy time/build against symptom start.
15–30 min: Options for Head with evidence: rollback (deploy
checklist), disable a feature/path, wording/banner, do nothing
and monitor — each with expected effect and risk. No option is
executed without Head's decision.

## 1. Live link broken

Check: landing vs chain link; old vs new links; in-app browser vs
full browser; preview vs open; last deploy correlation.
Contain options: rollback to previous build (preferred over
fix-forward when old links break); temporary honest banner only
if Head approves wording.
Tell user (via Head/user decision): what broke, whether chains/
voices are safe, what to do meanwhile — only verified facts, no
"back in X minutes" unless known.
Evidence: failing link (synthetic), recordings, build IDs,
scope table. Fail condition for playbook itself: guessing cause
before scope is known.

## 2. Elder audio exposed

Check: how exposed (public/listable URL, preview metadata,
referrer leak, guessable ID), which chains/voices, since when
(deploy correlation), whether access logs exist — do not download
or spread the audio further while checking; use own synthetic
upload to reproduce the path.
Contain options: close the exposure path first (Head executes/
authorises), rotate URLs/tokens if design allows, rollback if a
deploy caused it.
Tell user: this involves consent — Head/user decide disclosure
to affected elder/family, promptly and honestly: what was
exposed, to whom it could have been visible, what is now closed,
what cannot be undone (copies others may have saved). Worker 4
drafts facts; never minimises, never contacts the family
directly without explicit instruction.
Evidence: exposure path reproduction on synthetic upload,
timestamps, scope list kept private to Head/user.

## 3. Cost alert fires

Check: which meter, usage vs free-tier allowance (official
console), traffic source (judge window, forwarded link, abuse,
deploy loop, model downloads), whether spend is ongoing.
Contain options: rate/size caps, disable the spending path,
rollback a deploy that introduced it, Head/user decision on any
paid continuation — default is stop the spend, never silently
let it bill.
Tell user: amount/period/scope from console records only
(cost design provenance rules); forecast labelled as forecast.
Evidence: console screenshots/exports with dates, usage log,
traffic correlation. No cost number without source + period.

## 4. Chain data looks corrupt

Check: one chain or many; display-only or stored data; events
dump vs expected schemaVersion; elder file present; last deploy/
migration correlation. **Do not "repair" by editing data** and do
not open-and-save affected chains (migration on write could
cement corruption) until Head decides.
Contain options: rollback build, read-only posture if available,
restore from backup only under Head/user decision with known
backup policy (retention wording decision pending backend facts).
Tell user: which chains affected as far as known, what is safe,
what is not yet known; no recovery promise without evidence.
Evidence: payload dumps (synthetic reproduction), schema versions,
scope table, before/after any action.

## After any incident

- Timeline written while fresh: detection, scope, decision,
  action, verification (smoke checklist re-run), user wording sent.
- Regression row added so the same failure is caught by tests/
  smoke next time; claims matrix updated if any public claim was
  affected — a claim that failed in production is cut/reworded.
- Blameless, specific, honest numbers with denominators; the
  article may tell this story only from these records, in the
  user's own lessons/words.

## Counts and authority (audit 2026-12-30)

First 30 minutes for every incident: confirm it is real, scope
who and what is affected, prepare options. Decisions are
Head's. No incident is invented here; this is preparation only.
No direct contact with family or testers without Head's
instruction.

4 incident types: live link broken (old links), elder audio
exposed (privacy), cost alert fires (cost spike), chain data
corrupt (includes delete failure evidence). First steps each:
confirm on own synthetic chain, scope affected builds/links,
stop further sharing if privacy is involved, report to Head
with evidence and options, rollback recommendation where a
deploy trigger applies. Delete-fail and privacy-leak evidence
goes to Head immediately, same wording discipline as claims.

All 4 types are desk preparation only; none has occurred or
been rehearsed on a live system.

Re-audit 2026-12-30: 4 incident types, all 4 desk
preparation only, actual incidents 0, live rehearsals 0.
Decisions Head's, no incident invented, no direct
family/tester contact without Head instruction.

Re-audit 2026-12-30: 4 incident types, desk
preparation only 4/4, actual incidents 0, live
rehearsals 0.

Re-audit 2026-12-30: incident types 4, desk preparation 4/4,
actual incidents 0, live rehearsals 0.
