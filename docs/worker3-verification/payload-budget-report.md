# Payload budget report — Worker 3 (measured locally)

Measured by `src/data/payload-flaky.test.ts` against the mock, which
mirrors RPC response shapes. Live wire sizes UNVERIFIED until activation
(headers/compression differ), but JSON body sizes will match.

## Measured (typical content)
| Payload | Bytes |
|---|---|
| Create response (1 layer, 8 events) | 1,089 |
| Get complete mehfil (3 layers) | 2,272 |
| Bundled example | 2,320 |
| Error response (warm message included) | 203 |
| Elder audio max, base64 (512 KB cap) | 699,052 |

## Maximum content bounds (by validation caps)
- Events ≤64/layer and ≤16 KB/layer → complete-mehfil response bounded
  ~50 KB worst case. Typical is ~2.3 KB. No pagination needed.
- Names/areas ≤40 chars; elder metadata in state is ~80 bytes.
- Elder audio is the only fat payload and is already split:
  `getElderAudio` separate fetch, never in state responses
  (test-asserted). ~700 KB base64 worst case on slow network is a
  deliberate, user-triggered fetch; playback must not block on it
  (garnish, never a gate).
- Create request worst case: events 16 KB + elder base64 ~700 KB.
  Data API body limit vs this is UNVERIFIED — prepared fallback in
  activation-fixes.md §5 (lower cap together in client+SQL).

## Basic / slow-network verdict
State traffic is a few KB per call — negligible against Basic
allowances and fine on slow mobile data. The create circuit-breaker
(200/hour) bounds worst-case ingress; elder cap bounds storage.
Nothing to trim further without losing warm messages (203-byte errors
are worth it). No paid CDN/compression needed; platform gzip, if
present, only helps.
