// Silsila — Tap input (Worker 2, src/input)
// Tap is an equal path, not a fallback: pads and keys emit exactly the same
// GestureEvents as the camera path, so quantizer/recorder/playback cannot
// tell the difference.

import { roleForSound } from "./types.ts";
import type { GestureEvent, Sound } from "./types.ts";

export type GestureListener = (event: GestureEvent) => void;

/** Pad identifiers a UI can render. Order is suggested left-to-right layout. */
export const TAP_PADS: readonly Sound[] = [
  "Ge", "Dha", "Na", // dholak: left hand, both, right pinch — mirrored on screen
  "Sa", "Re", "Ga", "Pa", // harmonium low -> high (Head's ruling: Sa = C4)
  "taali",
];

/**
 * Keyboard map for desktop testing and accessibility.
 * Home-row friendly: F/G/H dholak, A/S/D/F harmonium would collide, so
 * harmonium sits on the number row, taali on space.
 */
export const KEY_TO_SOUND: Readonly<Record<string, Sound>> = {
  f: "Ge",
  g: "Dha",
  h: "Na",
  "1": "Sa",
  "2": "Re",
  "3": "Ga",
  "4": "Pa",
  " ": "taali",
};

export interface TapInputOptions {
  /** Injectable clock for tests. Defaults to performance.now. */
  now?: () => number;
  /** Refractory per sound, ms. Legit repeats are >=333 ms apart (half matra). */
  refractoryMs?: number;
}

export class TapInput {
  private listeners = new Set<GestureListener>();
  private lastFiredAt = new Map<Sound, number>();
  private now: () => number;
  private refractoryMs: number;

  constructor(options: TapInputOptions = {}) {
    this.now = options.now ?? (() => performance.now());
    this.refractoryMs = options.refractoryMs ?? 150;
  }

  onGesture(listener: GestureListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Fire a pad. `atMs` should be the DOM event's timeStamp when available —
   * that is when the finger landed, not when JS got around to handling it.
   * Returns the emitted event, or null if swallowed by the refractory.
   */
  tap(sound: Sound, atMs?: number, velocity = 0.85): GestureEvent | null {
    const capturedAtMs = atMs ?? this.now();
    const last = this.lastFiredAt.get(sound);
    if (last !== undefined && capturedAtMs - last < this.refractoryMs) return null;
    this.lastFiredAt.set(sound, capturedAtMs);
    const event: GestureEvent = {
      role: roleForSound(sound),
      sound,
      capturedAtMs,
      source: "tap",
      velocity,
    };
    for (const listener of this.listeners) listener(event);
    return event;
  }

  /** Returns true if the key was a mapped pad (caller may preventDefault). */
  handleKey(key: string, atMs?: number, repeat = false): boolean {
    if (repeat) return false; // held key must not machine-gun notes
    const sound = KEY_TO_SOUND[key.toLowerCase()];
    if (!sound) return false;
    this.tap(sound, atMs);
    return true;
  }

  /**
   * Attach to a pad element. Uses pointerdown (not click) for low latency.
   * Returns a detach function. UI rendering itself is not Worker 2's folder;
   * this only wires events.
   */
  attachPad(element: HTMLElement, sound: Sound): () => void {
    const handler = (e: PointerEvent) => {
      e.preventDefault();
      // Pointer pressure where available (stylus/some touch), else default.
      const velocity = e.pressure > 0 ? Math.min(1, 0.4 + e.pressure * 0.6) : 0.85;
      this.tap(sound, e.timeStamp, velocity);
    };
    element.addEventListener("pointerdown", handler);
    return () => element.removeEventListener("pointerdown", handler);
  }

  attachKeyboard(target: Window = window): () => void {
    const handler = (e: KeyboardEvent) => {
      // Don't steal keys while the player types their name / area label.
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (this.handleKey(e.key, e.timeStamp, e.repeat)) e.preventDefault();
    };
    target.addEventListener("keydown", handler);
    return () => target.removeEventListener("keydown", handler);
  }
}
