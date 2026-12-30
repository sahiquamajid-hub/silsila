# Privacy & abuse review — Silsila data layer (Worker 3)

Basic/no-spend throughout: every mitigation below costs nothing.
Items marked **DECISION FOR HEAD** need a product call, not a silent fix.

## What personal data exists
| Data | Where | Who can see it |
|---|---|---|
| Player name (free text, 1–40 chars) | layer row, returned by `get_mehfil` | anyone with the link |
| Area label (picker or free text, 1–40 chars) | layer row, returned by `get_mehfil` | anyone with the link |
| Elder voice audio (≤512 KB) | Postgres `bytea`, fetched via `get_elder_audio` | anyone with the link |
| Events (timing/sounds) | layer row | anyone with the link |
| Creator token | hash only server-side; raw token in creator's localStorage | creator's device only |
| Player secret | hash only leaves device; raw in localStorage | that device only |
| Mehfil UUID | in share link `/m/<uuid>` | whoever receives the link |
No accounts, no email/phone, no GPS, no camera frames leave the device
(camera is frontend/on-device by design), no analytics in this layer.

Risks in the data itself:
- Free-text name/area can contain anything a person types — a full name,
  a street address, a phone number. Validation limits length/control
  chars, not content. Mitigation (free): UI copy "sirf ilaqa ka naam,
  mukammal pata nahi" + picker-first design. **DECISION FOR HEAD:**
  warn-and-confirm if area text looks like an address/phone, or accept
  free text as-is?
- Elder voice is biometric-adjacent and identifying. Anyone with the
  link can download it. Mitigations already: unlisted UUID, creator
  delete wipes audio, 15 s/512 KB caps. **DECISION FOR HEAD:** consent
  copy at record time ("ye awaz link walon ko sunai degi") — recommended.

## What a stranger with a link can see or do
- See: all layers, names, area labels, elder metadata + audio. That is
  the product (a shared mehfil), but it means link = read access.
  Mitigation: unlisted UUID (unguessable), no listing/search endpoint,
  no direct table access for anon — only validated RPCs.
- Do: add the missing role (intended), race another player for it
  (loser gets `LAYER_TAKEN`, keeps recording), guess creator token
  (256-bit, hash-only, generic `NOT_FOUND`, failed-delete cooling-off
  after 5 tries/15 min), probe unknown IDs (generic `NOT_FOUND`,
  indistinguishable from deleted/wrong-token/example).
- Cannot: edit/delete others' layers, add a taken role, add twice in a
  row from the same device secret/name, delete the example, enumerate
  mehfils, read tokens/hashes (never returned).

## What a malicious player can spam or break (Basic limits)
- Create flood: global circuit-breaker 200 creates/hour → `TRY_LATER`.
  No per-IP limiting on Basic (no custom WAF). Residual risk: one
  attacker can exhaust the hourly create budget for everyone (denial of
  creation, not a bill while overage is OFF). Free mitigations already:
  payload caps (≤64 events, ≤16 KB, elder ≤512 KB), validation before
  insert, refused creates don't increment the counter.
  **DECISION FOR HEAD:** tune 200/hour before launch; consider a
  frontend proof-of-work/honeypot only if abuse appears (free, but adds
  friction for families — not recommended pre-launch).
- Add-layer spam on one mehfil: bounded by design — max 3 layers,
  missing-role only, version/idempotency checks, same-player rule.
  Worst case is a junk layer occupying a role; creator can delete the
  whole mehfil. **DECISION FOR HEAD:** is creator-delete enough, or is
  a "report/remove layer" flow needed post-hackathon? (Out of scope now.)
- Storage bloat: each mehfil ≤ ~530 KB worst case; 200/hour cap bounds
  growth to ~100 MB/hour worst case before `TRY_LATER`. With overage
  OFF, exhaustion pauses rather than bills. Monitor in console.
- Content abuse: names/area/elder audio are unmoderated user content.
  No paid moderation under no-spend. Mitigations: length caps, control/
  bidi character rejection (anti-spoofing), creator delete, unlisted
  links (no public feed to pollute). **DECISION FOR HEAD:** a manual
  takedown path (Head deletes via DB) for complaints — process, not code.
- Token theft via XSS would compromise delete/player identity: frontend
  must never inject user text as HTML; names/areas render as text only.
  Flag for frontend worker; data layer already rejects control/bidi chars.

## Bottom line
Privacy posture is proportionate for a no-login family toy: minimal
data, unlisted links, hash-only secrets, creator delete, no tracking in
this layer. Main residual risks are social (link forwarding, free-text
oversharing, junk layer) and availability (create-budget exhaustion),
not billing or data breach. Four decisions flagged for Head above.

## Attach-elder RPC (sixth RPC) update
- Who can attach: only the creator (creator token required, hash
  compared server-side; generic NOT_FOUND for wrong/unknown/deleted/
  example). Link-holders without the token cannot attach or replace.
- One elder per mehfil; same-key retry duplicates safely; second
  attach rejected. Spam bound: one capped (<=512 KB) file per mehfil,
  validation before storage, no create-budget burn.
- Consent copy unchanged and required before recording, whichever
  path (create-time or after-create) records the line.
- Delete completeness now includes elder_idempotency_key (nulled on
  delete, audit-guarded); duplicate-create/attach after delete cannot
  resurrect elder data.
