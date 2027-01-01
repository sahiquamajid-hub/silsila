import type { AudioAdapter, DataAdapter, SilsilaAdapters } from "./adapters";
import type { Layer, Mehfil } from "./types-proposed";
import { appendLayerLocked } from "./capture";

/**
 * Integration rehearsal fakes — Worker 1 v10.
 * Fake Worker 2 (audio) and Worker 3 (data) adapters implementing
 * INTEGRATION-GUIDE.md exactly, including failure modes, so contract
 * misunderstandings surface before real integration.
 * Dev/rehearsal only — production uses real adapters, preview uses mocks.
 */

export type RehearsalScenario =
  | "happy"
  | "camera-denied"
  | "save-fails-once"
  | "load-timeout"
  | "load-not-found"
  | "elder-fails"
  | "delete-fails";

const example: Mehfil = {
  id: "example",
  isExample: true,
  createdAt: "2026-12-30T00:00:00.000Z",
  layers: [
    { role: "dholak", events: [], playerName: "Rafiq Bhai", areaLabel: "Saddar", createdAt: "2026-12-30T00:00:00.000Z" },
    { role: "harmonium", events: [], playerName: "Shazia", areaLabel: "Lyari", createdAt: "2026-12-30T00:00:00.000Z" },
  ],
};

export function fakeAdapters(scenario: RehearsalScenario): SilsilaAdapters {
  let saveAttempts = 0;
  const savedKeys = new Set<string>();
  let stored: Mehfil = structuredClone(example);

  const audio: AudioAdapter = {
    startTheka(onMatra) {
      let m = 0;
      onMatra(0);
      const id = setInterval(() => onMatra((m = (m + 1) % 8)), 60000 / 90);
      return () => clearInterval(id);
    },
    async playLayers() {},
    async playLayerOverTheka() {},
    async playRoute(mehfil, onStop) {
      mehfil.layers.forEach((_, i) => onStop(i));
    },
    async playTihai() {},
    playSound() {},
    async requestCamera() {
      return scenario === "camera-denied" ? "denied" : "granted";
    },
    async recordElderLine() {
      if (scenario === "elder-fails") throw new Error("microphone unavailable");
      return "fake-elder-line";
    },
    capturedEvents() {
      return [{ t_ms: 0, role: "taali", sound: "taali", raw_offset_ms: 4 }];
    },
  };

  const data: DataAdapter = {
    async loadMehfil(id) {
      if (scenario === "load-timeout") {
        await new Promise((r) => setTimeout(r, 60));
        throw new Error("timeout");
      }
      if (scenario === "load-not-found" || id !== "example") return null;
      return structuredClone(stored);
    },
    async createMehfil() {
      stored = { id: "fake-new", layers: [], createdAt: new Date().toISOString() };
      return structuredClone(stored);
    },
    async saveLayer(mehfilId, layer: Layer, idempotencyKey?: string) {
      saveAttempts++;
      if (scenario === "save-fails-once" && saveAttempts === 1) {
        throw new Error("network offline");
      }
      if (idempotencyKey && savedKeys.has(idempotencyKey)) {
        return structuredClone(stored); // retry: no duplicate
      }
      stored = {
        ...stored,
        id: mehfilId === "example" ? "fake-created" : mehfilId,
        isExample: false,
        layers: appendLayerLocked(stored.layers, layer), // locked earlier layers
      };
      if (idempotencyKey) savedKeys.add(idempotencyKey);
      return structuredClone(stored);
    },
    async saveElderLine(mehfilId, handle) {
      if (scenario === "elder-fails") throw new Error("server error");
      stored = { ...stored, id: mehfilId, elderLineUrl: handle };
      return structuredClone(stored);
    },
    async deleteMehfil() {
      if (scenario === "delete-fails") throw new Error("server error");
    },
    shareUrl: (id) => `https://silsila.example/mehfil/${id}`,
  };

  return { audio, data };
}
