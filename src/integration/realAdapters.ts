/**
 * Head integration adapters: Worker 1 UI <-> Worker 2 audio/input <-> Worker 3 data.
 * Local mode uses Worker 3's mock client (localStorage-persisted). Cloud mode
 * swaps createMockSilsilaClient for createSilsilaClient after AWS activation.
 * Camera frames never leave the device; no exact location is ever sent.
 */
import type { AudioAdapter, DataAdapter, SilsilaAdapters } from "../app/adapters";
import { exampleMehfil } from "../app/mockData";
import type { Layer, LayerEvent, Mehfil, Role, Sound } from "../app/types-proposed";
import { MS_PER_MATRA } from "../app/types-proposed";
import { AudioEngine } from "../audio/engine";
import { getCameraStream } from "../input/cameraInput";
import { createMockSilsilaClient } from "../data/mock";
import { EXAMPLE_MEHFIL_ID } from "../data/example";
import type { Mehfil as DataMehfil } from "../data/types";

const engine = new AudioEngine();
/** Worker 2 engine uses capitalized bols (Dha/Sa); stored/UI sounds are lowercase. */
const toEngineEvents = (events: LayerEvent[]) =>
  events.map((e) => ({ ...e, sound: (e.sound === "taali" ? "taali" : e.sound.charAt(0).toUpperCase() + e.sound.slice(1)) as never })); // warm variant is its shipped default
let captured: LayerEvent[] = [];
let takeStartMs = 0;
let recording = false;

function quantize(rawMs: number): { t_ms: number; raw_offset_ms: number } {
  const half = MS_PER_MATRA / 2;
  const t = Math.round(rawMs / half) * half;
  return { t_ms: Math.round(t), raw_offset_ms: Math.round(rawMs - t) };
}

const audio: AudioAdapter = {
  startTheka(onMatra) {
    captured = [];
    recording = true;
    takeStartMs = performance.now() + MS_PER_MATRA * 4; // after 4-beat count-in
    let m = 0;
    onMatra(0);
    void engine.ensureRunning().then(() => engine.startPlayback([])).catch(() => {});
    const id = window.setInterval(() => { m = (m + 1) % 8; onMatra(m); }, MS_PER_MATRA);
    return () => { window.clearInterval(id); engine.stopClock(); recording = false; };
  },
  async playLayers(mehfil) {
    await engine.ensureRunning();
    engine.startPlayback(mehfil.layers.map((l) => toEngineEvents(l.events)));
    await new Promise((r) => setTimeout(r, MS_PER_MATRA * 16));
    engine.stopClock();
  },
  async playLayerOverTheka(layer) {
    await engine.ensureRunning();
    engine.startPlayback([toEngineEvents(layer.events)]);
    await new Promise((r) => setTimeout(r, MS_PER_MATRA * 16));
    engine.stopClock();
  },
  async playRoute(mehfil, onStop) {
    await engine.ensureRunning();
    for (let i = 0; i < mehfil.layers.length; i++) {
      onStop(i);
      engine.startPlayback(mehfil.layers.slice(0, i + 1).map((l) => toEngineEvents(l.events)));
      await new Promise((r) => setTimeout(r, MS_PER_MATRA * 8));
    }
    engine.stopClock();
  },
  async playTihai() {
    await engine.ensureRunning();
    const seq = ["dha", "ge", "na", "dha", "ge", "na", "dha", "ge", "na"] as const;
    for (const s of seq) {
      engine.playLive({ role: "dholak", sound: s === "dha" ? "Dha" : s === "ge" ? "Ge" : "Na", capturedAtMs: performance.now(), velocity: 0.95 } as never);
      await new Promise((r) => setTimeout(r, MS_PER_MATRA));
    }
    engine.playLive({ role: "dholak", sound: "Dha", capturedAtMs: performance.now(), velocity: 1 } as never); // ninth hit lands on sam
  },
  playSound(role: Role, sound: string) {
    void engine.ensureRunning().catch(() => {});
    const cap = sound.charAt(0).toUpperCase() + sound.slice(1);
    engine.playLive({ role, sound: role === "taali" ? "taali" : cap, capturedAtMs: performance.now(), velocity: 0.9 } as never);
    if (recording) {
      const raw = performance.now() - takeStartMs;
      if (raw >= 0 && raw <= MS_PER_MATRA * 16) {
        captured.push({ ...quantize(raw), role, sound: sound as Sound });
      }
    }
  },
  async requestCamera() {
    try {
      const stream = await getCameraStream((c) => navigator.mediaDevices.getUserMedia(c));
      stream.getTracks().forEach((t) => t.stop()); // frames stay on device; Tap remains equal path
      return "granted";
    } catch (e) {
      const name = (e as { name?: string })?.name ?? "";
      return name === "NotAllowedError" ? "denied" : "unavailable";
    }
  },
  async recordElderLine() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => chunks.push(e.data);
    const done = new Promise<string>((resolve, reject) => {
      rec.onstop = () => { stream.getTracks().forEach((t) => t.stop()); resolve(URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }))); };
      rec.onerror = () => reject(new Error("elder recording failed"));
    });
    rec.start();
    window.setTimeout(() => { if (rec.state !== "inactive") rec.stop(); }, 5000);
    return done;
  },
  capturedEvents() { return [...captured]; },
};

// ---- Data: Worker 3 mock client mapped to Worker 1 types ----
const client = createMockSilsilaClient();
const versions = new Map<string, number>();
let pendingCreate = false;

function toUi(m: DataMehfil): Mehfil {
  versions.set(m.id, m.version);
  return {
    id: m.id, isExample: m.isExample, createdAt: m.createdAt,
    elderLineUrl: localStorage.getItem(`silsila.elder.${m.id}`) ?? undefined,
    layers: m.layers.map((l) => ({
      role: l.role, playerName: l.playerName, areaLabel: l.areaLabel, createdAt: l.createdAt,
      events: l.events.map((e) => ({ ...e, sound: e.sound as Sound })),
    })),
  };
}
function unwrap(r: DataMehfil | { ok: false; error: string; message?: string }): Mehfil {
  if (!r.ok) throw new Error(r.message ?? r.error);
  return toUi(r);
}

const data: DataAdapter = {
  async loadMehfil(id) {
    if (id === "example") return exampleMehfil; // 2-layer invite story: Saddar -> Lyari -> you
    const r = await client.getMehfil(id === EXAMPLE_MEHFIL_ID ? id : id);
    if (!r.ok) return r.error === "NOT_FOUND" ? null : (() => { throw new Error(r.message ?? r.error); })();
    return toUi(r);
  },
  async createMehfil() {
    pendingCreate = true; // Worker 3 creates with first layer; UI asks role first
    return { id: "local-pending", layers: [], createdAt: new Date().toISOString() };
  },
  async saveLayer(mehfilId, layer: Layer, idempotencyKey) {
    const input = { role: layer.role, playerName: layer.playerName, areaLabel: layer.areaLabel, events: layer.events };
    if (pendingCreate || mehfilId === "local-pending" || mehfilId === "example") {
      pendingCreate = false;
      // Example is non-destructive: saving against it starts your own mehfil.
      // For the example invite, seed the two example layers first via create+add.
      if (mehfilId === "example") {
        const [first, second] = exampleMehfil.layers;
        const created = unwrap(await client.createMehfil({ role: first.role, playerName: first.playerName, areaLabel: first.areaLabel, events: first.events }));
        const withSecond = unwrap(await client.addLayer(created.id, versions.get(created.id) ?? 1,
          { role: second.role, playerName: second.playerName, areaLabel: second.areaLabel, events: second.events }, `seed-${created.id}`));
        return unwrap(await client.addLayer(withSecond.id, versions.get(withSecond.id) ?? 2, input, idempotencyKey));
      }
      return unwrap(await client.createMehfil(input));
    }
    return unwrap(await client.addLayer(mehfilId, versions.get(mehfilId) ?? 1, input, idempotencyKey));
  },
  async saveElderLine(mehfilId, audioHandle) {
    // Worker 3 client accepts elder audio only at create; locally persist handle.
    // Cloud integration must add elder-after-create RPC (noted in report).
    localStorage.setItem(`silsila.elder.${mehfilId}`, audioHandle);
    const current = await data.loadMehfil(mehfilId);
    return { ...(current ?? { id: mehfilId, layers: [], createdAt: new Date().toISOString() }), elderLineUrl: audioHandle };
  },
  async deleteMehfil(mehfilId) {
    const r = await client.deleteMehfil(mehfilId);
    if (!r.ok && r.error !== "NOT_FOUND") throw new Error(r.message ?? r.error);
  },
  shareUrl(mehfilId) { return `${window.location.origin}/mehfil/${mehfilId}`; },
};

export const realAdapters: SilsilaAdapters = { audio, data };
