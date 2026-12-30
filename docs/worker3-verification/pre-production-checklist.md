# Pre-production checklist — Silsila Worker 3

Plan only. Nothing here is done until evidence is captured. Production
deploy needs Bjli's explicit yes; only Head pushes/merges.

## Proof screenshots / evidence (from the first check)
- [ ] `aws --version` and `aws amplifygen3 help` showing `create`/`deploy`
- [ ] `aws agent-toolkit add-skill --skill-name aws-amplify` success + agent restart
- [ ] Credential check with account ID/ARN redacted
- [ ] Preview URL loading; app/environment details
- [ ] Public URL on a second device and a second network
      (phone/camera/ears UNVERIFIED until Bjli tests)
- [ ] Access matrix run (`verification/access-matrix.mjs`) all-pass output
      against preview, with a second user/device for join/add
- [ ] Create -> join -> add -> complete -> tihai/playback -> creator delete
- [ ] Billing alert set (below), pricing/cost view, rollback rehearsal (below)
- [ ] Secret scan clean; `.secrets/`, `amplify.local.json`, `.amplify/`
      confirmed uncommitted; no secrets in `amplify.jsonc`

## Placeholders
- [ ] Area allowlist + taali sound replaced everywhere and verified
      (see placeholder-checklist.md)

## Billing alert and cost
- [ ] Plan decision recorded: Basic $0/mo (overage off by default) vs
      Pro $20/mo. Checked 2026-12-30:
      https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html
- [ ] AWS Budgets cost budget created (e.g. $1/month, actual-spend alerts
      at 50% and 100% to Bjli's email):
      https://docs.aws.amazon.com/cost-management/latest/userguide/create-cost-budget.html
      Remember: an alert notifies, it does not cap spend. Connected
      resources (none in current design) and CloudWatch Logs bill separately.
- [ ] Alert email actually received/confirmed (screenshot)

## Basic 7-day pause decision (risk carried upward)
- [ ] Decide: accept that on Basic the backend pauses after 7 days inactive
      and a request does not wake it (`aws amplifygen3 backend resume`
      needed), or move to Pro. Consider judging/slow chain links.
- [ ] If accepting Basic: who notices a paused backend, who resumes it,
      and what does a visitor see meanwhile? Write it down.
- [ ] Rehearse resume on preview if possible; capture evidence.

## Rollback rehearsal
- [ ] Deploy a known-good preview, then a deliberately broken preview,
      then `aws amplifygen3 rollback` and confirm the URL serves the
      previous deployment with no rebuild:
      https://docs.aws.amazon.com/amplify/latest/userguide/instant-rollback.html
- [ ] Confirm the caveat in practice: rollback does NOT undo migrations.
      Every migration stays backward-compatible (expand first, contract in
      a later release); a bad migration is fixed by a new migration or a
      database restore, not by rollback.
- [ ] Note the last-50-deployments retention limit in the runbook.

## Limits and abuse settings
- [ ] Create circuit-breaker cap tuned (currently 200 creates/UTC hour in
      `create_mehfil`) against expected launch/judging traffic.
- [ ] Failed-delete cooling-off (5 failures / 15 min) accepted, knowing a
      link-holder can delay a legit delete by triggering it.
- [ ] Example mehfil seeded and labelled, with its ID recorded for the
      access matrix (`SILSILA_EXAMPLE_MEHFIL_ID`). Note: no RPC can set
      `is_example`; seeding needs Head via seed.sql / db query — see
      suspected-breakages.md.
- [ ] Elder caps confirmed: ≤512 KB, declared ≤15 s, types webm/mp4/ogg;
      true duration UNVERIFIED server-side.

## Final gates
- [ ] Access matrix green on preview after placeholders replaced
- [ ] Second-device + second-network check done, evidence kept
- [ ] Bjli's explicit yes for production deploy, recorded
- [ ] Head merges/pushes; no worker pushes or merges anything
