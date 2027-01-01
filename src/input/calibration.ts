// Silsila — calibration + light check (Worker 2, src/input)
// Target: under 20 seconds inside the 60-second first-play budget.
// Steps: frame check -> raise right -> raise left -> practice strikes.
// Calibration fixes the two things the model cannot be trusted on:
// mirrored handedness labels, and a personal strike-speed threshold.

import { handScale, isUsableHand, palmCenter } from "./landmarks.ts";
import type { HandFrame, HandSide } from "./landmarks.ts";
import { DEFAULT_GESTURE_CONFIG } from "./gestureEngine.ts";
import type { GestureConfig } from "./gestureEngine.ts";

export interface CalibrationProfile {
  /** True if MediaPipe handedness must be swapped for this camera/mirror. */
  swapHandedness: boolean;
  handScaleBaseline: number;
  /** Gesture config patch derived from calibration. */
  configPatch: Partial<GestureConfig>;
}

export type CalibrationStep =
  | "frame-check"
  | "raise-right"
  | "raise-left"
  | "practice-strikes"
  | "done";

export interface CalibrationProgress {
  step: CalibrationStep;
  /** Plain-language instruction for the coach UI. */
  instruction: string;
  profile: CalibrationProfile | null;
  /** True when stuck on one step >15 s: UI should offer skip / Tap. */
  stuck: boolean;
  stepAgeMs: number;
}

export const CALIBRATION_STUCK_MS = 15000;

const INSTRUCTIONS: Record<CalibrationStep, string> = {
  "frame-check": "Show both hands inside the frame",
  "raise-right": "Raise your right hand",
  "raise-left": "Now raise your left hand",
  "practice-strikes": "Give the air a few good strikes, like a dholak",
  done: "You're set — let's play",
};

/**
 * Decide handedness swap: the player was asked to raise `askedSide`; the
 * raised hand (highest palm, smallest y) carried model label `detectedLabel`.
 * If they disagree, labels are mirrored for this setup and must be swapped.
 */
export function determineSwapHandedness(
  askedSide: HandSide,
  detectedLabel: HandSide,
): boolean {
  return askedSide !== detectedLabel;
}

/**
 * Personal strike threshold from demonstrated peak velocities:
 * 45% of their median peak, clamped so a timid or wild calibration
 * can't produce an unusable threshold.
 */
export function suggestStrikeThreshold(peakVelocitiesHLps: readonly number[]): number {
  if (peakVelocitiesHLps.length === 0)
    return DEFAULT_GESTURE_CONFIG.strikeVelocityThreshold;
  const sorted = [...peakVelocitiesHLps].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  return Math.min(2.6, Math.max(0.9, median * 0.45));
}

/**
 * Mean luminance 0..255 from RGBA pixels, sampled sparsely.
 * Computed on-device from a tiny canvas; no frame is stored or sent.
 */
export function estimateLuminance(
  data: Uint8ClampedArray,
  sampleStride = 16,
): number {
  let sum = 0;
  let count = 0;
  for (let i = 0; i + 2 < data.length; i += 4 * sampleStride) {
    sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    count++;
  }
  return count === 0 ? 0 : sum / count;
}

export function isLowLight(luminance: number): boolean {
  return luminance < 60;
}

/**
 * Low-light state with hysteresis (Build 7 supplement): luminance flicker
 * around a single threshold must not strobe the "more light" hint.
 * Enters low-light below 50, exits above 75; between, state holds.
 */
export class LowLightMonitor {
  private low = false;
  update(luminance: number | null): boolean {
    if (luminance === null) return this.low;
    if (!this.low && luminance < 50) this.low = true;
    else if (this.low && luminance > 75) this.low = false;
    return this.low;
  }
  get isLow(): boolean {
    return this.low;
  }
  reset(): void {
    this.low = false;
  }
}

export class CalibrationSession {
  private step: CalibrationStep = "frame-check";
  private swapVotes: boolean[] = [];
  private scaleSamples: number[] = [];
  private strikePeaks: number[] = [];
  private lastPalmY: Partial<Record<HandSide, number>> = {};
  private lastTimestampMs: number | null = null;
  private currentPeak = 0;
  private profile: CalibrationProfile | null = null;
  private stepStartedAtMs: number | null = null;
  private lastFrameAtMs: number | null = null;

  get progress(): CalibrationProgress {
    const stepAgeMs =
      this.stepStartedAtMs === null || this.lastFrameAtMs === null
        ? 0
        : Math.max(0, this.lastFrameAtMs - this.stepStartedAtMs);
    return {
      step: this.step,
      instruction: INSTRUCTIONS[this.step],
      profile: this.profile,
      stuck: this.step !== "done" && stepAgeMs > CALIBRATION_STUCK_MS,
      stepAgeMs,
    };
  }

  private setStep(step: CalibrationStep, atMs: number): void {
    this.step = step;
    this.stepStartedAtMs = atMs;
  }

  /** Feed frames; returns progress after this frame. UI renders instruction. */
  observe(frame: HandFrame): CalibrationProgress {
    this.lastFrameAtMs = frame.timestampMs;
    if (this.stepStartedAtMs === null)
      this.stepStartedAtMs = frame.timestampMs;
    const hands = frame.hands.filter(isUsableHand);
    switch (this.step) {
      case "frame-check": {
        if (hands.length >= 2) {
          for (const h of hands) this.scaleSamples.push(handScale(h.landmarks));
          this.setStep("raise-right", frame.timestampMs);
        }
        break;
      }
      case "raise-right":
      case "raise-left": {
        const asked: HandSide = this.step === "raise-right" ? "right" : "left";
        if (hands.length >= 1) {
          // The raised hand is the highest palm on screen.
          const raised = [...hands].sort(
            (a, b) => palmCenter(a.landmarks).y - palmCenter(b.landmarks).y,
          )[0];
          const other = hands.find((h) => h !== raised);
          const clearlyRaised =
            !other ||
            palmCenter(other.landmarks).y - palmCenter(raised.landmarks).y > 0.12;
          if (clearlyRaised) {
            this.swapVotes.push(determineSwapHandedness(asked, raised.side));
            this.setStep(
              asked === "right" ? "raise-left" : "practice-strikes",
              frame.timestampMs,
            );
            this.lastTimestampMs = null;
            this.lastPalmY = {};
          }
        }
        break;
      }
      case "practice-strikes": {
        const dtSec =
          this.lastTimestampMs === null
            ? null
            : Math.max(0.001, (frame.timestampMs - this.lastTimestampMs) / 1000);
        for (const hand of hands) {
          const palmY = palmCenter(hand.landmarks).y;
          const prev = this.lastPalmY[hand.side];
          if (prev !== undefined && dtSec !== null) {
            const velocity =
              (palmY - prev) / handScale(hand.landmarks) / dtSec;
            if (velocity > this.currentPeak) this.currentPeak = velocity;
            // A strike peak ends when motion reverses upward.
            if (velocity < 0 && this.currentPeak > 0.8) {
              this.strikePeaks.push(this.currentPeak);
              this.currentPeak = 0;
            }
          }
          this.lastPalmY[hand.side] = palmY;
        }
        this.lastTimestampMs = frame.timestampMs;
        if (this.strikePeaks.length >= 3) this.finish();
        break;
      }
      case "done":
        break;
    }
    return this.progress;
  }

  /** UI escape hatch: skip remaining steps with defaults (Tap stays equal). */
  skip(): CalibrationProgress {
    if (this.step !== "done") this.finish();
    return this.progress;
  }

  private finish(): void {
    const swapHandedness =
      this.swapVotes.filter(Boolean).length > this.swapVotes.length / 2;
    const handScaleBaseline =
      this.scaleSamples.length === 0
        ? 0.15
        : this.scaleSamples.reduce((a, b) => a + b, 0) / this.scaleSamples.length;
    this.profile = {
      swapHandedness,
      handScaleBaseline,
      configPatch: {
        strikeVelocityThreshold: suggestStrikeThreshold(this.strikePeaks),
      },
    };
    this.step = "done";
  }
}
