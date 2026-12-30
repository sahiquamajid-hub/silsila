// Silsila — camera adapter: MediaPipe Hand Landmarker (Worker 2, src/input)
// Privacy by construction: frames are processed on-device, never recorded,
// never uploaded. Only landmarks leave this module, plus a mean-luminance
// number for the low-light hint. No exact location is read anywhere.
//
// Integration needs (Head/scaffold):
//   npm i @mediapipe/tasks-vision
//   Serve hand_landmarker.task + the tasks-vision WASM from our own origin
//   if possible (fewer third-party requests, works offline after load);
//   pass their URLs in options. Official web guide:
//   developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker

import { LowLightMonitor, estimateLuminance } from "./calibration.ts";
import { GestureEngine } from "./gestureEngine.ts";
import type { GestureDebugState } from "./gestureEngine.ts";
import type { DetectedHand, HandFrame, HandSide } from "./landmarks.ts";
import { LandmarkSmoother } from "./smoothing.ts";
import { EventLog, FpsMeter } from "./debugOverlay.ts";
import type { GestureEvent } from "./types.ts";

/**
 * One processed camera frame, as emitted to onFrame.
 * Landmarks/hands, timestamp, and luminance only — NO frame pixels,
 * privacy unchanged. Calibration feeds directly from this shape:
 * session.observe(frame) works as-is (extra fields are ignored).
 */
export interface CameraFrame extends HandFrame {
  /** Mean luminance 0..255, last sampled value; null until first sample. */
  luminance: number | null;
  lowLight: boolean;
}

export interface CameraInputOptions {
  video: HTMLVideoElement;
  /** URL of the tasks-vision WASM folder (own origin preferred). */
  wasmBaseUrl: string;
  /** URL of hand_landmarker.task model file. */
  modelAssetPath: string;
  engine?: GestureEngine;
  /** From calibration; swaps model handedness labels when mirrored. */
  swapHandedness?: boolean;
  onGesture?: (event: GestureEvent) => void;
  /**
   * Per processed frame: hands/landmarks, timestamp, luminance.
   * The clean feed for calibration; onDebug remains for overlay/metrics.
   */
  onFrame?: (frame: CameraFrame) => void;
  onDebug?: (
    state: GestureDebugState,
    hands: DetectedHand[],
    fps: number,
    inferenceMs: number,
  ) => void;
  onError?: (error: unknown) => void;
}



export type CameraErrorKind =
  | "denied"
  | "no-camera"
  | "busy"
  | "insecure-context"
  | "unsupported"
  | "unknown";

/** Map getUserMedia failures to UI states. Tap is offered in every case. */
export function mapCameraError(error: unknown): {
  kind: CameraErrorKind;
  offerTap: true;
} {
  const name =
    error && typeof error === "object" && "name" in error
      ? String((error as { name: unknown }).name)
      : "";
  const kind: CameraErrorKind =
    name === "NotAllowedError" || name === "SecurityError"
      ? "denied"
      : name === "NotFoundError" || name === "OverconstrainedError"
        ? "no-camera"
        : name === "NotReadableError" || name === "AbortError"
          ? "busy"
          : name === "TypeError"
            ? "insecure-context"
            : "unknown";
  return { kind, offerTap: true };
}

/**
 * Constraints fallback ladder: degrade resolution/facing gracefully
 * instead of failing outright on phones that reject the ideal request.
 */
export const CAMERA_CONSTRAINT_LADDER: readonly MediaStreamConstraints[] = [
  { video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false },
  { video: { facingMode: "user" }, audio: false },
  { video: true, audio: false },
];

export async function getCameraStream(
  getUserMedia: (c: MediaStreamConstraints) => Promise<MediaStream>,
): Promise<MediaStream> {
  let lastError: unknown = null;
  for (const constraints of CAMERA_CONSTRAINT_LADDER) {
    try {
      return await getUserMedia(constraints);
    } catch (error) {
      lastError = error;
      const { kind } = mapCameraError(error);
      // Permission/busy won't heal by degrading; stop and surface.
      if (kind === "denied" || kind === "busy") throw error;
    }
  }
  throw lastError;
}

export interface CameraFrameHandlers {
  onGesture?: (event: GestureEvent) => void;
  onFrame?: (frame: CameraFrame) => void;
  onDebug?: (
    state: GestureDebugState,
    hands: DetectedHand[],
    fps: number,
    inferenceMs: number,
  ) => void;
}

/**
 * Frame dispatch, extracted from CameraInput so it is testable headlessly
 * (no DOM, no MediaPipe): given a processed frame, update low-light state,
 * emit onFrame, run gesture detection, emit onGesture per event, then
 * onDebug. Order is contractual: calibration (onFrame) sees the frame
 * before any gesture it produces is handled downstream.
 */
export function dispatchCameraFrame(
  engine: GestureEngine,
  eventLog: EventLog,
  handlers: CameraFrameHandlers,
  frame: CameraFrame,
  fps: number,
  inferenceMs: number,
): GestureEvent[] {
  engine.setLowLight(frame.lowLight);
  handlers.onFrame?.(frame);
  const events = engine.processFrame(frame);
  for (const event of events) {
    eventLog.record(event);
    handlers.onGesture?.(event);
  }
  handlers.onDebug?.(
    engine.debugState(frame.timestampMs),
    [...frame.hands],
    fps,
    inferenceMs,
  );
  return events;
}

// Minimal structural types so this file compiles before the dependency's
// types are wired in the scaffold. Replace with the package's own types at
// integration if preferred; the runtime calls follow the official guide.
interface HandLandmarkerLike {
  detectForVideo: (
    video: HTMLVideoElement,
    timestampMs: number,
  ) => {
    landmarks?: { x: number; y: number; z?: number }[][];
    handedness?: { categoryName?: string; score?: number }[][];
  };
  close?: () => void;
}

export class CameraInput {
  readonly engine: GestureEngine;
  readonly eventLog = new EventLog();
  private options: CameraInputOptions;
  private landmarker: HandLandmarkerLike | null = null;
  private stream: MediaStream | null = null;
  private rafId: number | null = null;
  private lastVideoTime = -1;
  private smoothers: Record<HandSide, LandmarkSmoother> = {
    left: new LandmarkSmoother(),
    right: new LandmarkSmoother(),
  };
  private fpsMeter = new FpsMeter();
  private luminanceCanvas: HTMLCanvasElement | null = null;
  private frameCount = 0;
  private lastLuminance: number | null = null;
  private lowLightMonitor = new LowLightMonitor();
  swapHandedness: boolean;

  constructor(options: CameraInputOptions) {
    this.options = options;
    this.engine = options.engine ?? new GestureEngine();
    this.swapHandedness = options.swapHandedness ?? false;
  }

  /**
   * Request camera + load model. Call from a user gesture / explicit
   * permission step in the flow; denial surfaces via onError and the UI
   * offers Tap mode (equal path), never a dead end.
   */
  async start(): Promise<void> {
    const { video } = this.options;
    if (!navigator.mediaDevices?.getUserMedia) {
      throw Object.assign(new Error("getUserMedia unavailable"), {
        name: "TypeError",
      });
    }
    this.stream = await getCameraStream((c) =>
      navigator.mediaDevices.getUserMedia(c),
    );
    video.srcObject = this.stream;
    await video.play();

    // Dynamic import keeps MediaPipe out of the Tap-only bundle path.
    const vision = await import("@mediapipe/tasks-vision");
    const fileset = await vision.FilesetResolver.forVisionTasks(
      this.options.wasmBaseUrl,
    );
    this.landmarker = await vision.HandLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: this.options.modelAssetPath },
      runningMode: "VIDEO",
      numHands: 2,
      minHandDetectionConfidence: 0.5,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    const loop = (timestampMs: number) => {
      this.rafId = requestAnimationFrame(loop);
      this.processVideoFrame(timestampMs);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.landmarker?.close?.();
    this.landmarker = null;
    this.smoothers.left.reset();
    this.smoothers.right.reset();
  }

  private sideForLabel(label: string | undefined): HandSide {
    const side: HandSide = label === "Left" ? "left" : "right";
    if (!this.swapHandedness) return side;
    return side === "left" ? "right" : "left";
  }

  private sampleLuminance(video: HTMLVideoElement): void {
    // Every ~15 frames is plenty for a light hint; tiny canvas, on-device.
    // The last sampled value rides on every CameraFrame until refreshed.
    if (this.frameCount % 15 !== 0) return;
    try {
      this.luminanceCanvas ??= document.createElement("canvas");
      this.luminanceCanvas.width = 64;
      this.luminanceCanvas.height = 48;
      const ctx = this.luminanceCanvas.getContext("2d", {
        willReadFrequently: true,
      });
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, 64, 48);
      const pixels = ctx.getImageData(0, 0, 64, 48).data;
      this.lastLuminance = estimateLuminance(pixels);
    } catch {
      // Luminance is a hint only; never let it break gesture input.
    }
  }

  private processVideoFrame(timestampMs: number): void {
    const { video } = this.options;
    if (!this.landmarker || video.readyState < 2) return;
    if (video.currentTime === this.lastVideoTime) return; // same frame
    this.lastVideoTime = video.currentTime;
    this.frameCount++;

    try {
      const inferenceStart = performance.now();
      const result = this.landmarker.detectForVideo(video, timestampMs);
      const inferenceMs = performance.now() - inferenceStart;

      const hands: DetectedHand[] = (result.landmarks ?? []).map(
        (landmarks, i) => {
          const handedness = result.handedness?.[i]?.[0];
          const side = this.sideForLabel(handedness?.categoryName);
          return {
            side,
            landmarks: this.smoothers[side].smooth(landmarks, timestampMs),
            score: handedness?.score,
          };
        },
      );

      this.sampleLuminance(video);
      const frame: CameraFrame = {
        timestampMs,
        hands,
        luminance: this.lastLuminance,
        lowLight: this.lowLightMonitor.update(this.lastLuminance),
      };
      dispatchCameraFrame(
        this.engine,
        this.eventLog,
        this.options,
        frame,
        this.fpsMeter.push(timestampMs),
        inferenceMs,
      );
    } catch (error) {
      this.options.onError?.(error);
    }
  }
}
