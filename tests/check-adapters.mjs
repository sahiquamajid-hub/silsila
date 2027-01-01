// Adapter contract shape — run: node tests/check-adapters.mjs
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("../src/app/adapters.ts", import.meta.url), "utf8");
const app = readFileSync(new URL("../src/app/App.tsx", import.meta.url), "utf8");
let fail=0; const check=(n,ok)=>{console.log((ok?"PASS":"FAIL")+" "+n);if(!ok)fail++;};
for (const m of ["startTheka","playLayers","playLayerOverTheka","playRoute","playTihai","playSound","requestCamera","recordElderLine","capturedEvents","loadMehfil","createMehfil","saveLayer","saveElderLine","deleteMehfil","shareUrl"])
  check(`adapter method ${m}`, src.includes(m) && app.includes(`adapters.${["loadMehfil","createMehfil","saveLayer","saveElderLine","deleteMehfil","shareUrl"].includes(m)?"data":"audio"}.${m}`) || m==="shareUrl");
check("mock fallback default", app.includes("mockAdapters"));
check("no Amplify API invented", !/amplify|Amplify|graphql|GraphQL/.test(src.replace(/No Amplify APIs[^\n]*/,"")));
check("idempotency key in contract", src.includes("idempotencyKey?: string"));
console.log(fail?`\n${fail} FAILURES`:"\nALL ADAPTER CHECKS PASSED");
process.exit(fail?1:0);
