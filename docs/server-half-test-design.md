# Silsila — Server-Half Test Design: L3 / L5 / L8 / L11 (Worker 4)

Design only. No backend evidence exists yet, so every case below is
pending/UNVERIFIED and no request/response shape is invented.
Each case states: what must be true, how it will be checked once
the backend contract + a deployed build exist, what evidence to
capture, and what stays blocked until then. Client halves already
covered are named so the server half is not double-counted.
Cloud rows on a local-only build are BLOCKED (cloud), never PASS.

## L3 — Earlier layers locked (server half)

Client half done: layer-rules.test.ts proves the client model does
not mutate earlier layers.
Server cases (pending Worker 3 contract):
1. Direct write attempt against an existing layer (bypassing UI)
   is rejected; stored layer byte-identical afterwards.
2. Re-adding an already-filled role is rejected (first wins,
   D-decision); error is clear, no silent overwrite.
3. Concurrent adds for the same missing role: exactly one stored,
   the other receives the "role already taken" outcome; the losing
   take remains playable client-side (already decided).
4. Delete with correct creator token removes the chain; wrong or
   missing token does not; link dead afterwards.
Evidence: before/after stored payload hashes, status/error bodies
verbatim, timestamps. Blocked on: API contract (routes, auth/token
placement, error shape) + deployed build.

## L5 — No exact location / minimal data (server half)

Client half done: privacy-claims.test.ts payload field checks.
Server cases (pending):
1. Stored record contains only contract fields; no IP-derived
   location, no precise coordinates, area is the typed label only
   (1–40 chars, locked).
2. Server/access logs: what is logged, retention period, who can
   read — documented from actual config, not assumed. Claims row 2
   stays NOT YET VERIFIED until log config is inspected.
3. Capsule/preview/metadata show date only, never exact time
   (locked decision) — check API response and share preview too,
   not just the page.
Evidence: stored-record dump of own synthetic chain, log config
screenshots/exports, preview metadata capture. Blocked on:
backend storage/log contract + cloud deployment. Own synthetic
chains only; ordinary request rates.

## L8 — Camera frames stay on device (server half)

Client half partial: payload carries no image fields.
Server/network cases (pending):
1. Network capture during camera practice/record: no frame, image,
   or landmark payload leaves the device; only the layer event
   payload (and elder audio if recorded) is sent.
2. Server receives/stores no image-type fields; a hand-crafted
   request adding image fields is rejected or stripped per
   contract — behaviour recorded, not assumed.
3. Third-party requests on the page inventoried (fonts, analytics,
   model CDN): each named, or none. Claims row 1 wording must match
   the inventory exactly.
Evidence: HAR/network log from a real device session, request
payload dumps, third-party inventory. Blocked on: real build on a
real phone with camera (UNVERIFIED until user/device test) +
backend field contract.

## L11 — Link guessing / enumeration resistance

No client half; entirely server-side (pending):
1. Chain IDs: entropy/length from the contract, not guessed;
   sequential or timestamp-derived IDs fail this case.
2. Guessing probe on own deployment at ordinary rates: invalid IDs
   return a uniform not-found (no existence oracle via status,
   timing, or body differences).
3. Referrer leakage: chain page sets a referrer policy so the full
   link does not leak to third parties; preview crawlers get only
   intended metadata.
4. Rate limiting on ID lookups and layer adds: threshold behaviour
   recorded; stop probing at the first rate-limit response.
Evidence: ID format from contract, probe log (own chains only),
response headers, preview capture. Blocked on: cloud deployment
(BLOCKED (cloud) locally) + ID/rate-limit contract. Never probe
anyone else's chain.

## Entry criteria for running any case above

Worker 3 contract evidence (routes, shapes, error format, ID and
token design, log config) + deployed build URL + Head go-ahead.
Until then all four remain pending/UNVERIFIED in the coverage map
and claims matrix rows stay NOT YET VERIFIED.

## Counts (audit 2026-12-30)

4 server checks: L3, L5, L8, L11. All 4 are BLOCKED
(cloud). Client validation is UX only; RPC re-validation is
the authority. Elder duration is client-declared; the
server enforces the byte cap. Client-side shapes are
covered on the reference double. A local mock pass is not
cloud evidence.

Re-audit 2026-12-30: 4 server checks, all 4 BLOCKED
(cloud). Client validation UX only, RPC re-validation
authority. Elder duration client-declared, server byte
cap. Client shapes double-covered. Local mock is not
cloud evidence.

Re-audit 2026-12-30: 4 server checks, all 4 BLOCKED
(cloud); client validation UX only, RPC re-validation
authority.

Re-audit 2026-12-30: server checks 4, BLOCKED (cloud) 4/4, client validation UX only, RPC re-validation authority, elder duration client-declared, server byte cap, local mock pass is not cloud evidence.
