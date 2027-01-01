# Activation-day fixes, prepared in advance — Worker 3

So activation hour has zero surprises. Each variant is a one-place edit;
verify against the real scaffold/package, apply the matching variant,
re-run dry-run + audit + tests + typecheck. Basic/no-spend.

## 1. SDK import shape variants (`src/data/client.ts` only)
Current (from official docs, UNVERIFIED against real package):
```ts
import { createClient } from "@aws-amplifygen3/backend-client-js";
const backend = createClient(backendUrl, publishableKey);
const { data, error } = await backend.rpc(name, args);
```
If the installed package differs, try in this order — change only the
import + `rpc()` wrapper, nothing else in the tree:
- **Variant A — default export:** `import createClient from "..."`.
- **Variant B — options object:** `createClient({ url: backendUrl, publishableKey })`
  or `{ backendUrl, publishableKey }` per installed types.
- **Variant C — rpc returns data directly** (no `{data,error}`):
  `const data = await backend.rpc(name, args)` inside try/catch;
  `parseRpcResult` already handles object/array/string/`{fn:…}` wrappings.
- **Variant D — rpc namespaced:** `backend.data.rpc(...)` /
  `backend.functions.rpc(...)` per installed types.
Decision rule: installed package's own TypeScript types win over this
doc and over web docs. Typecheck must pass before any deploy.
Proof: typecheck output + one preview `get_mehfil` on the example ID.

## 2. `amplify.jsonc` regeneration recovery
`amplify init` / backend add rewrites the file and drops our blocks.
Recovery, in order:
1. Before init: copy delivered `amplify.jsonc` aside.
2. After init: diff generated vs delivered.
3. Re-apply exactly these blocks (also in
   `verification/amplify-recovery-blocks.jsonc`):
   - `"spa_fallback": "/index.html"` (deep links `/m/<uuid>`)
   - `"backend": { "auth": { "appName": "Silsila",
     "emailAndPassword": { "enabled": false } } }` (no login to play)
   - deploy install/build/output if scaffold differs — scaffold's real
     build command wins; update manifest if it changes.
4. `node verification/pre-activation-dry-run.mjs .` — it fails if
   `spa_fallback` or auth-disabled is missing. Proof: diff + dry-run.

## 3. Env wiring (Vite)
Browser code only sees env values inlined at build time. Prepared
snippet in `verification/vite-env-wiring.txt`: `define` mapping
`import.meta.env.AMPLIFY_BACKEND_URL` /
`AMPLIFY_BACKEND_PUBLISHABLE_KEY` from process env set in the Amplify
console, then `createSilsilaClientFromEnv(import.meta.env)`.
Rules: set console env vars **before** first frontend build; publishable
key is public by design; no secret keys in frontend env, ever; missing
env throws loudly (expected failure, fix order not code).
Proof: preview loads, no env error in console, example mehfil fetches.

## 4. If migrations fail on preview
- Do not edit an applied migration. Fix forward with a new timestamped
  migration; re-run access matrix on preview.
- Likely first suspects (UNVERIFIED): private-schema visibility, anon
  role name/grants, security-definer search_path, `db lint` findings.
  Capture the exact error; Worker 3 fixes as files same turn.

## 5. If elder round trip fails
- Check Data API body limit vs 512 KB cap (base64 inflates ~33% →
  ~700 KB payload). Prepared fallback: lower `ELDER_MAX_BYTES` +
  SQL cap together (new migration), or chunk — decision for Head with
  real numbers, no paid storage.

## 6. SQL hostile-review fixes already in the tree
Int-overflow guard, canonical missing-roles order, delete-lockout reset
— see `verification/sql-static-review.md`. If preview migration errors
mention these functions, capture exact error; do not revert the guards.
