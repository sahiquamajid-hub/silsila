# Silsila — Adversarial QA Fuzz Design (Worker 4)

Executable companion: `tests/fuzz-boundaries.test.ts` (8 tests).
Locked contracts only are asserted as decided; everything else is
labelled pending/UNVERIFIED and no backend shape is invented.

## Locked boundaries covered

- Elder voice: exactly 15s / 512 KB accepted; 15.001s and
  512 KB + 1 byte rejected; only audio/webm, audio/mp4, audio/ogg
  accepted — lookalikes rejected (audio/mpeg, audio/wav,
  `audio/webm;codecs=opus`, case/whitespace variants, empty,
  video/mp4). Whether the real backend parses codec parameters or
  normalises case is UNVERIFIED until the Worker 3 contract/run;
  the test records the strict reading of the locked type list.
- Name/area 1–40: 1 and 40 accepted, 41 and blank/spaces-only
  rejected; control (U+0000, U+001F, U+007F) and bidi
  (U+202A–U+202E, U+2066, U+2069) rejected anywhere in the string,
  including leading/trailing.
- Unicode: Urdu names, combining marks, emoji, ZWJ/ZWNJ accepted
  as data. Grapheme-vs-code-unit counting at the 40 boundary and
  lone-surrogate handling are UNVERIFIED pending contract evidence;
  the test records the double's current behaviour without claiming
  the backend matches.
- HTML/script-like names: stored verbatim as data, escaped at
  display (`<script>` → `&lt;script&gt;`, quotes/ampersand escaped).

## Malformed payloads (double behaviour, contract pending)

Null/undefined/number/string/array payloads, non-array events,
null events, string/NaN `t_ms`, unknown role, wrong-role sound:
rejected without throwing. Unknown extra fields are currently
tolerated by the double; the backend's stance (tolerant reader,
schema D13) is UNVERIFIED until Worker 3 evidence (D27/D29).

## Explicitly not asserted (pending evidence)

Event-count cap/duplicates/sorted order (D29), t_ms convention
(D23), elder error shape/status, duration sanity below zero,
area-chip list contents, grapheme counting. Each becomes a test
only when the contract evidence in
`docs/pending-decisions-evidence-list.md` arrives; until then a
green run proves the double, not the product.

## Counts (audit 2026-12-30)

3 fuzz areas. Events: 1-64, JSON 16384 bytes, exact keys,
t_ms 0-10666, grid tolerance 2, |raw offset| to 167,
duplicate t_ms:sound rejected, unsorted rejected.
Name/area: code points 1-40, control/bidi rejected.
Elder: magic bytes, size 1 to 512KB, duration 1-15000
integer. Covered on the double by fuzz-boundaries,
events-validation, name-validation, elder-validation and
negative-security tests. Server side BLOCKED (cloud): all
3 areas need the RPC re-validation run; client is UX only.

Re-audit 2026-12-30: 3 fuzz areas. Events 1-64,
JSON 16384 bytes, exact keys, t_ms 0-10666, grid
tolerance 2, |raw offset| to 167, duplicate t_ms:sound
rejected, unsorted rejected. Name/area code points
1-40, control/bidi rejected. Elder magic bytes, size
1 to 512KB, duration 1-15000 integer. Covered on
double; server side BLOCKED (cloud) for all 3 areas.

Re-audit 2026-12-30: 3 fuzz areas, limits exact,
double cover present, server BLOCKED (cloud) 3/3.

Re-audit 2026-12-30: fuzz areas 3, server BLOCKED (cloud) 3/3, limits
exact (events 1-64 / JSON 16384, name/area 1-40, elder 15s / 512KB).
