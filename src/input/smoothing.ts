// Silsila — landmark smoothing with little lag (Worker 2, src/input)
// One Euro filter: heavy smoothing at rest (kills jitter/false triggers),
// light smoothing in fast motion (keeps strike timing honest). Velocity for
// strike detection is derived from lightly-smoothed positions in the
// gesture engine, not from these display-smoothed landmarks.

import type { Landmark } from "./landmarks.ts";

export class OneEuroFilter {
  private minCutoff: number;
  private beta: number;
  private dCutoff: number;
  private xPrev: number | null = null;
  private dxPrev = 0;
  private tPrevMs: number | null = null;

  constructor(minCutoff = 1.5, beta = 0.02, dCutoff = 1.0) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
  }

  private alpha(cutoffHz: number, dtSec: number): number {
    const tau = 1 / (2 * Math.PI * cutoffHz);
    return 1 / (1 + tau / dtSec);
  }

  filter(x: number, timestampMs: number): number {
    if (this.xPrev === null || this.tPrevMs === null) {
      this.xPrev = x;
      this.tPrevMs = timestampMs;
      return x;
    }
    const dtSec = Math.max(0.001, (timestampMs - this.tPrevMs) / 1000);
    this.tPrevMs = timestampMs;
    const dx = (x - this.xPrev) / dtSec;
    const aD = this.alpha(this.dCutoff, dtSec);
    const dxHat = aD * dx + (1 - aD) * this.dxPrev;
    this.dxPrev = dxHat;
    const cutoff = this.minCutoff + this.beta * Math.abs(dxHat);
    const a = this.alpha(cutoff, dtSec);
    const xHat = a * x + (1 - a) * this.xPrev;
    this.xPrev = xHat;
    return xHat;
  }

  reset(): void {
    this.xPrev = null;
    this.dxPrev = 0;
    this.tPrevMs = null;
  }
}

/** Per-hand landmark smoother (x/y per point; z passed through). */
export class LandmarkSmoother {
  private filters: { x: OneEuroFilter; y: OneEuroFilter }[] = [];

  smooth(landmarks: readonly Landmark[], timestampMs: number): Landmark[] {
    while (this.filters.length < landmarks.length) {
      this.filters.push({ x: new OneEuroFilter(), y: new OneEuroFilter() });
    }
    return landmarks.map((lm, i) => ({
      x: this.filters[i].x.filter(lm.x, timestampMs),
      y: this.filters[i].y.filter(lm.y, timestampMs),
      z: lm.z,
    }));
  }

  reset(): void {
    for (const f of this.filters) {
      f.x.reset();
      f.y.reset();
    }
  }
}

/** Simple EMA for scalar signals (velocity, pinch ratio). */
export class Ema {
  private value: number | null = null;
  private alpha: number;
  constructor(alpha = 0.5) {
    this.alpha = alpha;
  }
  push(x: number): number {
    this.value = this.value === null ? x : this.alpha * x + (1 - this.alpha) * this.value;
    return this.value;
  }
  get current(): number | null {
    return this.value;
  }
  reset(): void {
    this.value = null;
  }
}
