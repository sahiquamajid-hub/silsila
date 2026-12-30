# Silsila — Privacy Abuse-Case Test Design (Worker 4)

Status: design for Head (Pookie). Threat model in one line: links
are unlisted and forwardable, there are no accounts, and the only
audio file is an elder's voice given with consent — so privacy
rests on unguessable links/tokens, minimal data, and honest
wording about forwarding. Every case: verification method +
evidence. Cloud cases are **BLOCKED (cloud)** until a deployed
build exists; local/mock results are never evidence for a cloud
claim. All testing uses synthetic fixtures/own test chains only —
never probe anyone else's chain, and enumeration tests run only
against our own deployment at ordinary request rates, stopping at
any rate-limit response.

## 1. Link guessing / enumeration — BLOCKED (cloud)

Risk: chain IDs short/sequential/predictable → strangers find
family chains and elder voices.
Verify: create several own chains; record ID length, charset,
pattern (sequential? timestamp-derived?); attempt neighbouring/
mutated IDs of own chains only, small numbers, ordinary rate;
confirm unknown IDs return a uniform not-found (no difference
between "never existed" and "deleted", no data in error body);
check any list/search endpoint does not exist or requires auth
that participants don't have.
Evidence: own chain IDs (synthetic), request/response log,
not-found screenshots. Fail: predictable IDs, distinguishable
errors leaking existence, or any listing of others' chains.

## 2. Creator token leak / guess — BLOCKED (cloud)

Risk: delete token guessable, or leaked via URL/referrer/logs/
share preview, letting anyone delete a family's chain.
Verify: token length/entropy as issued; wrong/missing/empty/
mutated tokens rejected (Head decision behaviour); token absent
from share link, page URL after load, referrer header, analytics
or error messages; token not accepted via GET that could be
prefetched; repeated wrong attempts rate-limited or at least
not faster than ordinary use.
Evidence: token format note (not a real token), rejection
responses, header capture. Fail: token in shareable URL, guessable
pattern, or deletion without correct token.

## 3. Referrer / third-party leakage — BLOCKED (cloud)

Risk: opening a chain loads third-party resources that receive
the chain URL (fonts, analytics, map tiles, model CDN), leaking
unlisted links outside the family.
Verify: network log of chain page load; list every third-party
request and whether Referer carries the full chain URL; check
Referrer-Policy header; check share-preview metadata (Open Graph)
does not expose names/areas/elder audio to crawlers; check link
preview fetchers get no participant data.
Evidence: network log export, headers, preview screenshot.
Fail: full chain URL sent to any third party, or names/areas/
voice in preview metadata.

## 4. Identification from name + area

Risk: playerName + areaLabel + timing identifies a person/household
beyond what they understood when typing (small mohalla + elder
voice is identifying even without exact location).
Verify (desk + wording, runnable now): share screen wording states
name/area will be visible to anyone with the link; area prompt
asks coarse area and discourages exact address; no exact-location
field exists anywhere in payload (privacy-claims tests); createdAt
precision reviewed — exact timestamps plus area narrow identity.
**Head decision: Memory Capsule shows date only, never exact
time.** Verify no screen/preview/metadata shows exact time; example/synthetic data never mixes
with real chains.
Evidence: wording screenshots, payload field list. Fail: wording
implies privacy the link model doesn't give, or exact location/
address is solicited or stored.

## 5. Elder voice download / forwarding

Risk: voice file directly downloadable/forwardable beyond the
chain, detached from consent context; consent wording must match
reality — anyone with the link can hear it, and a determined
person can save audio; do not claim otherwise.
Verify: BLOCKED (cloud) for storage checks — voice URL guessable
or listable? access tied to chain link or public bucket? expiry?
Local/desk now: consent text states forwarding reality plainly;
no download button presented as a feature unless Head decides;
voice absent from share-preview metadata; synthetic fixture has
no audio and is never a stand-in elder.
Evidence: storage access test on own synthetic upload (cloud),
consent wording screenshot. Fail: public/listable voice storage,
or consent wording promising control that doesn't exist.

## 6. Data remaining after delete — BLOCKED (cloud)

Risk: creator deletes, but chain/voice still reachable via direct
URLs, caches, previews, or backups presented as gone.
Verify: after delete with correct token: chain link not-found,
voice URL not-found, add-layer rejected, preview metadata gone;
repeat after cache expiry window Head specifies; wrong-token
attempts before/after change nothing. Backup retention wording is finalised only when the backend's
actual policy is known (Head decision); until then no erasure
claim beyond verified reachable surfaces.
Evidence: before/after request log with timestamps. Fail: any
reachable copy after delete, or wording claiming erasure beyond
what was verified.

## 7. Payload minimality (runnable now, against fixtures/double)

Already covered by privacy-claims + negative/security tests:
no location/image/frame fields, events exactly four fields, only
elderVoiceLine as audio field, script-like names stored verbatim
and escaped at display. At integration these re-run against real
modules and a real captured payload; a captured real payload is
evidence, the fixture is not.

## Reporting

Rows enter the evidence log when runnable; BLOCKED (cloud) rows
stay visibly blocked, never PASS. Any fail here is at least major;
link/token enumeration or post-delete access is a blocker and goes
to Head immediately, before further sharing of real chains.

## Counts (audit 2026-12-30)

6 abuse cases: link ID entropy/referrer leakage; preview
metadata leak of name/area/voice/exact time; creator token in
share text, URL or analytics (never); delete via prefetchable
GET (never); unknown vs deleted link identical kind
not-found; elder voice forward/save reality stated in consent.
Automated on the double: name/area validation, error-code
shapes, elder limits (privacy-claims, name-validation,
data-shapes). Cloud BLOCKED: all 6 end-to-end cases need the
live backend/link. Own synthetic chains only, ordinary rates,
stop at rate limits, never probe anyone else's chain.

Re-audit 2026-12-30: 6 abuse cases, all 6 end-to-end
BLOCKED (cloud). Double-covered: name/area validation,
error-code shapes, elder limits. Own synthetic chains
only, ordinary rates, stop at rate limits, never probe
anyone else's chain.

Re-audit 2026-12-30: 6 abuse cases, double-covered
name/area, error-code, elder limits; end-to-end
BLOCKED (cloud) 6/6.

Re-audit 2026-12-30: abuse cases 6, BLOCKED (cloud) 6/6, double cover
name/area, error-code, elder limits.
