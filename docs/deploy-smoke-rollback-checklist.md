# Silsila — Deploy Smoke + Rollback Checklist (Worker 4)

Status: checklist for Head (Pookie). Run after **every** deploy,
before announcing anything. Cloud steps are BLOCKED (cloud) until
AWS activation and a deployed build exist; a local build passing
these rows is not deploy evidence. Only Head pushes/deploys and
only Head decides rollback — Worker 4 runs checks and reports
evidence immediately. Synthetic chains only for smoke writes.

## Before deploy (record, 2 minutes)

- [ ] Build ID/commit being deployed and previous build ID noted.
- [ ] What changed, in one line, and which smoke rows it touches.
- [ ] Previous build kept deployable (rollback target identified
      before, not searched for during, an incident).
- [ ] Schema version of new build noted (integer schemaVersion,
      Head decision); any migration listed with its test evidence.

## Smoke checks (in this order; stop and report on blocker)

1. [ ] **Landing** loads fresh profile, idea clear, example
       labelled and playable, first sound reachable (Tap).
       Evidence: recording + load time. Fail: blank/broken landing.
2. [ ] **Old link** from previous build opens: complete synthetic
       chain plays all layers + tihai, capsule date only.
       Evidence: recording, both build IDs.
       Fail: old chain broken — BLOCKER, rollback candidate.
3. [ ] **Old incomplete link** opens, missing role addable.
       Evidence: screenshot. Fail: add blocked unexplained.
4. [ ] **New chain** created end-to-end (Tap): coach → record →
       review → name/area → save → share link + Head-decided
       share wording; copy link exact.
       Evidence: recording + copied text.
       Fail: save/share broken — BLOCKER.
5. [ ] **Add layer** from second device/profile via new link;
       earlier layer locked; same-name block intact.
       Evidence: recording. Fail: overwrite or block missing.
6. [ ] **Elder audio**: existing synthetic elder-ref chain plays
       voice in-flow with speaker label; new elder upload path
       accepts/rejects per D30 limits (15s, 512KB, webm/mp4/ogg).
       Evidence: recording. Fail: voice broken/exposed/substituted.
7. [ ] **Delete**: wrong token rejected, correct token deletes,
       link then uniform not-found, preview generic.
       Evidence: responses + screenshots.
       Fail: delete without token, or data remains reachable.
8. [ ] **Preview metadata** on new link: generic only, no names/
       areas/voice/time. Evidence: preview screenshot + meta list.
       Fail: leak — BLOCKER before any real sharing.
9. [ ] **Cost guardrails** still in place after deploy: alerts
       exist, usage dashboard sane, no new metered service
       appeared unlisted (cost design inventory).
       Evidence: console note. Fail: new spend path unexamined.
10. [ ] **Judge minute** spot-check if landing/first-run changed:
        first sound by 50s, loop described by 60s, unaided.
        Evidence: recording. Fail: regression vs pass bar.

## Rollback decision

Roll back (Head decides, Worker 4 recommends with evidence) when
any BLOCKER row fails: old links/chains broken, save/share/add
broken, delete/privacy leak, elder voice broken or exposed.
- Do not "fix forward" over broken old links while families hold
  them; restore first, diagnose second.
- Rollback itself is verified: previous build ID live, old link
  opens, new chains created on the bad build still open on the
  rolled-back build (tolerant reader / additive schema — Head
  decision makes this testable), delete still honoured.
- If rollback cannot restore (data migrated destructively),
  that is reported to Head immediately as an incident with exact
  scope: which chains, what data, what still works. No silent
  waiting, no optimistic wording to anyone.
- Non-blocker fails (cosmetic, single-browser quirk with Tap
  fallback intact) are filed as bugs; Head decides fix-forward
  vs rollback with evidence in hand.

## Evidence and reporting

One evidence-log run per deploy: build IDs, each smoke row
PASS/FAIL/BLOCKED (cloud), recordings/screenshots, rollback
decision and who made it. Report to Head immediately on blocker,
same day otherwise. A deploy with no smoke run recorded is an
unverified deploy, however green the build pipeline looked.

## Counts (audit 2026-12-30)

10 smoke checks in order: landing, old link, old incomplete
link, new chain, add from second device, elder audio, delete
token, preview metadata, cost guardrails, judge minute.
4 rollback triggers: old links broken, save/share/add broken,
delete/privacy leak, elder voice broken or exposed. Rollback
beats fix-forward on any trigger; Head decides.
All 10 smoke checks are BLOCKED (cloud) until activation and
a deployed build exist. Local passes are not deploy evidence.

## Cloud day-one order (audit 2026-12-30)

5 stages: deploy smoke 10, server-half 4, share-link
journey 5, privacy abuse 6, cost guardrails 5. 4 rollback
triggers: old links broken, save/share/add broken,
delete/privacy leak, elder voice broken or exposed.
Rollback beats fix-forward; Head decides. A local mock
pass is not cloud evidence.

Re-audit 2026-12-30: 10 smoke checks, 4 rollback
triggers, all 10 BLOCKED (cloud). Order covers landing,
old link, new chain, second-device add, elder audio,
delete token, preview metadata, cost guardrails, judge
minute spot-check. Local pass is not deploy evidence.

Re-audit 2026-12-30: 10 smoke checks, 4 rollback
triggers, BLOCKED (cloud) 10/10, run 0.

Re-audit 2026-12-30: smoke checks 10, rollback triggers 4,
BLOCKED (cloud) 10/10, run 0.
