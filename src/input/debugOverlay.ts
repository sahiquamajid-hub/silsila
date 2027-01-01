// Silsila — debug overlay + event log (Worker 2, src/input)
// Dev/gate-testing only. Draws landmarks, hand state, velocity, zone, FPS
// and a live event log so gate testing produces evidence. The overlay is
// drawn locally over the player's own preview; nothing is recorded/uploaded.

import { HAND_CONNECTIONS } from "./landmarks.ts";
import type { DetectedHand } from "./landmarks.ts";
import type { GestureDebugState } from "./gestureEngine.ts";
import type { GestureEvent } from "./types.ts";

export interface LoggedEvent {
  event: GestureEvent;
  /** ms since log start, for the gate-test sheet. */
  atMs: number;
}

export class EventLog {
  private entries: LoggedEvent[] = [];
  private startedAtMs: number | null = null;
  private capacity: number;

  constructor(capacity = 200) {
    this.capacity = capacity;
  }

  record(event: GestureEvent): void {
    if (this.startedAtMs === null) this.startedAtMs = event.capturedAtMs;
    this.entries.push({ event, atMs: event.capturedAtMs - this.startedAtMs });
    if (this.entries.length > this.capacity) this.entries.shift();
  }

  all(): readonly LoggedEvent[] {
    return this.entries;
  }

  /** Plain-text lines for pasting into the measurement checklist. */
  toText(): string {
    return this.entries
      .map(
        (e) =>
          `${e.atMs.toFixed(0).padStart(6)} ms  ${e.event.role.padEnd(9)} ${e.event.sound.padEnd(5)} ${e.event.source}`,
      )
      .join("\n");
  }

  clear(): void {
    this.entries = [];
    this.startedAtMs = null;
  }
}

/** Rolling FPS from frame timestamps. */
export class FpsMeter {
  private timestamps: number[] = [];
  push(timestampMs: number): number {
    this.timestamps.push(timestampMs);
    while (
      this.timestamps.length > 2 &&
      timestampMs - this.timestamps[0] > 1000
    ) {
      this.timestamps.shift();
    }
    if (this.timestamps.length < 2) return 0;
    const span = timestampMs - this.timestamps[0];
    return span === 0 ? 0 : ((this.timestamps.length - 1) / span) * 1000;
  }
}

export function formatDebugState(
  state: GestureDebugState,
  fps: number,
  inferenceMs: number | null,
): string[] {
  const hand = (side: "left" | "right"): string => {
    const h = state.hands[side];
    if (!h.present) return `${side}: —`;
    return (
      `${side}: y=${h.palmY?.toFixed(2)} v=${h.velocityHLps?.toFixed(2)} HL/s ` +
      `pinch=${h.pinchRatio?.toFixed(2)} strike=${h.strikeArmed ? "armed" : "—"} ` +
      `pinchArm=${h.pinchArmed ? "armed" : "—"}`
    );
  };
  return [
    `role=${state.activeRole} harmoniumTrigger=${state.harmoniumTrigger} fps=${fps.toFixed(0)}` +
      (inferenceMs === null ? "" : ` inference=${inferenceMs.toFixed(1)}ms`),
    hand("right"),
    hand("left"),
    `zone=${state.harmoniumZone ?? "—"} handsDist=${state.handsDistanceRatio?.toFixed(2) ?? "—"} hint=${state.hint ?? "—"}`,
    `last=${state.lastEvent ? `${state.lastEvent.sound} @${state.lastEvent.capturedAtMs.toFixed(0)}` : "—"}`,
  ];
}

/**
 * Draw skeleton + state text onto a canvas sized to the video preview.
 * `mirror` must match the preview transform so skeleton tracks the hands.
 */
export function drawDebugOverlay(
  ctx: CanvasRenderingContext2D,
  hands: readonly DetectedHand[],
  state: GestureDebugState,
  fps: number,
  inferenceMs: number | null,
  mirror = true,
): void {
  const { width, height } = ctx.canvas;
  ctx.clearRect(0, 0, width, height);
  const px = (x: number) => (mirror ? 1 - x : x) * width;
  const py = (y: number) => y * height;

  // Harmonium zones (only meaningful in harmonium role, drawn always in
  // debug so testers can see boundaries while switching roles).
  if (state.activeRole === "harmonium") {
    ctx.save();
    ctx.font = "14px system-ui, sans-serif";
    const zones: [string, number, number][] = [
      ["Pa", 0, 0.35],
      ["Ga", 0.35, 0.5],
      ["Re", 0.5, 0.65],
      ["Sa", 0.65, 1],
    ];
    for (const [label, top, bottom] of zones) {
      const active = state.harmoniumZone === label;
      ctx.fillStyle = active ? "rgba(255,190,60,0.25)" : "rgba(255,255,255,0.05)";
      ctx.fillRect(0, top * height, width, (bottom - top) * height);
      ctx.fillStyle = "#fff";
      ctx.fillText(label, 8, top * height + 18);
    }
    ctx.restore();
  }

  for (const hand of hands) {
    ctx.save();
    ctx.strokeStyle = hand.side === "right" ? "#ffb03c" : "#3cc8ff";
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineWidth = 2;
    for (const [a, b] of HAND_CONNECTIONS) {
      const la = hand.landmarks[a];
      const lb = hand.landmarks[b];
      if (!la || !lb) continue;
      ctx.beginPath();
      ctx.moveTo(px(la.x), py(la.y));
      ctx.lineTo(px(lb.x), py(lb.y));
      ctx.stroke();
    }
    for (const lm of hand.landmarks) {
      ctx.beginPath();
      ctx.arc(px(lm.x), py(lm.y), 3, 0, Math.PI * 2);
      ctx.fill();
    }
    const wrist = hand.landmarks[0];
    if (wrist) {
      ctx.font = "bold 16px system-ui, sans-serif";
      ctx.fillText(hand.side === "right" ? "R" : "L", px(wrist.x) + 6, py(wrist.y));
    }
    ctx.restore();
  }

  ctx.save();
  ctx.font = "13px ui-monospace, monospace";
  const lines = formatDebugState(state, fps, inferenceMs);
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(0, height - lines.length * 18 - 10, width, lines.length * 18 + 10);
  ctx.fillStyle = "#e8ffe8";
  lines.forEach((line, i) => {
    ctx.fillText(line, 8, height - (lines.length - i) * 18 + 4);
  });
  ctx.restore();
}
