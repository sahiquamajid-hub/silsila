# Judge-day failure drill — Worker 3 (state by state, no dead ends)

Every state below returns `title`/`message`/`nextStep` (warm Roman
Urdu/English) from client/mock. UI shows those; never a raw code.
Basic/no-spend: all recoveries are free.

## 1. Backend paused after idle (Basic 7-day pause)
- What happens: RPCs fail / time out; client maps any transport failure
  to `NETWORK`. User sees: "Rabta nahi ho pa raha" + "Connection check
  karke dobara koshish karein — recording yahin mehfooz hai."
- Recovery: keep-warm activity before the judging window (free);
  frontend retry with the recording preserved locally; example mehfil
  should also be reachable from bundled/mock data as a fallback demo
  path — **DECISION FOR HEAD:** bundle example data in frontend so the
  demo never depends solely on a possibly-paused backend.
- UNVERIFIED: exact paused-backend error shape until activation.

## 2. Slow network
- What happens: calls take seconds; no partial writes (single RPC per
  action, idempotency key per submit).
- User sees: frontend loading state (frontend's job), then success or
  `NETWORK` with retry step. Double-tap submit is safe: same
  idempotency key returns `duplicate:true`, one layer only.
- Recovery: retry button reusing the same idempotency key; never
  re-record. Frontend must not mint a new key per retry.

## 3. Elder fetch failing
- What happens: `getElderAudio` returns `NOT_FOUND`/`NETWORK`; mehfil
  state itself still loads (audio is a separate fetch by design).
- User sees: mehfil plays without the elder line; warm message if the
  UI surfaces it. Playback/tihai/capsule must not block on elder audio.
- Recovery: retry fetch in background; proceed with layers. Frontend
  rule: elder is garnish, never a gate.

## 4. Duplicate layer attempt / race
- What happens: role already taken or version moved → `LAYER_TAKEN` or
  `VERSION_CONFLICT`, with fresh `version` + `missingRoles`.
- User sees: "Ye hissa jud gaya hai" + offer to add the still-missing
  role or hear the full mehfil. Their recording stays local — never
  silently discarded.
- Recovery: one tap to re-aim the same take at a missing role, or join
  playback. Same-player attempt: `SAME_PLAYER` + "link dost ko bhejein".

## 5. Deleted / unknown / example link opened
- Deleted or unknown: generic `NOT_FOUND` (indistinguishable) —
  "Mehfil nahi mili" + "Apni mehfil shuru karein, ya misaal wali
  mehfil sun lein." Two warm exits, no dead end, no info leak.
- Example link: complete labelled example, route Saddar → Lyari →
  North Nazimabad, next step "apni mehfil shuru karein". Add/delete
  attempts refused warmly (`LAYER_TAKEN` / generic `NOT_FOUND`).

## 6. Create budget exhausted (`TRY_LATER`)
- User sees: "Thodi der baad koshish karein" + recording-safe promise.
- Recovery: wait/retry; judge-day risk is low unless flooded. Cap is
  tunable before launch (Head decision, see privacy review).

## 7. Validation failure (bad name/area/events/elder)
- User sees: "Kuch theek nahi laga" + specific check-and-retry step.
  Client validates before sending, so this is mostly a guided-practice
  correction, not a server surprise.

## Proof status
States 2–7 proven locally by tests (16/16) and chain smoke against the
mock, which mirrors codes/messages exactly. State 1's exact transport
error and all live-backend behaviour remain UNVERIFIED until activation;
the `NETWORK` mapping is designed to cover any transport failure shape.

## Attach-elder states (elder-after-create)
- **Attach timeout (applied or not, unknown):** retry with the same
  idempotency key — duplicate:true if it landed, fresh attach if not.
  User sees warm NETWORK message first, then elder metadata appears.
  Never re-record.
- **Duplicate attach (second elder, new key):** VALIDATION warm
  message; existing elder unchanged; next step is playback/share.
- **Attach on completed mehfil:** allowed (garnish); version bumps,
  clients refresh elder metadata; playback never blocks on it.
- **Elder fetch after attach:** metadata in state, audio via separate
  fetch; fetch failure leaves mehfil fully playable without elder.
- **Backend paused mid-attach:** NETWORK warm message, recording kept
  locally, retry same key after keep-warm; bundled example still demos.
- **Wrong token / example / deleted:** generic NOT_FOUND, warm exits
  (start your own / hear the example), no info leak.
