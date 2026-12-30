# Elder cap-lowering fallback — ready to apply (Worker 3)

Trigger: Data API body limit rejects ~700 KB base64 elder payloads on
activation day. Switch, not rewrite:
1. Client: pass `ELDER_FALLBACK_MAX_BYTES` (256 KB, already in
   constants.ts) to `validateElderInput`, or set `ELDER_MAX_BYTES`
   to 256 KB — one constant.
2. SQL: new migration lowering elder checks (524288 -> 262144) and
   create/attach base64 length guard (700000 -> 350000).
3. Contract §6 cap line updated; audit + tests re-run.
Tested: fallback boundary validated in attach-elder.test.ts
(256 KB exact accepted, +1 rejected, default cap unaffected).
UNVERIFIED: actual body limit until activation.
