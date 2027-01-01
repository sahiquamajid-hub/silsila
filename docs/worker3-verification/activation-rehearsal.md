# Activation sprint rehearsal — Worker 3 (walked against own files)

Rehearsal only: no AWS, no installs, no logins. Each first-hour step was
walked against the delivered tree; stalls found and fixes noted.
Basic/no-spend throughout.

## Step-by-step
1. **Pre-flight dry run** — `node verification/pre-activation-dry-run.mjs .`
   Ran clean. No stall.
2. **Unit + mock tests** — 15/15 pass locally (Node 24). No stall.
   Note: harness rewrites `.js`→`.ts` imports and stubs the SDK; the real
   scaffold's bundler handles `.js` specifiers. Stall risk if scaffold
   uses a resolver that does not — fix at integration: keep Vite default
   resolution, or strip extensions in one pass. UNVERIFIED until scaffold.
3. **AWS CLI + skill (Head environment)** — CLI missing here by design;
   Head installs latest v2, `aws agent-toolkit add-skill --skill-name
   aws-amplify`, restart agent. Stall risk: skill install needs the CLI
   first; sequence it before anything cloud. Proof: `aws --version`.
4. **Credentials/permissions** — Amplify permissions needed; route is
   Head's decision, no secrets through chat. Stall risk: permission
   errors mid-deploy. Fix: verify identity/permissions before first
   deploy, capture output (no secrets in screenshot).
5. **`amplify init` / backend add rewrites `amplify.jsonc`** — known stall:
   init regenerates the file and drops `spa_fallback` + auth settings.
   Fix already in README: re-apply both blocks after init, diff before
   deploy, dry-run script checks both are present.
6. **SDK dependency** — `@aws-amplifygen3/backend-client-js` import in
   `client.ts` is UNVERIFIED against the real package (name/exports from
   docs). Stall risk: package name or `createClient`/`rpc` shape differs.
   Fix: check installed package types first; adjust import in one place
   (`client.ts` only). Typecheck must pass before deploy.
7. **Env vars** — `VITE_AMPLIFY_URL` + `VITE_AMPLIFY_ANON_KEY` must be set
   in the Amplify environment before build; client throws loudly if
   missing (by design — a silent empty app would be worse). Stall risk:
   forgetting them fails the first preview. Fix: set env vars immediately
   after backend creation, before first frontend deploy. Proof: preview
   loads with no console env error.
8. **Migrations apply** — order enforced by timestamps; seed second.
   Stall risks: private-schema/security-definer behaviour, anon role
   name, `db lint` findings — all UNVERIFIED until real backend. Fix:
   preview environment first, never production first; capture lint +
   deploy output. If a migration fails halfway, do not edit it — new
   migration to fix.
9. **Example seed** — idempotent; verify route Saddar → Lyari → North
   Nazimabad and labelled example in UI. Proof: screenshot + second
   apply creates no duplicates.
10. **Access matrix** — needs preview URL + anon key env vars; exits
    clearly if unset (verified). Run against preview, capture all-pass.
    Stall risk: matrix creates real mehfils — preview only, then delete
    test data via creator tokens where the script holds them.
11. **Two-device chain** — create on phone A, add on phone B/network 2,
    complete, tihai, capsule. UNVERIFIED until activation + Bjli's ears.
12. **Billing guard** — confirm Basic, overage OFF, $0 alert before any
    production deploy. Stall risk: alert setup is console work for Head;
    schedule it in the first hour, not after launch.
13. **Rollback drill** — preview only, per rollback-drill-notes.md.
    Capture deployment IDs + timing.
14. **Basic 7-day pause** — backend pauses after 7 days inactive and a
    request does not wake it. Judge-day risk if idle before judging.
    Fix (free): scheduled activity/keep-warm check before judging window;
    confirm current behaviour in console. UNVERIFIED in practice.

## Verdict
No stall in the files themselves. The three real activation-day risks
are: (a) SDK import shape, (b) `amplify.jsonc` rewrite dropping our
blocks, (c) env vars set after first build. All three have one-place
fixes above and are caught by typecheck + dry run + preview-first order.
Everything cloud remains UNVERIFIED until activation.

## Sixth RPC (attach_elder) rehearsal note
Grant verification: exactly 6 anon execute grants. Matrix attach
cases must pass on preview; proof = matrix output + example screenshot
with elder metadata after attach. Live behaviour UNVERIFIED.
