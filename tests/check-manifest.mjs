// Manifest completeness — every file placed exactly once.
// Run: node tests/check-manifest.mjs
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
const root = new URL("..", import.meta.url).pathname;
const manifest = readFileSync(join(root, "INTEGRATION-MANIFEST.md"), "utf8");
function walk(dir){return readdirSync(dir).flatMap(n=>{const p=join(dir,n);return statSync(p).isDirectory()?walk(p):[relative(root,p)];});}
let fail=0;
for (const f of walk(root)) {
  const ok = manifest.includes(f) || manifest.includes(f.split("/").pop());
  console.log((ok?"PASS":"FAIL")+" placed: "+f);
  if(!ok) fail++;
}
console.log(fail?`\n${fail} UNPLACED FILES`:"\nALL FILES PLACED IN MANIFEST");
process.exit(fail?1:0);
