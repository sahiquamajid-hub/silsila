// Silsila — hand landmark geometry (Worker 2, src/input)
// Pure functions over MediaPipe's 21 landmarks. Coordinates are normalized
// image space: x right, y DOWN, both roughly 0..1. Camera frames themselves
// never leave the device; only these landmarks are read.

export interface Landmark {
  x: number;
  y: number;
  z?: number;
}

export type HandSide = "left" | "right";

export interface DetectedHand {
  side: HandSide;
  landmarks: readonly Landmark[]; // 21 points, MediaPipe order
  /** Model handedness score 0..1 if available. */
  score?: number;
}

export interface HandFrame {
  /** performance.now() timebase; the video frame's time, not inference end. */
  timestampMs: number;
  hands: readonly DetectedHand[];
}

// MediaPipe landmark indices used by the gesture detectors.
export const LM = {
  wrist: 0,
  thumbTip: 4,
  indexMcp: 5,
  indexTip: 8,
  middleMcp: 9,
  middleTip: 12,
  ringMcp: 13,
  pinkyMcp: 17,
} as const;

/** Skeleton connections for the debug overlay. */
export const HAND_CONNECTIONS: readonly (readonly [number, number])[] = [
  [0, 1], [1, 2], [2, 3], [3, 4], // thumb
  [0, 5], [5, 6], [6, 7], [7, 8], // index
  [5, 9], [9, 10], [10, 11], [11, 12], // middle
  [9, 13], [13, 14], [14, 15], [15, 16], // ring
  [13, 17], [17, 18], [18, 19], [19, 20], // pinky
  [0, 17],
];

export function distance(a: Landmark, b: Landmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Hand scale: wrist -> middle MCP. All gesture distances/velocities are
 * divided by this so thresholds hold near or far from the phone.
 * Returns 0 for a degenerate hand; callers must guard.
 */
export function handScale(landmarks: readonly Landmark[]): number {
  if (landmarks.length < 21) return 0;
  return distance(landmarks[LM.wrist], landmarks[LM.middleMcp]);
}

export function palmCenter(landmarks: readonly Landmark[]): Landmark {
  const idx = [LM.wrist, LM.indexMcp, LM.middleMcp, LM.ringMcp, LM.pinkyMcp];
  let x = 0;
  let y = 0;
  for (const i of idx) {
    x += landmarks[i].x;
    y += landmarks[i].y;
  }
  return { x: x / idx.length, y: y / idx.length };
}

/** Thumb-tip to index-tip distance in hand-lengths. Small = pinched. */
export function pinchRatio(landmarks: readonly Landmark[]): number {
  const scale = handScale(landmarks);
  if (scale === 0) return Number.POSITIVE_INFINITY;
  return distance(landmarks[LM.thumbTip], landmarks[LM.indexTip]) / scale;
}

export function isUsableHand(hand: DetectedHand): boolean {
  // Adversarial-input guard (Build 32 fuzz): non-finite or absurd
  // landmarks are unusable, never propagated into velocity/pinch math.
  if (hand.landmarks.length < 21) return false;
  for (const landmark of hand.landmarks) {
    if (
      !Number.isFinite(landmark.x) ||
      !Number.isFinite(landmark.y) ||
      Math.abs(landmark.x) > 2 ||
      Math.abs(landmark.y) > 2
    )
      return false;
  }
  const scale = handScale(hand.landmarks);
  return Number.isFinite(scale) && scale > 0.02 && scale < 1;
}
