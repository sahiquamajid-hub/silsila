# Silsila — Pending Decisions: Exact Evidence Needed (Worker 4)

Status: for Head (Pookie) to bring Worker 2/3 contract evidence.
D23–D27, D29, D31, D33, D34 are pending/UNVERIFIED. No shape is
invented here: each row names the exact field, function, or
contract line that would settle it, what Worker 4 will do with it,
and what stays blocked until then. A screenshot of a type, a
copied contract line, or the file path + line in the repo all
count as evidence; a summary from memory does not.

## D23 (A1) — t_ms / raw_offset_ms convention

Evidence needed:
- Shared types v1 event type definition verbatim (field names,
  types, comments) for `t_ms` and `raw_offset_ms` or their real
  equivalents.
- Worker 2 quantizer/record contract line stating what is stored:
  quantized grid time vs raw time, and offset sign
  (raw − quantized or quantized − raw), with units and origin
  (cycle start? count-in start?).
- One worked example from the contract or a real stored payload
  (synthetic is fine): raw hit → stored event.
On receipt: quantizer/fixtures aligned; Q-rows re-run; D23 moves
to decided with the evidence cited. Until then: stored-event
assertions are UNVERIFIED.

## D24 (A2) — quarter-matra tie direction

Evidence needed:
- Worker 2 quantizer contract line or code line for tie-breaking
  at exactly quarter-matra (earlier vs later grid point), or a
  unit test in their suite showing the tie case input/output.
On receipt: Q5 aligned to the real rule. Until then: Q5 asserts
Worker 4's assumption only.

## D25 (A3) — count-in / at-or-after-end hits

Evidence needed:
- Worker 2 record contract: layer time window definition (count-in
  length, cycles, grid size — e.g. grid-32), and the rule for hits
  during count-in, at/after the end, and snapping past the end
  (reject / clamp / wrap), plus what the player sees.
- Backend (Worker 3) validation line if the server also enforces
  the window (accepted t_ms range).
On receipt: Q7/Q10/Q11 + fixtures aligned. Until then: window
assertions UNVERIFIED.

## D26 (A4) — tihai spacing / guided landing

Evidence needed:
- Worker 2 tihai contract: guided landing definition, spacing
  between the 9 hits (matras or grid steps), where hit 9 lands
  (grid-32 boundary sam — confirm grid numbering: 0–31 with sam at
  32, or 1-based), and what happens on a miss.
On receipt: theka-tihai T-rows aligned (currently parametric).
Until then: spacing assertions UNVERIFIED.

## D27 (A5) — real shared types replace test interface

Evidence needed:
- Shared types v1 file(s) verbatim, or repo paths + export names
  for: event, layer, chain, role/sound vocabulary, elder voice
  reference, creator token, delete response.
- Real module paths/exports for quantizer, score/theka, layer
  rules, validation, scheduler (for the INTEGRATION POINT swaps).
On receipt: import swap per integration checklist §1, one file at
a time, evidence per file. Until then: all tests run against the
reference double; product code UNVERIFIED.

## D29 (A7) — event cap, duplicates, sorted order

Evidence needed:
- Worker 3 backend validation contract lines: max events per
  layer (exact number), duplicate timestamps allowed or rejected,
  unsorted events rejected or reordered, and error shape/status
  for each rejection.
- Worker 2 client contract if the client enforces any of these
  before sending (same numbers or different?).
On receipt: negative-security/fixtures cap rows aligned to the
real numbers. Until then: 512/duplicates/unsorted UNVERIFIED.

## D31 (T6) — off-grid tihai behaviour

Evidence needed:
- Worker 2 tihai UX contract: off-grid/missed landing behaviour
  (accept quantized / retry / skip / guided auto-land), how many
  retries, whether completion can be blocked, and the exact
  player-facing wording or screen states.
On receipt: manual tihai rows + user-final-check wording aligned.
Until then: T6 behaviour UNVERIFIED; no hard-gate claim either way.

## D33 — scheduler interface

Evidence needed:
- Worker 2 audio/scheduler contract: how playback is started
  (origin time), whether a clock can be injected, and how
  scheduled hits can be observed (log/callback/sink) — function
  signatures verbatim.
- Confirmation of the scheduled-time tolerance the implementation
  can promise (Worker 4 proposed ±1 ms in the design doc).
On receipt: scheduler.test.ts import/adapter swapped to the real
API; S4/S6/S7 assertions kept. Until then: scheduler tests run
against an assumed interface on the reference double.

## D34 — tihai storage shape

Evidence needed:
- Shared types v1 chain type verbatim: is there a tihai field?
  Its exact name, type, optionality, and event shape — or explicit
  confirmation that tihai is not stored (regenerated / guided
  landing only) and where that is written.
- Worker 3 backend chain record shape: what is persisted for a
  completed chain, whether backend layers locked includes tihai,
  and the delete behaviour for whatever is stored.
- Grid numbering confirmation shared with D26 (grid-32 boundary
  sam) so fixture times, if any, use the real origin.
On receipt: fixture/test written in the real shape only. Until
then: no tihai field exists in fixtures/tests — deliberately.

## How evidence will be recorded

Each item, when evidence arrives: decision log row moves to
Decided citing the evidence (file/line or quoted contract line),
tests/fixtures aligned in the same pack, suite re-run, manifest
hashes refreshed, full zip SHA-256 reported. If evidence
contradicts the current assumption, the test changes to the real
contract and the correction is noted — the assumption never
overrides the contract.

## Counts (audit 2026-12-30)

9 pending evidence items. Integration 4: D27 remainder,
D33 remainder, BUG-001 to BUG-004 fixes/decision counted as
one Head-side set, validateLayerPayload shape. Cloud 2:
creator-token backend details, backup-retention policy.
User/Head 2: consent retention/contact, running cost from
actual bill. Official page 1: exact competition name.
Device evidence (camera, ear, real phone) sits in the
manual/coverage counts. A memory summary is not evidence.

Re-audit 2026-12-30: 9 pending evidence items,
integration 4, cloud 2, user/Head 2, official page 1.
Memory summary is not evidence. Device evidence sits
in manual/coverage counts.

Re-audit 2026-12-30: 9 pending evidence items —
integration 4, cloud 2, user/Head 2, official page 1.

Re-audit 2026-12-30: items 9, integration 4, cloud 2, user/Head 2, official page 1.
