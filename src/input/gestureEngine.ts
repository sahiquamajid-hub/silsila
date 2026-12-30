// Silsila — gesture detectors (Worker 2, src/input)
// Pure state machine: HandFrame in, GestureEvent[] out — the same contract
// Tap emits, so downstream cannot tell camera from Tap. No DOM, no
// MediaPipe import here; cameraInput.ts adapts the model to HandFrames.
// That separation is what lets us unit-test detectors on synthetic frames
// and tune thresholds from gate evidence instead of opinion.
//
// Known risk (brief + Head): pinch-vs-strike confusion on the right hand.
// Designed against it four ways:
//   1. Strike requires an OPEN hand (pinch ratio above release threshold).
//   2. A pinch suppresses right strike for 180 ms afterwards.
//   3. A strike suppresses pinch for 250 ms afterwards, and an
//    actively-closing pinch suppresses strike (Build 7).
//   4. Hysteresis + re-arm on both, so one motion cannot fire both.
// Legit Dha->Na sequences are >=333 ms apart (half-matra grid), so these
// suppression windows never eat a real next hit.

import {
  distance,
  handScale,
  isUsableHand,
  palmCenter,
  pinchRatio,
} from "./landmarks.ts";
import type { DetectedHand, HandFrame, HandSide } from "./landmarks.ts";
import { Ema } from "./smoothing.ts";
import type { GestureEvent, HarmoniumSound, Role } from "./types.ts";

export type HarmoniumTrigger = "dwell" | "pinch";

/** UI-ready options for the harmonium trigger debug toggle (gate decides). */
export const HARMONIUM_TRIGGER_OPTIONS: readonly {
  value: HarmoniumTrigger;
  label: string;
}[] = [
  { value: "dwell", label: "Dwell (hold height) — default" },
  { value: "pinch", label: "Pinch (advanced)" },
];

export interface GestureConfig {
  /** Downward palm velocity to fire a strike, hand-lengths/sec. */
  strikeVelocityThreshold: number;
  /** Velocity below this re-arms a strike. */
  strikeRearmVelocity: number;
  pinchCloseRatio: number;
  pinchOpenRatio: number;
  refractoryMs: number;
  /** Harmonium zone boundaries in normalized y, top..bottom. */
  harmoniumBoundaries: [number, number, number];
  harmoniumHysteresis: number;
  harmoniumDwellMs: number;
  harmoniumTrigger: HarmoniumTrigger; // debug toggle; gate decides
  /** Palm distance in hand-lengths below which hands count as met. */
  taaliMeetRatio: number;
  taaliSeparateRatio: number;
  lostHandHintMs: number;
}

export const DEFAULT_GESTURE_CONFIG: GestureConfig = {
  strikeVelocityThreshold: 1.6,
  strikeRearmVelocity: 0.25,
  pinchCloseRatio: 0.35,
  pinchOpenRatio: 0.55,
  refractoryMs: 220,
  harmoniumBoundaries: [0.35, 0.5, 0.65],
  harmoniumHysteresis: 0.04,
  harmoniumDwellMs: 100,
  harmoniumTrigger: "dwell",
  taaliMeetRatio: 1.0,
  taaliSeparateRatio: 1.7,
  lostHandHintMs: 500,
};

export type GestureHint =
  | "show-both-hands"
  | "show-right-hand"
  | "show-left-hand"
  | "more-light"
  | null;

export interface HandDebugState {
  side: HandSide;
  present: boolean;
  palmY: number | null;
  velocityHLps: number | null; // downward positive, hand-lengths/sec
  pinchRatio: number | null;
  strikeArmed: boolean;
  pinchArmed: boolean;
}

export interface GestureDebugState {
  timestampMs: number;
  activeRole: Role;
  harmoniumTrigger: HarmoniumTrigger;
  hands: Record<HandSide, HandDebugState>;
  harmoniumZone: HarmoniumSound | null;
  handsDistanceRatio: number | null;
  hint: GestureHint;
  lastEvent: GestureEvent | null;
}

interface HandState {
  lastPalmY: number | null;
  lastPalm: { x: number; y: number } | null;
  lastTimestampMs: number | null;
  velocityEma: Ema;
  strikeArmed: boolean;
  pinchArmed: boolean;
  lastStrikeAtMs: number;
  lastPinchAtMs: number;
  lastPinchRatio: number | null;
  lastSeenMs: number;
  debug: HandDebugState;
}

const HARMONIUM_ZONES_TOP_TO_BOTTOM: readonly HarmoniumSound[] = [
  "Pa",
  "Ga",
  "Re",
  "Sa",
];

export class GestureEngine {
  private config: GestureConfig;
  private activeRole: Role = "dholak";
  private hands: Record<HandSide, HandState>;
  private harmoniumZone: HarmoniumSound | null = null;
  private zoneEnteredAtMs: number | null = null;
  private zoneFired = false;
  private taaliArmed = true;
  private lastTaaliAtMs = -Infinity;
  private handsDistanceRatio: number | null = null;
  private lastEvent: GestureEvent | null = null;
  private lowLight = false;

  constructor(config: Partial<GestureConfig> = {}) {
    this.config = { ...DEFAULT_GESTURE_CONFIG, ...config };
    this.hands = {
      left: this.freshHand("left"),
      right: this.freshHand("right"),
    };
  }

  private freshHand(side: HandSide): HandState {
    return {
      lastPalmY: null,
      lastPalm: null,
      lastTimestampMs: null,
      velocityEma: new Ema(0.5),
      strikeArmed: true,
      pinchArmed: true,
      lastStrikeAtMs: -Infinity,
      lastPinchAtMs: -Infinity,
      lastPinchRatio: null,
      lastSeenMs: -Infinity,
      debug: {
        side,
        present: false,
        palmY: null,
        velocityHLps: null,
        pinchRatio: null,
        strikeArmed: true,
        pinchArmed: true,
      },
    };
  }

  setActiveRole(role: Role): void {
    this.activeRole = role;
    this.harmoniumZone = null;
    this.zoneEnteredAtMs = null;
    this.zoneFired = false;
  }

  /** Debug toggle for the gate test: dwell vs pinch harmonium trigger. */
  setHarmoniumTrigger(trigger: HarmoniumTrigger): void {
    this.config.harmoniumTrigger = trigger;
    this.zoneFired = false;
    this.zoneEnteredAtMs = null;
  }

  setConfig(patch: Partial<GestureConfig>): void {
    this.config = { ...this.config, ...patch };
  }

  /** Fed by cameraInput's on-device luminance sample. */
  setLowLight(lowLight: boolean): void {
    this.lowLight = lowLight;
  }

  private emit(
    events: GestureEvent[],
    sound: GestureEvent["sound"],
    timestampMs: number,
    velocity: number,
  ): void {
    const event: GestureEvent = {
      role: this.activeRole,
      sound,
      capturedAtMs: timestampMs,
      source: "camera",
      velocity: Math.min(1, Math.max(0.2, velocity)),
    };
    events.push(event);
    this.lastEvent = event;
  }

  /** Zone for a palm y, with hysteresis around the current zone. */
  private zoneForY(y: number): HarmoniumSound {
    const [b1, b2, b3] = this.config.harmoniumBoundaries;
    const h = this.config.harmoniumHysteresis;
    const current = this.harmoniumZone;
    // Stay in the current zone until y clearly leaves it.
    if (current === "Pa" && y < b1 + h) return "Pa";
    if (current === "Ga" && y >= b1 - h && y < b2 + h) return "Ga";
    if (current === "Re" && y >= b2 - h && y < b3 + h) return "Re";
    if (current === "Sa" && y >= b3 - h) return "Sa";
    if (y < b1) return "Pa";
    if (y < b2) return "Ga";
    if (y < b3) return "Re";
    return "Sa";
  }

  processFrame(frame: HandFrame): GestureEvent[] {
    const events: GestureEvent[] = [];
    const now = frame.timestampMs;
    // Per side, keep tracking the player's hand: closest to the last
    // tracked palm, else the largest (nearest camera). A second person
    // walking through frame must not hijack tracking (Build 25 find:
    // last-hand-wins fired 200 false events / 100 crossings).
    const bySide = new Map<HandSide, DetectedHand>();
    for (const side of ["left", "right"] as const) {
      const candidates = frame.hands.filter(
        (hand) => hand.side === side && isUsableHand(hand),
      );
      if (candidates.length === 0) continue;
      const tracked = this.hands[side].lastPalm;
      const chosen = tracked
        ? candidates.reduce((best, hand) =>
            distance(palmCenter(hand.landmarks), tracked) <
            distance(palmCenter(best.landmarks), tracked)
              ? hand
              : best,
          )
        : candidates.reduce((best, hand) =>
            handScale(hand.landmarks) > handScale(best.landmarks)
              ? hand
              : best,
          );
      bySide.set(side, chosen);
    }

    // Hands-together measure (taali + strike suppression).
    const left = bySide.get("left");
    const right = bySide.get("right");
    if (left && right) {
      const scale =
        (handScale(left.landmarks) + handScale(right.landmarks)) / 2;
      this.handsDistanceRatio =
        scale > 0
          ? distance(palmCenter(left.landmarks), palmCenter(right.landmarks)) /
            scale
          : null;
    } else {
      this.handsDistanceRatio = null;
    }
    const handsTogether =
      this.handsDistanceRatio !== null &&
      this.handsDistanceRatio < this.config.taaliSeparateRatio;

    for (const side of ["left", "right"] as const) {
      const state = this.hands[side];
      const hand = bySide.get(side);
      if (!hand) {
        state.debug.present = false;
        state.lastPalmY = null; // velocity across a tracking gap is fiction
        state.lastPalm = null;
        state.lastTimestampMs = null;
        state.velocityEma.reset();
        // Reappearing already pinched must not fire: require open-then-pinch.
        state.pinchArmed = false;
        state.lastPinchRatio = null;
        if (side === "right") {
          // Dwell must not complete across a tracking gap either.
          this.harmoniumZone = null;
          this.zoneEnteredAtMs = null;
          this.zoneFired = false;
        }
        continue;
      }
      state.lastSeenMs = now;
      const palm = palmCenter(hand.landmarks);
      const scale = handScale(hand.landmarks);
      const pinch = pinchRatio(hand.landmarks);

      let velocity = 0;
      if (state.lastPalmY !== null && state.lastTimestampMs !== null) {
        const dtSec = Math.max(0.001, (now - state.lastTimestampMs) / 1000);
        const rawVelocity = (palm.y - state.lastPalmY) / scale / dtSec;
        velocity = state.velocityEma.push(rawVelocity);
      }
      state.lastPalmY = palm.y;
      state.lastPalm = { x: palm.x, y: palm.y };
      state.lastTimestampMs = now;
      state.debug = {
        side,
        present: true,
        palmY: palm.y,
        velocityHLps: velocity,
        pinchRatio: pinch,
        strikeArmed: state.strikeArmed,
        pinchArmed: state.pinchArmed,
      };

      if (velocity < this.config.strikeRearmVelocity) state.strikeArmed = true;
      if (pinch > this.config.pinchOpenRatio) state.pinchArmed = true;

      if (this.activeRole === "dholak") {
        const isRight = side === "right";

        // Na: right pinch.
        if (
          isRight &&
          state.pinchArmed &&
          pinch < this.config.pinchCloseRatio &&
          now - state.lastPinchAtMs >= this.config.refractoryMs &&
          now - state.lastStrikeAtMs >= 250 &&
          !handsTogether
        ) {
          state.pinchArmed = false;
        state.lastPinchRatio = null;
          state.lastPinchAtMs = now;
          this.emit(events, "Na", now, 0.8);
        }

        // Dha (right) / Ge (left): downward strike with an open hand.
        // A pinch that is actively closing suppresses the strike: that
        // motion is an intended Na, not a Dha (Build 7 failure mode).
        const pinchClosing =
          state.lastPinchRatio !== null &&
          pinch < state.lastPinchRatio - 0.08;
        if (
          state.strikeArmed &&
          velocity >= this.config.strikeVelocityThreshold &&
          pinch > this.config.pinchOpenRatio &&
          !pinchClosing &&
          now - state.lastStrikeAtMs >= this.config.refractoryMs &&
          now - state.lastPinchAtMs >= 180 &&
          !handsTogether
        ) {
          state.strikeArmed = false;
          state.lastStrikeAtMs = now;
          const strength =
            velocity / (this.config.strikeVelocityThreshold * 2.2);
          this.emit(events, isRight ? "Dha" : "Ge", now, strength);
        }
      }

      state.lastPinchRatio = pinch;

      if (this.activeRole === "harmonium" && side === "right") {
        const zone = this.zoneForY(palm.y);
        if (zone !== this.harmoniumZone) {
          this.harmoniumZone = zone;
          this.zoneEnteredAtMs = now;
          this.zoneFired = false;
        }
        if (this.config.harmoniumTrigger === "dwell") {
          if (
            !this.zoneFired &&
            this.zoneEnteredAtMs !== null &&
            now - this.zoneEnteredAtMs >= this.config.harmoniumDwellMs
          ) {
            this.zoneFired = true;
            this.emit(events, zone, now, 0.8);
          }
        } else {
          // Pinch trigger: height picks the note, pinch sounds it.
          if (
            state.pinchArmed &&
            pinch < this.config.pinchCloseRatio &&
            now - state.lastPinchAtMs >= this.config.refractoryMs
          ) {
            state.pinchArmed = false;
        state.lastPinchRatio = null;
            state.lastPinchAtMs = now;
            this.emit(events, zone, now, 0.8);
          }
        }
      }
    }

    if (this.activeRole === "taali") {
      if (
        this.handsDistanceRatio !== null &&
        this.handsDistanceRatio > this.config.taaliSeparateRatio
      ) {
        this.taaliArmed = true;
      }
      if (
        this.taaliArmed &&
        this.handsDistanceRatio !== null &&
        this.handsDistanceRatio < this.config.taaliMeetRatio &&
        now - this.lastTaaliAtMs >= this.config.refractoryMs
      ) {
        this.taaliArmed = false;
        this.lastTaaliAtMs = now;
        this.emit(events, "taali", now, 0.9);
      }
    }

    return events;
  }

  private hint(nowMs: number): GestureHint {
    if (this.lowLight) return "more-light";
    const needRight = true; // every role uses the right hand
    const needLeft = this.activeRole !== "harmonium";
    const rightMissing =
      needRight && nowMs - this.hands.right.lastSeenMs > this.config.lostHandHintMs;
    const leftMissing =
      needLeft && nowMs - this.hands.left.lastSeenMs > this.config.lostHandHintMs;
    if (rightMissing && leftMissing) return "show-both-hands";
    if (rightMissing) return "show-right-hand";
    if (leftMissing) return "show-left-hand";
    return null;
  }

  debugState(nowMs: number): GestureDebugState {
    return {
      timestampMs: nowMs,
      activeRole: this.activeRole,
      harmoniumTrigger: this.config.harmoniumTrigger,
      hands: {
        left: { ...this.hands.left.debug },
        right: { ...this.hands.right.debug },
      },
      harmoniumZone: this.harmoniumZone,
      handsDistanceRatio: this.handsDistanceRatio,
      hint: this.hint(nowMs),
      lastEvent: this.lastEvent,
    };
  }
}

export { HARMONIUM_ZONES_TOP_TO_BOTTOM };
