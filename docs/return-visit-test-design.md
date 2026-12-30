# Silsila — Return-Visit Test Design (Worker 4)

Status: design for Head (Pookie). First-run gets a judge; return
visits get a family. These cases verify the chain still means
something days/weeks later and nothing quietly rots. Cloud cases
BLOCKED (cloud) until deployed build; own synthetic chains only.
No account exists, so "returning" is always via link — test
exactly that, never assume remembered identity.

## 1. Reopening the Memory Capsule

- [ ] Completed chain link reopened (fresh profile, different
      device): capsule shows all three layers, names/areas as
      typed, date only (Head decision, never exact time), elder
      line in-flow with speaker label, route playback works.
      Evidence: recording + screenshot. Fail: missing layer/voice,
      exact time shown, playback broken, login asked.
- [ ] Capsule reopened muted / large text / Urdu names: meaning
      survives (accessibility + wording checklists).
      Evidence: screenshots. Fail: meaning audio/colour-only.
- [ ] Repeated reopen (soak 10×) identical state every time.
      Evidence: counts in evidence log. Fail: state drift.

## 2. Starting a second chain

- [ ] From a completed capsule and from landing, starting a new
      chain is one obvious action; new chain is independent —
      old chain unchanged, old link still works.
      Evidence: both links opened after. Fail: new chain
      overwrites/merges old, or start action hidden.
- [ ] Default role pre-selected Dholak for new chain, changeable
      (Head decision); joining via link pre-selects missing role,
      changeable.
      Evidence: screenshots both entries. Fail: blank forced
      choice, or default locked.
- [ ] Same person starting second chain is not blocked by
      same-player rule (rule is consecutive layers within a
      chain, not across chains — verify as designed).
      Evidence: recording. Fail: cross-chain block.
- [ ] Name/area re-entry: if remembered locally, wording says so
      and it is editable; if not remembered, no fake memory
      implied. Privacy: shared family phone must not silently
      attribute a layer to the previous person — name shown for
      confirmation before save.
      Evidence: second-chain recording on same device.
      Fail: silent attribution to previous name.

## 3. Old link, weeks later

- [ ] Link opened after long interval (simulate by aged synthetic
      chain where possible; real ageing recorded honestly if not
      yet possible — a fresh chain is not evidence for an old one):
      chain loads, incomplete chain still addable, completed
      chain still playable, elder voice still plays.
      Evidence: dated recordings. Fail: expiry not stated in
      wording, voice/storage link rotted, add blocked without
      explanation.
- [ ] App version changed since chain creation: old chain still
      opens/plays/adds after deploy update; if format migration
      exists, it is invisible or honestly messaged.
      Evidence: chain created on build A opened on build B,
      build IDs logged. Fail: old links break on deploy.
- [ ] Preview metadata still generic after weeks; no participant
      data appears in later unfurls.
      Evidence: fresh preview screenshot. Fail: leak appears.

## 4. Returning after delete

- [ ] Creator returns via link after deleting: uniform kind
      not-found, no confirmation chain existed, path to start
      new chain. Evidence: screenshot. Fail: data or existence
      revealed (privacy design §6).
- [ ] Family member returns after creator deleted: same uniform
      state; wording does not blame creator or reveal who deleted.
      Evidence: screenshot from second device. Fail: "deleted by
      X" or distinguishable error.
- [ ] Delete token reused after deletion: no resurrection, no
      error leak. Evidence: response log. Fail: chain returns.
- [ ] Starting a new chain after delete works normally; deleted
      chain's names/voice do not reappear anywhere (preview,
      capsule, suggestions).
      Evidence: new-chain recording. Fail: ghost data.

## 5. Returning mid-chain (incomplete, days later)

- [ ] Creator reopens own incomplete chain: sees who has added,
      which role missing, can reshare link (same link, share
      wording Head-decided), cannot add consecutive layer under
      same name.
      Evidence: recording. Fail: reshare creates new chain/link,
      or state misreported.
- [ ] Invited person opens link days later after role was taken
      meanwhile: kind "chain updated" state, can listen
      (error checklist). Evidence: recording. Fail: stale
      add-flow leading to silent overwrite.

## Reporting

Rows in evidence log with build IDs and dates; aged-link rows
stay UNVERIFIED until genuinely aged or honestly simulated and
labelled. Any old-link breakage after deploy is a blocker —
family links in WhatsApp threads are the product's memory.

## Identity and deletion rules (audit 2026-12-30)

Return is always by link. No remembered-identity assumption:
the app never guesses who is holding the phone. If a name is
remembered locally on a shared phone, it is disclosed on screen
and confirmed before save; a layer is never silently saved
under the previous person's name. Same normalized name cannot
add two layers in a row; a different name on the same phone
can. A deleted chain's names or elder voice never reappear in
preview, capsule, or suggestions.

Counts: 5 return scenarios, 16 checks. All 16 build-check
pending; cloud needed for 7 (old link weeks later, return
after delete, mid-chain return across devices). None run yet.

Re-audit 2026-12-30: 5 scenarios, 16 checks, all 16
build-check pending, 7 also cloud, run 0. Return always
by link, no remembered-identity assumption, shared-phone
name disclosed and confirmed before save.

Re-audit 2026-12-30: 5 scenarios, 16 checks, all 16
build-check pending, 7 also cloud, none run.

Re-audit 2026-12-30: scenarios 5, checks 16, build-check pending 16,
cloud also 7, run 0.
