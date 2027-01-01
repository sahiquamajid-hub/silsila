import { completeMehfil, exampleMehfil } from "./mockData";
import type { Layer, LayerEvent, Mehfil, Role } from "./types-proposed";
import { appendLayerLocked } from "./capture";

/**
 * Adapter boundary — Worker 1 v3.
 * Worker 2 (gesture/audio) implements AudioAdapter.
 * Worker 3 (backend) implements DataAdapter.
 * Screens/App depend only on these interfaces; mock fallbacks below keep
 * the preview and local dev running standalone with no dead ends.
 * No Amplify APIs are referenced here — Worker 3 owns that mapping.
 */

export interface AudioAdapter {
  /** Start theka + Coach clock at 90 BPM. Calls onMatra(0–7) each matra. Returns stop fn. */
  startTheka(onMatra: (matra: number) => void): () => void;
  /** Play locked/existing layers over the theka. Resolves when done. */
  playLayers(mehfil: Mehfil): Promise<void>;
  /** Play one layer over the theka (review). */
  playLayerOverTheka(layer: Layer): Promise<void>;
  /** Route playback: calls onStop(index) as each layer enters. */
  playRoute(mehfil: Mehfil, onStop: (index: number) => void): Promise<void>;
  /** Guided tihai: Dha Ge Na x3, ninth hit on sam. */
  playTihai(): Promise<void>;
  /** Immediate sound for a tap/gesture hit. Taali sound name is exactly "taali". */
  playSound(role: Role, sound: string): void;
  /** Request camera for hand tracking. Frames stay on device. */
  requestCamera(): Promise<"granted" | "denied" | "unavailable">;
  /** Record the single elder voice line. Returns an object URL / upload handle. */
  recordElderLine(): Promise<string>;
  /** Gesture/camera events from the last record pass, quantized half-matra, raw kept.
   *  Tap-mode hits are recorded by the UI itself; non-empty adapter events win. */
  capturedEvents(): LayerEvent[];
}

export interface DataAdapter {
  loadMehfil(id: string): Promise<Mehfil | null>; // null = not found / deleted
  createMehfil(): Promise<Mehfil>;
  saveLayer(mehfilId: string, layer: Layer, idempotencyKey?: string): Promise<Mehfil>;
  saveElderLine(mehfilId: string, audioHandle: string): Promise<Mehfil>;
  deleteMehfil(mehfilId: string): Promise<void>;
  shareUrl(mehfilId: string): string;
}

export interface SilsilaAdapters {
  audio: AudioAdapter;
  data: DataAdapter;
}

/** Silent visual mock — timing is a stand-in, audio feel stays UNVERIFIED. */
export const mockAudioAdapter: AudioAdapter = {
  startTheka(onMatra) {
    let m = 0;
    onMatra(0);
    const id = window.setInterval(() => {
      m = (m + 1) % 8;
      onMatra(m);
    }, 60000 / 90);
    return () => window.clearInterval(id);
  },
  async playLayers() {},
  async playLayerOverTheka() {},
  async playRoute(mehfil, onStop) {
    for (let i = 0; i < mehfil.layers.length; i++) {
      onStop(i);
      await new Promise((r) => setTimeout(r, 2667)); // one half-cycle per stop: the route breathes
    }
  },
  async playTihai() {},
  playSound() {},
  async requestCamera() {
    return "unavailable"; // mock: UI falls back to Tap mode gracefully
  },
  async recordElderLine() {
    return "mock-elder-line";
  },
  capturedEvents() {
    return [];
  },
};

const savedKeys = new Set<string>();
let lastSaved: Mehfil | null = null;
export const mockDataAdapter: DataAdapter = {
  async loadMehfil(id) {
    if (id === "example") return exampleMehfil;
    if (id === "mock-complete") return completeMehfil;
    return null;
  },
  async createMehfil() {
    return { id: `mock-${Date.now()}`, layers: [], createdAt: new Date().toISOString() };
  },
  async saveLayer(mehfilId, layer, idempotencyKey) {
    if (idempotencyKey && savedKeys.has(idempotencyKey)) {
      // Retry of an already-saved layer: return current state, no duplicate.
      return mehfilId === "example" ? exampleMehfil : completeMehfil;
    }
    const base = mehfilId === "example" ? exampleMehfil : (lastSaved ?? completeMehfil);
    // Example is non-destructive: saving against it creates a new mehfil.
    // Append-only: earlier layers locked, duplicate role / same player rejected.
    const result: Mehfil = {
      ...base,
      id: mehfilId === "example" ? `mock-${Date.now()}` : mehfilId,
      isExample: false,
      layers: appendLayerLocked(base.layers, layer),
    };
    if (idempotencyKey) savedKeys.add(idempotencyKey);
    lastSaved = result;
    return result;
  },
  async saveElderLine(mehfilId, audioHandle) {
    const base = lastSaved && lastSaved.id === mehfilId ? lastSaved : completeMehfil;
    lastSaved = { ...base, id: mehfilId, elderLineUrl: audioHandle };
    return lastSaved;
  },
  async deleteMehfil() {},
  shareUrl(mehfilId) {
    return `https://silsila.example/mehfil/${mehfilId}`;
  },
};

export const mockAdapters: SilsilaAdapters = { audio: mockAudioAdapter, data: mockDataAdapter };
