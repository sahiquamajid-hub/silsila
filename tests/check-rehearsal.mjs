// Integration rehearsal — fake Worker 2/3 adapters vs UI state decisions.
// Run: node tests/check-rehearsal.mjs
import { readFileSync } from "node:fs";
// Load fakeAdapters with its Vite-style relative import rewritten for Node.
import { writeFileSync as _w, mkdtempSync as _mk } from "node:fs";
import { tmpdir as _td } from "node:os";
import { join as _j } from "node:path";
const _dir = _mk(_j(_td(), "silsila-rehearsal-"));
const _cap = readFileSync(new URL("../src/app/capture.ts", import.meta.url), "utf8")
  .replace(/^import[\s\S]*?;\n/m, 'const MS_PER_MATRA=60000/90; const ROLE_SOUNDS={dholak:["dha","ge","na"],harmonium:["sa","re","ga","pa"],taali:["taali"]};\n');
_w(_j(_dir, "capture.mts"), _cap);
const _fake = readFileSync(new URL("../src/app/fakeAdapters.ts", import.meta.url), "utf8")
  .replace('from "./capture"', 'from "./capture.mts"');
_w(_j(_dir, "fakeAdapters.mts"), _fake);
const { fakeAdapters } = await import(_j(_dir, "fakeAdapters.mts"));
import { classifyLoadError, withTimeout, savePendingLayer, loadPendingLayer, clearPendingLayer, newIdempotencyKey } from "../src/app/recovery.ts";
import { routeForMehfil } from "../src/app/navigation.ts";
let fail=0; const eq=(n,g,w)=>{const ok=g===w;console.log((ok?"PASS":"FAIL")+" "+n+(ok?"":` (got ${g}, want ${w})`));if(!ok)fail++;};
const app = readFileSync(new URL("../src/app/App.tsx", import.meta.url), "utf8");
const layer={role:"taali",events:[{t_ms:0,role:"taali",sound:"taali",raw_offset_ms:4}],playerName:"Guest",areaLabel:"Lyari",createdAt:"2026-12-30T00:00:00Z"};

// Happy: load example -> invite; save -> 3 layers -> tihai/capsule route
{
  const a=fakeAdapters("happy");
  const m=await a.data.loadMehfil("example");
  eq("happy load -> invite screen", routeForMehfil(m.layers.length), "invite");
  const saved=await a.data.saveLayer("example",layer,newIdempotencyKey());
  eq("happy save -> 3 layers", saved.layers.length, 3);
  eq("complete -> capsule route", routeForMehfil(saved.layers.length), "capsule");
  eq("example non-destructive (new id)", saved.id!=="example", true);
}
// Camera denied -> UI offers Tap (mode screen state), never throws
{
  const a=fakeAdapters("camera-denied");
  eq("camera denied resolves denied", await a.audio.requestCamera(), "denied");
  eq("App handles denial with Tap fallback", app.includes("setCameraDenied(true)"), true);
}
// Save fails once -> save-error state, pending kept, retry same key succeeds, no duplicate
{
  const a=fakeAdapters("save-fails-once");
  const store=new Map(); const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
  const pending={mehfilId:"example",layer,idempotencyKey:newIdempotencyKey(),savedAt:"2026-12-30T00:00:00Z"};
  savePendingLayer(pending,storage);
  let state="share";
  try{ await a.data.saveLayer(pending.mehfilId,pending.layer,pending.idempotencyKey); }
  catch{ state="save-error"; }
  eq("save failure -> save-error screen", state, "save-error");
  eq("take still safe locally", loadPendingLayer(storage)?.idempotencyKey, pending.idempotencyKey);
  const retry=await a.data.saveLayer(pending.mehfilId,pending.layer,pending.idempotencyKey);
  clearPendingLayer(storage);
  eq("retry succeeds, 3 layers", retry.layers.length, 3);
  const again=await a.data.saveLayer(pending.mehfilId,pending.layer,pending.idempotencyKey);
  eq("second retry no duplicate", again.layers.filter(l=>l.role==="taali").length, 1);
  eq("pending cleared", loadPendingLayer(storage), null);
}
// Load timeout vs not-found are different UI states
{
  const a=fakeAdapters("load-timeout");
  let kind; try{ await withTimeout(a.data.loadMehfil("example"),10); }catch(e){ kind=classifyLoadError(e); }
  eq("load timeout -> timeout state", kind, "timeout");
  const b=fakeAdapters("load-not-found");
  eq("load missing -> link-error route", routeForMehfil((await b.data.loadMehfil("nope"))?.layers.length ?? null), "link-error");
}
// Elder failure -> elder-error, layer already kept
{
  const a=fakeAdapters("elder-fails");
  let state="share";
  try{ const h=await a.audio.recordElderLine(); await a.data.saveElderLine("x",h); }
  catch{ state="elder-error"; }
  eq("elder failure -> elder-error screen", state, "elder-error");
  eq("App has elder-error recovery", app.includes('case "elder-error"'), true);
}
// Delete failure -> delete-error
{
  const a=fakeAdapters("delete-fails");
  let state="landing";
  try{ await a.data.deleteMehfil("x"); }catch{ state="delete-error"; }
  eq("delete failure -> delete-error screen", state, "delete-error");
}
// Every rehearsed state exists in App
for (const s of ["save-error","elder-error","delete-error","load-timeout","link-error","invite","capsule"])
  eq(`App screen exists: ${s}`, app.includes(`"${s}"`), true);
console.log(fail?`\n${fail} FAILURES`:"\nALL REHEARSAL CHECKS PASSED");
process.exit(fail?1:0);
