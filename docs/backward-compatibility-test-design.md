# Silsila — Backward-Compatibility Test Design (Worker 4)

Status: design for Head (Pookie). Principle: a link in a family
WhatsApp thread must keep working across every deploy. Breaking an
old chain is a blocker, not a migration detail. Cases run against
synthetic chains created on build A and opened on build B; build
IDs recorded for every row. Cloud rows BLOCKED (cloud) until
deployed builds exist.

## 1. Old chain on new build

- [ ] Complete chain (3 layers + elder line) created on build A:
      on build B it opens, plays all layers + theka + tihai
      landing, route playback, capsule (date only), names/areas
      verbatim incl. Urdu script.
      Evidence: recordings on both builds, build IDs.
      Fail: any layer/voice missing, renamed, re-timed audibly.
- [ ] Incomplete chain from build A: on build B the missing role
      is still addable, earlier layers locked, same-player and
      concurrent rules still enforced, completion + tihai work.
      Evidence: cross-build add recording.
      Fail: add blocked, earlier layer editable/overwritten.
- [ ] Example mehfil from build A still labelled example on B,
      never promoted to real chain. Evidence: screenshot.
      Fail: label lost.
- [ ] Deleted chain stays deleted across deploy; delete token
      from build A still honoured on B (or honestly messaged if
      token scheme changed — Head decision, never silent).
      Evidence: before/after responses. Fail: resurrection.

## 2. Event schema changes

- [ ] Old events `{t_ms, role, sound, raw_offset_ms}` play
      identically after any schema addition: timing, sound,
      role unchanged; raw_offset preserved (not zeroed) even if
      playback uses grid + 0.5×raw_offset (factor 0.5 FINAL).
      Evidence: event dump before/after + playback recording.
      Fail: silent data loss or re-quantization drift.
- [ ] New optional fields: old layers without them load with
      sensible defaults; new layers with them still open on the
      previous build if rollback happens (forward-compat check).
      Evidence: cross-build open both directions.
      Fail: unknown field crashes old build.
- [ ] Renamed/retyped fields: only with migration that is tested
      on synthetic old payloads first; unmigratable payload shows
      kind message, never blank/crash, and original data is not
      destroyed by a failed open.
      Evidence: migration test output + payload diff.
      Fail: destructive migration or silent drop.
- [ ] Sound vocabulary: role sounds (Dha/Ge/Na, Sa/Re/Ga/Pa,
      exactly "taali") never renamed in stored data; display
      spelling changes do not rewrite stored events.
      Evidence: stored event dump across builds.
      Fail: stored sound strings change meaning.

## 3. Elder audio format

- [ ] Elder line recorded/uploaded on build A plays on build B
      (format/codec/container unchanged or transcoded losslessly
      enough that voice is recognisably same; consent context —
      speaker label/transcript — travels with it).
      Evidence: playback recordings both builds.
      Fail: unplayable, detached from label, or substituted.
- [ ] If accepted upload formats change (A8 decision), old files
      remain playable; new uploads follow new limits with kind
      rejection wording for oversize/wrong type.
      Evidence: old file playback + rejection screenshot.
      Fail: old voice orphaned by format change.
- [ ] Voice storage URL/access changes: old chain link still
      reaches the voice; voice does not become public/listable
      in the move (privacy design §5).
      Evidence: access tests own synthetic chain.
      Fail: broken or exposed voice.

## 4. Link format never breaks

- [ ] Link format (path/ID charset/length) frozen once real
      chains exist; any future format is additive — old links
      resolve forever via redirect/alias, tested with build-A
      links on every later build.
      Evidence: old-link open test in every regression run
      (add row to evidence log per deploy).
      Fail: any previously issued link 404s.
- [ ] Share text/preview changes do not alter link resolution;
      truncated/mistyped handling unchanged (uniform not-found).
      Evidence: share journey rows re-run.
      Fail: preview change breaks opening.
- [ ] Domain/host change (if ever): old host redirects chain
      links, tested before DNS switch; no chain data in redirect
      logs beyond necessity.
      Evidence: redirect test log. Fail: stranded links.

## 5. Schema versioning (accepted by Head)

Head decision: **explicit integer `schemaVersion` on the chain
record (starting at 1), additive-only changes within a version,
reader tolerant of unknown fields, migrations explicit, tested on
synthetic old payloads, and never destructive on open.**
Reasons:
- Without a version, every future change is guesswork about what
  old payloads mean; with one, compatibility rows above become
  mechanical tests instead of archaeology.
- Additive-only + tolerant reader makes rollback safe (old build
  opens new data) and keeps link format independent of schema.
- Integer, not semver: one app, one reader; semver ceremony buys
  nothing and invites version-string parsing bugs.
- Migration on write, not on read: opening an old chain must
  never mutate/destroy it; upgrade happens when a layer is added,
  with original events preserved verbatim.
- Fixtures: keep one synthetic payload per schema version in
  tests/fixtures forever; suite fails if any version stops
  loading. (One synthetic fixture per schema version is kept in tests.)

## Reporting

Cross-build rows in evidence log with both build IDs; a deploy
without the old-link/old-chain rows run is an incomplete
regression. Any breakage of previously issued links or chains is
a blocker to Head before further deploys.

## Stored-shape cases (audit 2026-12-30)

Schema version 1, additive-only changes within a version,
tolerant reader for unknown fields, migration on write not
read, never destructive on open, one synthetic payload per
schema version kept in tests forever. An old WhatsApp-thread
link breaking after a deploy is a blocker.

Stored shapes asserted: lowercase sounds, integer t_ms on the
half-matra grid, closing sam stored 10666, elder max 15s and
512KB (webm/mp4/ogg), name/area 1-40 characters.

Counts: 14 checks in 5 sections. Automated against the double:
stored-shape cases in events-validation, constants-evidence,
elder-validation, name-validation, d23-d26-evidence (double
only, product UNVERIFIED). Deploy/cloud-check pending: all 14
on a real deploy, old-link survival especially. Fixture
addition for schema payloads awaits the real schema.

Re-audit 2026-12-30: 5 sections, 14 checks, all 14
deploy/cloud-check pending. Stored shapes automated vs
double, product UNVERIFIED. Old WhatsApp-thread link
breaking after deploy is a blocker.

Re-audit 2026-12-30: 5 sections, 14 checks, all 14
deploy/cloud-check pending, old link breaking after
deploy is a blocker, product UNVERIFIED.

Re-audit 2026-12-30: sections 5, checks 14, deploy/cloud-check pending 14,
old-link breaking blocker, stored shapes automated vs double.
