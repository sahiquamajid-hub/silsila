// Performance budget proof — run: node tests/check-perf.mjs
import { readFileSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
const gz = (p) => gzipSync(readFileSync(new URL("../"+p, import.meta.url))).length;
const app = readFileSync(new URL("../src/app/App.tsx", import.meta.url), "utf8");
const fonts = readFileSync(new URL("../src/ui/fonts.css", import.meta.url), "utf8");
const preview = readFileSync(new URL("../preview.html", import.meta.url), "utf8");
let fail=0; const check=(n,ok)=>{console.log((ok?"PASS":"FAIL")+" "+n);if(!ok)fail++;};
check("CSS gzip <= 10KB", gz("src/ui/tokens.css")+gz("src/ui/fonts.css") <= 10240);
check("Capsule code-split via React.lazy", app.includes('lazy(() =>') && app.includes("./CapsuleScreen"));
check("RouteMap not in landing screens module", !readFileSync(new URL("../src/app/screens.tsx",import.meta.url),"utf8").includes("RouteMap"));
check("font-display swap (never blocks ring)", (fonts.match(/font-display: swap/g)||[]).length>=2);
check("Preview zero external resources", !/src="http|href="http/.test(preview));
check("Share card PNG 1200x630 budget < 80KB", statSync(new URL("../share-card.png",import.meta.url)).size < 81920);
check("Offline banner in App", app.includes("You're offline"));
check("Service worker shell present", readFileSync(new URL("../sw.js",import.meta.url),"utf8").includes("silsila-shell"));
console.log(fail?`\n${fail} FAILURES`:"\nALL PERF CHECKS PASSED");
process.exit(fail?1:0);
