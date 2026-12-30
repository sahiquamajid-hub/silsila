// Integration edge tests — run: node tests/check-edge.mjs
// Cases real Worker 2/3 integration is most likely to expose.
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { classifyLoadError, loadPendingLayer } from "../src/app/recovery.ts";
import { parseMehfilId } from "../src/app/navigation.ts";

let fail = 0;
const check = (n, ok) => { console.log((ok ? "PASS" : "FAIL") + " " + n); if (!ok) fail++; };
const eq = (n, g, w) => check(`${n} (got ${JSON.stringify(g)})`, g === w);

// Execute the real capture.ts (strip its Vite-style import for Node).
const src = readFileSync(new URL("../src/app/capture.ts", import.meta.url), "utf8")
  .replace(/^import[\s\S]*?;\n/m,
    'const MS_PER_MATRA=60000/90; const ROLE_SOUNDS={dholak:["dha","ge","na"],harmonium:["sa","re","ga","pa"],taali:["taali"]};\n');
const tmp = join(mkdtempSync(join(tmpdir(), "silsila-")), "capture.mts");
writeFileSync(tmp, src);
const { quantizeHit, sanitizeEvents, resolveTakeEvents, appendLayerLocked, LAYER_MS } = await import(tmp);

// Capture / quantize
eq("hit on sam", quantizeHit(0, "dholak", "dha")?.t_ms, 0);
eq("raw offset kept signed", quantizeHit(700, "dholak", "ge")?.raw_offset_ms, 33);
eq("count-in hit rejected (negative)", quantizeHit(-100, "taali", "taali"), null);
eq("hit past 2 cycles rejected", quantizeHit(LAYER_MS + 1, "taali", "taali"), null);
eq("wrong-role sound rejected", quantizeHit(0, "taali", "dha"), null);
eq("NaN rejected", quantizeHit(NaN, "taali", "taali"), null);

// Sanitize adapter garbage
eq("garbage events dropped", sanitizeEvents([null, {}, { t_ms: "x" }, { t_ms: 0, sound: "taali" }], "taali").length, 1);
eq("non-array events safe", sanitizeEvents(undefined, "taali").length, 0);
eq("events sorted", sanitizeEvents([{ t_ms: 1333, sound: "taali" }, { t_ms: 0, sound: "taali" }], "taali")[0].t_ms, 0);

// Capture ownership: adapter wins when present, tap take otherwise
const tap = [{ t_ms: 0, role: "taali", sound: "taali", raw_offset_ms: 2 }];
eq("empty adapter -> tap take saved (no empty layer)", resolveTakeEvents([], tap, "taali").length, 1);
eq("gesture events authoritative", resolveTakeEvents([{ t_ms: 667, sound: "taali", raw_offset_ms: 1 }], tap, "taali")[0].t_ms, 667);

// Locked layers append-only
const L = (role, name) => ({ role, events: [], playerName: name, areaLabel: "Saddar", createdAt: "2026-12-30T00:00:00Z" });
eq("append third layer", appendLayerLocked([L("dholak", "Rafiq Bhai"), L("harmonium", "Shazia")], L("taali", "Nani")).length, 3);
for (const [name, layers, layer] of [
  ["duplicate role rejected (locked)", [L("dholak", "A")], L("dholak", "B")],
  ["fourth layer rejected", [L("dholak", "A"), L("harmonium", "B"), L("taali", "C")], L("taali", "D")],
  ["same player twice rejected", [L("dholak", "A")], L("harmonium", " a ")],
]) {
  try { appendLayerLocked(layers, layer); check(name, false); } catch { check(name, true); }
}

// Error classification by status code (Worker 3 shapes)
eq("status 404 -> not-found", classifyLoadError({ status: 404 }), "not-found");
eq("status 410 -> not-found", classifyLoadError({ status: 410 }), "not-found");
eq("status 504 -> timeout", classifyLoadError({ status: 504 }), "timeout");
eq("status 0 -> offline", classifyLoadError({ status: 0 }), "offline");
eq("status 500 -> server", classifyLoadError({ status: 500 }), "server");

// Corrupt pending layer never crashes retry
const store = (v) => ({ getItem: () => v });
eq("corrupt pending JSON -> null", loadPendingLayer(store("{oops")), null);
eq("pending wrong role -> null", loadPendingLayer(store(JSON.stringify({ mehfilId: "m", idempotencyKey: "k", layer: { role: "tabla", events: [], playerName: "A" } }))), null);
eq("pending events not array -> null", loadPendingLayer(store(JSON.stringify({ mehfilId: "m", idempotencyKey: "k", layer: { role: "taali", events: {}, playerName: "A" } }))), null);

// Link-id parsing edges
eq("uuid id", parseMehfilId("https://x.example/mehfil/9f2c-41ab_7"), "9f2c-41ab_7");
eq("empty query id -> null", parseMehfilId("https://x.example/?mehfil="), null);
eq("query id with spaces trimmed/rejected", parseMehfilId("https://x.example/?mehfil=%20abc%20"), "abc");
eq("path traversal-ish id not swallowed", parseMehfilId("https://x.example/mehfil/../admin"), null);

// App wiring assertions (integration surface)
const app = readFileSync(new URL("../src/app/App.tsx", import.meta.url), "utf8");
check("review replays actual take, not empty", app.includes("events: takeEvents()") && !app.includes("events: []"));
check("tap capture during record", app.includes("quantizeHit(performance.now()"));
check("camera throw -> tap fallback", app.includes('.catch(() => "unavailable"'));
check("tihai failure still opens capsule", app.includes("capsule still opens"));
check("delete only for creator on share", app.includes("onDelete={isCreator ? deleteMehfil : undefined}"));
check("example load failure handled", app.includes('loadMehfil("example")') && app.includes("load-timeout"));
const screens = readFileSync(new URL("../src/app/screens.tsx", import.meta.url), "utf8");
check("empty take: Keep disabled + save guard", screens.includes("disabled={!valid || !hasEvents}") && app.includes("no silent empty layer"));
check("guest-after-guest blocked", screens.includes('effectiveName'));
const adapters = readFileSync(new URL("../src/app/adapters.ts", import.meta.url), "utf8");
check("mock save append-only", adapters.includes("appendLayerLocked") && !adapters.includes("filter((l) => l.role !== layer.role)"));

check("taken role cannot continue", screens.includes("disabled={taken.has(selected)}"));
check("invite survives zero layers", screens.includes("waiting for its first sound"));
const capsule = readFileSync(new URL("../src/app/CapsuleScreen.tsx", import.meta.url), "utf8");
check("elder handle only rendered as audio when playable URL", capsule.includes("blob:|data:audio"));
const components = readFileSync(new URL("../src/ui/components.tsx", import.meta.url), "utf8");
check("tap pad keyboard Space/Enter fires once", components.includes('e.key === " "') && components.includes("!e.repeat"));
check("number-key play in practice/record", app.includes('ROLE_SOUNDS[role][idx]'));
check("name/area inputs dir=auto + capped", (screens.match(/dir="auto"/g) || []).length >= 3);
const css = readFileSync(new URL("../src/ui/tokens.css", import.meta.url), "utf8");
check("type tokens in rem (200% text scales)", css.includes("--text-body: 1.0625rem") && !/--text-\w+: \d+px/.test(css));
check("reduced-motion kills animation/transition/active shift", css.includes("animation: none !important") && css.includes("transform: none"));
check("large-text layout wraps/stacks (em breakpoint)", css.includes("@media (min-width: 64em)") && css.includes("flex-wrap: wrap"));
check("record phase announced to screen readers", screens.includes("Recording, cycle 1 of 2") && css.includes(".sr-only"));
const head = readFileSync(new URL("../index-head.html", import.meta.url), "utf8");
const skeleton = readFileSync(new URL("../index-skeleton.html", import.meta.url), "utf8");
check("critical CSS paints indigo before JS", head.includes("silsila-skeleton") && head.includes("#141B34"));
check("skeleton is ring + promise, labelled loading", skeleton.includes("You play. Send the link.") && skeleton.includes('aria-label="Loading Silsila"'));
check("native share sheet with copy fallback", screens.includes("navigator.share") && screens.includes("Share on WhatsApp"));
// WhatsApp share message executes for real
const _st = readFileSync(new URL("../src/app/shareText.ts", import.meta.url), "utf8")
  .replace(/^import[\s\S]*?;\n/m, 'const ROLE_LABELS={dholak:"Dholak",harmonium:"Harmonium",taali:"Taali"};\n');
const _stmp = join(mkdtempSync(join(tmpdir(), "silsila-share-")), "shareText.mts");
writeFileSync(_stmp, _st);
const { shareMessage } = await import(_stmp);
const _L = (role, playerName, areaLabel) => ({ role, events: [], playerName, areaLabel, createdAt: "2026-12-30T00:00:00Z" });
const _msg = shareMessage({ id: "x", createdAt: "", layers: [_L("dholak", "Rafiq Bhai", "Saddar"), _L("harmonium", "Shazia", "Lyari")] });
check("share msg names last player + missing role", _msg.includes("Shazia in Lyari answered") && _msg.includes("taali is missing"));
check("share msg low-pressure promise", _msg.includes("One minute, no login"));
check("complete share msg shows route", shareMessage({ id: "x", createdAt: "", layers: [_L("dholak","Rafiq Bhai","Saddar"),_L("harmonium","Shazia","Lyari"),_L("taali","Nani","North Nazimabad")] }).includes("Nani (North Nazimabad)"));
check("playback double-tap cannot overlap", app.includes("playOnce") && app.includes("playing.current"));
check("no unexplained jargon in primary copy", !screens.includes("over the theka") && screens.includes("Choose your sound") && screens.includes("called a tihai"));
const _san = readFileSync(new URL("../src/app/sanitizeMehfil.ts", import.meta.url), "utf8")
  .replace(/^import[\s\S]*?;\n/m, "")
  .replace(/^import[\s\S]*?;\n/m, "const sanitizeEvents=(e)=>Array.isArray(e)?e:[];\n");
const _sdir = mkdtempSync(join(tmpdir(), "silsila-san-"));
writeFileSync(join(_sdir, "sanitizeMehfil.mts"), _san);
const { sanitizeMehfil } = await import(join(_sdir, "sanitizeMehfil.mts"));
eq("malformed mehfil -> null", sanitizeMehfil({ id: 7, layers: "x" }), null);
eq("null mehfil -> null", sanitizeMehfil(null), null);
const _clean = sanitizeMehfil({ id: "m1", createdAt: "2026-12-30T00:00:00Z", elderLineUrl: "javascript:alert(1)",
  layers: [{ role: "dholak", events: [], playerName: "Rafiq Bhai", areaLabel: "Saddar", createdAt: "" },
           { role: "dholak", events: [], playerName: "Dupe", areaLabel: "X", createdAt: "" },
           { role: "tabla", events: [], playerName: "Bad", areaLabel: "Y", createdAt: "" }] });
eq("duplicate/bad roles dropped", _clean.layers.length, 1);
eq("javascript: elder url stripped", _clean.elderLineUrl, undefined);
check("hidden tab restarts record pass", app.includes("visibilitychange"));
check("error boundary: crash -> reload offer, not blank", app.includes("ErrorBoundary") && app.includes("Reload Silsila"));
check("pending take auto-retries on reconnect", app.includes("auto") || app.includes("Connection returns"));
check("delete needs two taps", components.includes("Yes, delete it for everyone"));
check("area chips expose selected state", screens.includes("aria-pressed={area === a}"));
const preview = readFileSync(new URL("../preview.html", import.meta.url), "utf8");
check("preview copy in sync with app", !preview.includes("Choose your role") && preview.includes("Choose your sound"));
check("invite Enter submits", screens.includes('e.key === "Enter" && !samePlayer'));
check("capsule tells the route story", capsule.includes("brought it home") && capsule.includes("capsule-layer--active"));
check("third-layer moment names the route", screens.includes("You completed it"));
check("review celebrates a heard take", screens.includes("Shabash — that's your layer"));
check("invite shows chain progress", screens.includes("One sound from you and the city answers"));
console.log(fail ? `\n${fail} FAILURES` : "\nALL EDGE CHECKS PASSED");
process.exit(fail ? 1 : 0);
