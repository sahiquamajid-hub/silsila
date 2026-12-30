// Silsila — adaptive degradation (Worker 2, src/input)
// Deterministic state machine over FPS / inference-time budget. Degrades
// gracefully under load, recovers when budget returns. Data/hooks for
// Worker 1; this module renders nothing and touches no camera itself.

export type DegradationLevel = "full" | "reduced" | "minimal" | "tap-suggested";

export interface DegradationState {
  level: DegradationLevel;
  /** Suggested camera width request for Worker 1 to apply. */
  cameraWidth: number;
  /** Whether debug overlay work should run. */
  debugOverlay: boolean;
  /** Offer Tap as equal path (always available; emphasized here). */
  suggestTap: boolean;
  fpsEma: number | null;
  inferenceEmaMs: number | null;
}

const LEVEL_ORDER: DegradationLevel[] = [
  "full",
  "reduced",
  "minimal",
  "tap-suggested",
];

const LEVEL_CONFIG: Record<
  DegradationLevel,
  { cameraWidth: number; debugOverlay: boolean; suggestTap: boolean }
> = {
  full: { cameraWidth: 640, debugOverlay: true, suggestTap: false },
  reduced: { cameraWidth: 480, debugOverlay: false, suggestTap: false },
  minimal: { cameraWidth: 320, debugOverlay: false, suggestTap: false },
  "tap-suggested": { cameraWidth: 320, debugOverlay: false, suggestTap: true },
};

/**
 * Thresholds: degrade when fps EMA < 20 or inference EMA > 40 ms;
 * recover only when fps EMA > 27 and inference EMA < 25 ms (hysteresis,
 * so the level does not flap). One level step per evaluation window.
 */
export class AdaptiveDegradation {
  private levelIndex = 0;
  private fpsEma: number | null = null;
  private inferenceEmaMs: number | null = null;
  private samplesSinceChange = 0;

  /** Feed one frame's metrics; returns current state. */
  observe(fps: number, inferenceMs: number): DegradationState {
    const alpha = 0.1;
    this.fpsEma =
      this.fpsEma === null ? fps : this.fpsEma + alpha * (fps - this.fpsEma);
    this.inferenceEmaMs =
      this.inferenceEmaMs === null
        ? inferenceMs
        : this.inferenceEmaMs + alpha * (inferenceMs - this.inferenceEmaMs);
    this.samplesSinceChange++;

    // Require a short dwell between level changes (anti-flap).
    if (this.samplesSinceChange >= 30) {
      const overloaded = this.fpsEma < 20 || this.inferenceEmaMs > 40;
      const recovered = this.fpsEma > 27 && this.inferenceEmaMs < 25;
      if (overloaded && this.levelIndex < LEVEL_ORDER.length - 1) {
        this.levelIndex++;
        this.samplesSinceChange = 0;
      } else if (recovered && this.levelIndex > 0) {
        this.levelIndex--;
        this.samplesSinceChange = 0;
      }
    }
    return this.state;
  }

  get state(): DegradationState {
    const level = LEVEL_ORDER[this.levelIndex];
    return {
      level,
      ...LEVEL_CONFIG[level],
      fpsEma: this.fpsEma,
      inferenceEmaMs: this.inferenceEmaMs,
    };
  }

  reset(): void {
    this.levelIndex = 0;
    this.fpsEma = null;
    this.inferenceEmaMs = null;
    this.samplesSinceChange = 0;
  }
}
