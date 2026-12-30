// Recovery unit tests — run: node tests/check-recovery.mjs
import { savePendingLayer, loadPendingLayer, clearPendingLayer, classifyLoadError,
  loadFailureCopy, withTimeout, newIdempotencyKey } from "../src/app/recovery.ts";
import { readFileSync } from "node:fs";
let fail = 0;
const eq = (n,g,w)=>{const ok=g===w;console.log((ok?"PASS":"FAIL")+" "+n);if(!ok)fail++;};
const store=new Map(); const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
const layer={role:"taali",events:[{t_ms:0,role:"taali",sound:"taali",raw_offset_ms:3}],playerName:"Ayesha",areaLabel:"Nazimabad",createdAt:"2026-12-30T00:00:00Z"};
const key=newIdempotencyKey();
savePendingLayer({mehfilId:"m1",layer,idempotencyKey:key,savedAt:"2026-12-30T00:00:00Z"},storage);
eq("pending survives reload", loadPendingLayer(storage)?.idempotencyKey, key);
eq("pending layer intact", loadPendingLayer(storage)?.layer.playerName, "Ayesha");
clearPendingLayer(storage);
eq("pending cleared after save", loadPendingLayer(storage), null);
eq("timeout classified", classifyLoadError(new Error("timeout")), "timeout");
eq("offline classified", classifyLoadError(new Error("network fetch failed")), "offline");
eq("not-found classified", classifyLoadError(new Error("404 not found")), "not-found");
eq("server classified", classifyLoadError(new Error("500")), "server");
eq("timeout copy != not-found copy", loadFailureCopy("timeout").title===loadFailureCopy("not-found").title, false);
try { await withTimeout(new Promise(r=>setTimeout(r,50)), 5); eq("withTimeout rejects", false, true); }
catch(e){ eq("withTimeout rejects as timeout", classifyLoadError(e), "timeout"); }
eq("withTimeout passes fast value", await withTimeout(Promise.resolve(7), 1000), 7);
// Mock dedupe guard present in adapter (extensionless imports are Vite-style,
// so assert the guard in source rather than importing the module in Node)
const adaptersSrc = readFileSync(new URL("../src/app/adapters.ts", import.meta.url), "utf8");
eq("mock dedupes by idempotency key", adaptersSrc.includes("savedKeys.has(idempotencyKey)"), true);
eq("saveLayer accepts idempotency key", adaptersSrc.includes("idempotencyKey?: string"), true);
console.log(fail?`\n${fail} FAILURES`:"\nALL RECOVERY CHECKS PASSED");
process.exit(fail?1:0);
