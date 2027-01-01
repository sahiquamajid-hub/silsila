# Silsila — Error / Empty-State Review Checklist (Worker 4)

Status: checklist for Head (Pookie). Every state: what the user
sees, what action they get, and evidence their data is not lost.
All wording Urdu/Roman at decision points (wording checklist);
final wording Head's. Nothing run against the real app yet — rows
UNVERIFIED until executed with evidence. Universal rules for every
state below:

- Plain language, what happened + what to do next; no raw
  technical text, no blame, no dead end.
- The user's work (take, layer, name/area typed) survives the
  error wherever physically possible; if it cannot, the app says
  so before, not after, the loss.
- Retry is a real retry of the same work, never "start over"
  disguised, and never creates duplicates.
- State is visible without sound and without colour alone
  (accessibility checklist).

## States

### Offline (landing / chain open / mid-save)
- Sees: honest offline message; already-loaded chain/example
  still playable if loaded; save clearly not completed.
- Action: retry when back online; **Head decision: if the app has loaded, offline practice/record
  runs locally; saving needs a connection and that is stated
  clearly in advance.**
- Data evidence: go offline mid-save, reconnect, retry — exactly
  one layer results, recording intact, no duplicate chain.
  Fail: silent failure, spinner forever, duplicate on retry.

### Save failed (server/network error, not offline)
- Sees: save did not happen, take is still here, why in plain
  words if known.
- Action: retry save; copy link only after real success.
- Data evidence: forced failure (throttled/killed request on own
  test chain), then success — one layer, events unchanged vs
  fixture. Fail: success message without saved layer, or lost take.

### Camera denied / revoked / unavailable
- Sees: Tap mode offered as equal path, no apology/blame wording;
  how to re-enable camera if they want it.
- Action: continue in Tap without restarting flow or losing
  progress; switch back if permission granted later.
- Data evidence: deny at prompt, revoke mid-session, no-camera
  device — loop completes in Tap each time. Fail: dead end,
  restart required, Tap missing features.

### Elder audio missing / fails to load
- Sees: chain plays cleanly without the line; if a line was
  expected, a quiet note, never a broken player or substitute
  voice. Missing-by-design (no elder line) is not an error state
  at all and shows no warning.
- Action: listen to chain; creator may add line later only if
  design allows (verify as built).
- Data evidence: synthetic no-elder chain + elder-ref chain with
  blocked audio request. Fail: crash, hanging load, fake/synthetic
  voice, or error scolding for a chain that never had a line.

### Broken / unknown / deleted link
- Sees: uniform kind not-found (Urdu/Roman), no confirmation the
  chain existed, path to start own chain / hear example.
- Action: start own chain; retry if it was a copy mistake.
- Data evidence: truncated, mistyped, deleted, never-existed IDs
  give indistinguishable responses; no participant data anywhere.
  Fail: distinguishable errors or leaked names/areas.

### Concurrent add (role taken)
- Sees: "chain updated / role already taken" in kind wording,
  who completed it if chain normally shows names, invitation to
  listen to the completed chain.
- Action: listen; start own chain. **Head decision: their unsaved take stays playable in this
  session; discard happens only by the user's explicit action,
  never silently.**
- Data evidence: two-device simultaneous save; first layer
  intact, second not overwriting, no duplicate role.
  Fail: silent overwrite, cryptic error, lost take without notice.

### Same-player block
- Sees: kind explanation that the same name cannot add two layers
  in a row, and that a different person on this phone can add
  with their own name (Head decision).
- Action: change name if genuinely a different person; listen;
  share link onward.
- Data evidence: same normalized name (spacing/case variants)
  blocked; different name same device succeeds.
  Fail: accusatory wording, device-based block, or bypass by
  spacing/case.

### Empty layer
- Sees: "play something first" guidance, coach cue back to
  practice; not framed as an error/failure.
- Action: record again immediately; discard take deliberately.
- Data evidence: save/share with zero events blocked (Head
  decision), then one-hit layer saves normally.
  Fail: empty layer saved/shared, or user trapped.

### Empty states that are not errors
- [ ] First visit: labelled example mehfil, not an empty screen.
- [ ] Chain with one layer: missing roles shown as invitation,
      not incompleteness warning.
- [ ] No elder line: normal, no warning (above).
- [ ] Capsule before completion: shows progress honestly, never
      implies a finished mehfil.
Evidence: screenshots each. Fail: blank areas, spinner-as-empty,
or example presented as real.

## Reporting

Each state PASS/FAIL with recording/screenshot in evidence log;
any data-loss fail is a blocker to Head immediately. Wording
screenshots reviewed against Urdu/Roman checklist in the same run.

## Error-code mapping (audit 2026-12-30)

9 states above. Seven SilsilaErrorCodes, user view for each:
plain language, no blame, no dead end, work preserved.

| Code | User sees | Next action |
|---|---|---|
| VALIDATION | Which field needs fixing, in plain words | Fix and retry, take intact |
| NOT_FOUND | Kind not-found; unknown and deleted links identical | Start own chain or hear example |
| LAYER_TAKEN | Chain updated, role already taken | Listen; unsaved take playable, discard only by user action |
| VERSION_CONFLICT | Chain changed since opening | Reload chain, take preserved |
| SAME_PLAYER | Same name cannot add two layers in a row | Send link to the next person |
| TRY_LATER | Thodi der baad dobara try karein | Retry same work, no duplicates |
| NETWORK | Connection ruk gaya, layer mehfooz hai | Retry when back online |

Counts: 9 states, 7 code-mapped, 2 non-code states (camera
denied, empty layer/empty states). All 9 need build checks;
server-code states (NOT_FOUND, LAYER_TAKEN, VERSION_CONFLICT,
TRY_LATER) also need cloud. None run yet.

Re-audit 2026-12-30: 9 states, 7 mapped to
SilsilaErrorCodes, 2 non-code states, all 9 build-check
pending, 4 server-code also cloud. Every state next action,
dead end 0, work preserved, none run.

Re-audit 2026-12-30: 9 states, 7 coded, 2 non-code,
all 9 build-check pending, server-code 4 also cloud,
dead end 0, none run.

Re-audit 2026-12-30: states 9 (coded 7, non-code 2), dead end 0,
build-check pending 9, cloud also 4.
