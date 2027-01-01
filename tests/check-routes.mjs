// Route/state checklist proof — no dead buttons, full path reachable.
// Run: node tests/check-routes.mjs   (from silsila-build/)
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const app = read("src/app/App.tsx");
const screens = read("src/app/screens.tsx");
const preview = read("preview.html");
const adapters = read("src/app/adapters.ts");
let fail = 0;
const check = (name, ok) => { console.log((ok ? "PASS" : "FAIL") + " " + name); if (!ok) fail++; };

// Full path screens exist in App switch and preview
for (const s of ["landing","invite","role","mode","practice","record","review","elder","share","tihai","capsule"]) {
  check(`App route: ${s}`, app.includes(`case "${s}"`));
  check(`Preview screen: ${s}`, preview.includes(`"${s}"`) || preview.includes(`'${s}'`));
}
// No dead buttons / noop handlers
check("No noop handlers in App", !app.includes("() => undefined"));
check("No empty onClick in screens", !/onClick=\{\(\) => \{\}\}/.test(screens));
check("No href=# dead links", !preview.includes('href="#"'));
// Adapter boundary complete
for (const m of ["startTheka","playLayers","playLayerOverTheka","playRoute","playTihai","playSound","requestCamera","recordElderLine","capturedEvents"])
  check(`AudioAdapter.${m}`, adapters.includes(m));
for (const m of ["loadMehfil","createMehfil","saveLayer","saveElderLine","deleteMehfil","shareUrl"])
  check(`DataAdapter.${m}`, adapters.includes(m));
check("Mock fallback exported", adapters.includes("mockAdapters"));
// Head decisions
check('Taali sound exactly "taali"', read("src/app/types-proposed.ts").includes('"taali"'));
const areas = ["Clifton","DHA","Saddar","PECHS","Bahadurabad","Gulshan-e-Iqbal","Gulistan-e-Johar","North Nazimabad","Nazimabad","Lyari","Korangi","Landhi","Malir","Shah Faisal","Orangi","Kemari","Karachi se bahar","Other"];
for (const a of areas) check(`Area chip: ${a}`, read("src/app/mockData.ts").includes(`"${a}"`) && preview.includes(a));
// States
for (const k of ["loading","empty","error","success"]) check(`State kind: ${k}`, screens.includes(`kind="${k}"`));
// Meta/assets
check("Favicon linked in preview", preview.includes('rel="icon"'));
check("OG copy in preview", preview.includes('property="og:title"'));
console.log(fail ? `\n${fail} FAILURES` : "\nALL CHECKS PASSED");
process.exit(fail ? 1 : 0);
