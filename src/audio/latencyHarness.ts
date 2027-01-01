// Silsila — latency measurement harness (Worker 2, src/audio)
// Runnable capture for strike-to-sound and tap-offset measurement.
// Measured numbers only: the report carries the device field and marks
// anything not measured UNVERIFIED. Browser-reported output latency is
// labelled as reported, never presented as a strike measurement.

import { latencyStats } from "../input/measurement.ts";
import type { LatencyStats } from "../input/measurement.ts";

export interface StrikeSample {
  /** performance.now() of the camera frame / tap that triggered. */
  capturedAtMs: number;
  /** performance.now() when the sound was scheduled to start. */
  scheduledAtMs: number;
  /** Optional external observation (slow-mo video / mic), if measured. */
  heardAtMs?: number;
  sound?: string;
}

export interface TapOffsetSample {
  expectedAtMs: number;
  tappedAtMs: number;
}

export class LatencyHarness {
  private strikes: StrikeSample[] = [];
  private taps: TapOffsetSample[] = [];
  device = "";

  setDevice(device: string): void {
    this.device = device;
  }

  recordStrike(sample: StrikeSample): void {
    this.strikes.push(sample);
  }

  recordTap(sample: TapOffsetSample): void {
    this.taps.push(sample);
  }

  /** Capture -> scheduled start. This is software latency, not acoustic. */
  scheduledLatencyMs(): number[] {
    return this.strikes.map((s) => s.scheduledAtMs - s.capturedAtMs);
  }

  /** Capture -> heard, only where externally observed. */
  heardLatencyMs(): number[] {
    return this.strikes
      .filter((s) => s.heardAtMs !== undefined)
      .map((s) => (s.heardAtMs as number) - s.capturedAtMs);
  }

  /** Signed tap offsets vs theka (positive = late). */
  tapOffsetsMs(): number[] {
    return this.taps.map((t) => t.tappedAtMs - t.expectedAtMs);
  }

  scheduledStats(): LatencyStats {
    return latencyStats(this.scheduledLatencyMs());
  }

  heardStats(): LatencyStats {
    return latencyStats(this.heardLatencyMs());
  }

  tapOffsetStats(): {
    count: number;
    medianSignedMs: number | null;
    medianAbsMs: number | null;
  } {
    const offsets = this.tapOffsetsMs();
    if (offsets.length === 0)
      return { count: 0, medianSignedMs: null, medianAbsMs: null };
    const median = (values: number[]) => {
      const sorted = [...values].sort((a, b) => a - b);
      return sorted[Math.floor(sorted.length / 2)];
    };
    return {
      count: offsets.length,
      medianSignedMs: median(offsets),
      medianAbsMs: median(offsets.map(Math.abs)),
    };
  }

  /** Paste-ready report for the gate sheet. */
  report(): string {
    const scheduled = this.scheduledStats();
    const heard = this.heardStats();
    const tap = this.tapOffsetStats();
    const fmt = (v: number | null) => (v === null ? "—" : v.toFixed(0));
    return [
      `Device: ${this.device || "UNVERIFIED (device not named)"}`,
      `Strike capture->scheduled: median ${fmt(scheduled.medianMs)} ms, ` +
        `p95 ${fmt(scheduled.p95Ms)} ms, max ${fmt(scheduled.maxMs)} ms, ` +
        `n=${scheduled.count}` +
        (scheduled.count === 0 ? " — UNVERIFIED, not measured" : ""),
      `Strike capture->heard (external): median ${fmt(heard.medianMs)} ms, ` +
        `p95 ${fmt(heard.p95Ms)} ms, n=${heard.count}` +
        (heard.count === 0
          ? " — UNVERIFIED, not measured (target median <120 ms)"
          : ` — ${heard.pass ? "PASS" : "FAIL"} vs <120 ms median`),
      `Tap offset vs theka: median signed ${fmt(tap.medianSignedMs)} ms, ` +
        `median |offset| ${fmt(tap.medianAbsMs)} ms, n=${tap.count}` +
        (tap.count === 0 ? " — UNVERIFIED, not measured" : ""),
      "Sound quality / real-phone behaviour / 5-person results: " +
        "UNVERIFIED until tested with the user.",
    ].join("\n");
  }

  clear(): void {
    this.strikes = [];
    this.taps = [];
  }
}

/**
 * Browser-reported output latency, where the platform exposes it.
 * This is a reported figure, NOT a measured strike-to-sound latency;
 * label it as such wherever it is shown.
 */
export function reportedOutputLatencyMs(
  ctx: { outputLatency?: number; baseLatency?: number },
): number | null {
  const sec = ctx.outputLatency ?? ctx.baseLatency;
  return typeof sec === "number" && sec > 0 ? sec * 1000 : null;
}
