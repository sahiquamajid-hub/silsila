// Silsila — gate measurement helpers (Worker 2, src/input)
// Turns gate-test observations into pass/fail against the brief's targets.
// These compute statistics from numbers a tester records on a named device;
// they claim nothing by themselves.

export interface GestureTrialResult {
  gesture: string;
  intended: number;
  detected: number;
  wrongSound: number;
  pass: boolean; // >=18/20 scaled to the trial count
}

export function summarizeGestureTrial(
  gesture: string,
  intended: number,
  detected: number,
  wrongSound = 0,
): GestureTrialResult {
  return {
    gesture,
    intended,
    detected,
    wrongSound,
    pass: intended > 0 && detected / intended >= 18 / 20,
  };
}

export function falseTriggerPass(falseTriggers: number): boolean {
  return falseTriggers <= 2;
}

export interface LatencyStats {
  count: number;
  medianMs: number | null;
  p95Ms: number | null;
  maxMs: number | null;
  pass: boolean; // median under the 120 ms strike-to-sound target
}

export function latencyStats(samplesMs: readonly number[]): LatencyStats {
  if (samplesMs.length === 0)
    return { count: 0, medianMs: null, p95Ms: null, maxMs: null, pass: false };
  const sorted = [...samplesMs].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
  return {
    count: sorted.length,
    medianMs: median,
    p95Ms: p95,
    maxMs: sorted[sorted.length - 1],
    pass: median < 120,
  };
}

export interface GateSummary {
  device: string;
  trials: GestureTrialResult[];
  falseTriggers: number;
  latency: LatencyStats;
  /** Players who recorded a layer correctly within 60 s, out of those tested. */
  playersSucceededWithin60s: number;
  playersTested: number;
  overallPass: boolean;
  notes: string[];
}

export function summarizeGate(input: {
  device: string;
  trials: GestureTrialResult[];
  falseTriggers: number;
  latencySamplesMs: readonly number[];
  playersSucceededWithin60s: number;
  playersTested: number;
  notes?: string[];
}): GateSummary {
  const latency = latencyStats(input.latencySamplesMs);
  const overallPass =
    input.trials.every((t) => t.pass) &&
    falseTriggerPass(input.falseTriggers) &&
    latency.pass &&
    input.playersTested >= 5 &&
    input.playersSucceededWithin60s >= 4;
  return {
    device: input.device,
    trials: input.trials,
    falseTriggers: input.falseTriggers,
    latency,
    playersSucceededWithin60s: input.playersSucceededWithin60s,
    playersTested: input.playersTested,
    overallPass,
    notes: input.notes ?? [],
  };
}

export function formatGateSummary(summary: GateSummary): string {
  const lines = [
    `Device: ${summary.device}`,
    ...summary.trials.map(
      (t) =>
        `${t.gesture}: ${t.detected}/${t.intended} detected, ${t.wrongSound} wrong-sound — ${t.pass ? "PASS" : "FAIL"}`,
    ),
    `False triggers: ${summary.falseTriggers} (target <=2) — ${falseTriggerPass(summary.falseTriggers) ? "PASS" : "FAIL"}`,
    `Strike-to-sound: median ${summary.latency.medianMs?.toFixed(0) ?? "—"} ms, ` +
      `p95 ${summary.latency.p95Ms?.toFixed(0) ?? "—"} ms, n=${summary.latency.count} ` +
      `(target median <120) — ${summary.latency.pass ? "PASS" : "FAIL"}`,
    `Players within 60s: ${summary.playersSucceededWithin60s}/${summary.playersTested} (target >=4/5)`,
    `Overall: ${summary.overallPass ? "PASS" : "FAIL"}`,
    ...summary.notes.map((n) => `Note: ${n}`),
  ];
  return lines.join("\n");
}
