# Delta: manifest pack -> payload pack (file by file)

Added files (17):
- src/data/create-race.test.ts, cross-race.test.ts, edge-cases.test.ts,
  elder-fuzz.test.ts, fuzz.test.ts, load-sim.test.ts,
  payload-flaky.test.ts, replay.test.ts, soak.test.ts
- verification/activation-fixes.md, amplify-recovery-blocks.jsonc,
  migration-order-simulation.md, payload-budget-report.md,
  proof-pack-index.md, replay-pack.md, sql-static-review.md,
  vite-env-wiring.txt

Changed files (substance):
- migrations/20261230120000_create_silsila_mehfils.sql: int-overflow
  guard, canonical missing-roles order, delete-lockout reset,
  create_idempotency_key + dedupe + unique-violation handler.
- src/data/client.ts: create idempotency key + pending-token cache.
- src/data/mock.ts: create/delete serialised, create dedupe,
  duplicate-after-delete rejected, corrupt-storage recovery.
- src/data/tokens.ts: safe storage wrappers, pending-token TTL helpers.
- INTERFACE-CONTRACT-worker3.md: create idempotency + double-submit rule.
- PACKAGE-MANIFEST-worker3.md, verification/contract-audit.mjs,
  verification/access-matrix.mjs (create-idempotency cases),
  verification/activation-fixes.md kept current each round.
- Tests grew 16 -> 47; audit/dry-run all-pass at payload pack.

Unchanged: amplify.jsonc, seed migration, constants/types/validation/
messages/example/example-data (except as noted), README.
