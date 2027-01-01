// Silsila — lookahead clock + theka timeline (Worker 2, src/audio)
// Two-clocks pattern: a sloppy main-thread timer wakes every ~25 ms and
// schedules everything due in the next ~120 ms onto the precise audio clock.
// Timers never trigger sound directly. Every scheduled time is computed by
// multiplication from one sam-anchored origin, never by accumulating
// intervals, so loop 11 is exactly as in sync as loop 1.

import {
  CYCLE_MS,
  LAYER_MS,
  MATRAS_PER_CYCLE,
  MATRA_MS,
  loopPositionMs,
} from "./quantizer.ts";
import type { LayerEvent, ThekaBol } from "../input/types.ts";

/** Keherwa theka, matras 1..8. Sam = index 0, khali = index 4. */
export const THEKA: readonly ThekaBol[] = [
  "Dha", "Ge", "Na", "Ti", "Na", "Ka", "Dhi", "Na",
];

export function isSam(matraIndexInCycle: number): boolean {
  // Wrap like thekaVelocity/thekaOffsetMs below, so negative indices
  // (count-in matras before sam) agree with the groove lookups:
  // isKhali(-4) must match thekaVelocity(-4) === khali velocity.
  return ((matraIndexInCycle % MATRAS_PER_CYCLE) + MATRAS_PER_CYCLE) % MATRAS_PER_CYCLE === 0;
}
export function isKhali(matraIndexInCycle: number): boolean {
  return ((matraIndexInCycle % MATRAS_PER_CYCLE) + MATRAS_PER_CYCLE) % MATRAS_PER_CYCLE === 4;
}

/**
 * Theka groove (Head's mehfil bar): deterministic velocity shape and
 * microtiming per matra so the first 10 seconds feel played, not clicked.
 * Sam accented, khali light, phrase breathes toward the next sam.
 * Microtiming is small (+-10 ms) and identical every cycle, so layers
 * stay in sync; it is character, not drift.
 */
export const THEKA_GROOVE: readonly { velocity: number; offsetMs: number }[] = [
  { velocity: 1.0, offsetMs: 0 },   // 1 sam Dha
  { velocity: 0.72, offsetMs: 6 },  // 2 Ge
  { velocity: 0.8, offsetMs: -4 },  // 3 Na
  { velocity: 0.62, offsetMs: 10 }, // 4 Ti
  { velocity: 0.55, offsetMs: 0 },  // 5 khali Na
  { velocity: 0.6, offsetMs: 8 },   // 6 Ka
  { velocity: 0.78, offsetMs: -2 }, // 7 Dhi
  { velocity: 0.85, offsetMs: 4 },  // 8 Na, leaning into sam
];

/** Velocity for a theka bol: sam accented, khali deliberately lighter. */
export function thekaVelocity(matraIndexInCycle: number): number {
  return THEKA_GROOVE[((matraIndexInCycle % 8) + 8) % 8].velocity;
}

export function thekaOffsetMs(matraIndexInCycle: number): number {
  return THEKA_GROOVE[((matraIndexInCycle % 8) + 8) % 8].offsetMs;
}

/**
 * Human timing in playback (Head's mehfil bar): stored raw offsets stay
 * audible at 50% strength — character preserved, grid identity kept.
 */
export const HUMAN_TIMING_FACTOR = 0.5; // FINAL, locked by Head: max lean
// ~83 ms keeps the taal tight across separately-recorded layers while
// human character stays audible. Configurable internally only.

export interface ScheduledTheka {
  bol: ThekaBol;
  /** Absolute audio-clock seconds. */
  whenSec: number;
  cycleIndex: number;
  matraIndex: number; // 0..7 within cycle
  velocity: number;
  countIn: boolean;
}

export interface ScheduledLayerEvent {
  event: LayerEvent;
  layerIndex: number;
  whenSec: number;
}

/**
 * Pure timeline: theka hits (including count-in cycles before sam, as
 * negative cycle indices) whose time falls in [fromSec, toSec).
 * samSec is the audio-clock time of matra 1, cycle 0.
 */
export function thekaInWindow(
  samSec: number,
  fromSec: number,
  toSec: number,
  countInMatras = 0,
): ScheduledTheka[] {
  const out: ScheduledTheka[] = [];
  const matraSec = MATRA_MS / 1000;
  // First matra index (relative to sam, can be negative for count-in)
  // whose time is >= fromSec.
  // Start one matra early: groove microtiming (+-10 ms) can move a hit
  // across the window boundary; filter by actual whenSec below so
  // adjacent windows never duplicate or drop a hit (Build 23 soak find).
  const firstMatra = Math.max(
    -countInMatras,
    Math.ceil((fromSec - samSec) / matraSec - 1e-9) - 1,
  );
  for (let m = firstMatra; ; m++) {
    const matraIndex = ((m % MATRAS_PER_CYCLE) + MATRAS_PER_CYCLE) % MATRAS_PER_CYCLE;
    const whenSec = samSec + m * matraSec + thekaOffsetMs(matraIndex) / 1000;
    if (whenSec >= toSec) break;
    if (whenSec < fromSec) continue;
    out.push({
      bol: THEKA[matraIndex],
      whenSec,
      cycleIndex: Math.floor(m / MATRAS_PER_CYCLE),
      matraIndex,
      velocity: thekaVelocity(matraIndex),
      countIn: m < 0,
    });
  }
  return out;
}

/**
 * Pure timeline: stored layer events due in [fromSec, toSec), looping every
 * 2 cycles from samSec. Grid-32 events (t_ms = LAYER_MS) land on the
 * boundary sam via loopPositionMs. All layers share samSec, hence sync.
 */
export function layerEventsInWindow(
  layers: readonly (readonly LayerEvent[])[],
  samSec: number,
  fromSec: number,
  toSec: number,
): ScheduledLayerEvent[] {
  const out: ScheduledLayerEvent[] = [];
  const layerSec = LAYER_MS / 1000;
  // Expand by one loop each side: human-timing lean (+-83 ms) can move
  // an event across a loop/window boundary; the whenSec filter below
  // keeps adjacent windows exactly-once (Build 23 soak find).
  const firstLoop = Math.floor((fromSec - samSec) / layerSec) - 1;
  const lastLoop = Math.floor((toSec - samSec) / layerSec) + 1;
  for (let loop = firstLoop; loop <= lastLoop; loop++) {
    const loopStartSec = samSec + loop * layerSec;
    layers.forEach((events, layerIndex) => {
      for (const event of events) {
        const whenSec =
          loopStartSec +
          (loopPositionMs(event.t_ms) +
            event.raw_offset_ms * HUMAN_TIMING_FACTOR) /
            1000;
        if (whenSec >= fromSec && whenSec < toSec) {
          out.push({ event, layerIndex, whenSec });
        }
      }
    });
  }
  return out.sort((a, b) => a.whenSec - b.whenSec);
}

export interface ClockContext {
  currentTime: number;
}

export interface LookaheadClockOptions {
  context: ClockContext;
  /** Called with everything newly due; schedule audio at whenSec exactly. */
  onSchedule: (theka: ScheduledTheka[], layerEvents: ScheduledLayerEvent[]) => void;
  lookaheadSec?: number; // default 0.12
  intervalMs?: number; // default 25
  /** Injectable timers for tests. */
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (id: unknown) => void;
}

/**
 * Drives theka + layered playback from one sam anchor.
 * start(samSec) begins scheduling; the cursor only moves forward, so each
 * hit is scheduled exactly once even if the timer wakes late (a late wake
 * schedules a bigger window; already-queued audio is unaffected).
 */
export class LookaheadClock {
  private context: ClockContext;
  private onSchedule: LookaheadClockOptions["onSchedule"];
  private lookaheadSec: number;
  private intervalMs: number;
  private setTimer: NonNullable<LookaheadClockOptions["setTimer"]>;
  private clearTimer: NonNullable<LookaheadClockOptions["clearTimer"]>;

  private timer: unknown = null;
  private samSec: number | null = null;
  private cursorSec = 0; // everything before this has been scheduled
  private layers: readonly (readonly LayerEvent[])[] = [];
  private countInMatras = 0;
  private endSec: number | null = null; // stop scheduling at/after this

  constructor(options: LookaheadClockOptions) {
    this.context = options.context;
    this.onSchedule = options.onSchedule;
    this.lookaheadSec = options.lookaheadSec ?? 0.12;
    this.intervalMs = options.intervalMs ?? 25;
    this.setTimer = options.setTimer ?? ((fn, ms) => setInterval(fn, ms));
    this.clearTimer =
      options.clearTimer ?? ((id) => clearInterval(id as ReturnType<typeof setInterval>));
  }

  get running(): boolean {
    return this.timer !== null;
  }

  get anchorSamSec(): number | null {
    return this.samSec;
  }

  setLayers(layers: readonly (readonly LayerEvent[])[]): void {
    this.layers = layers;
  }

  /**
   * Begin. samSec is the audio-clock time of the layer's sam; count-in
   * matras are scheduled before it. endAfterCycles optionally bounds the
   * session (e.g. record = 2 cycles, then stop scheduling theka).
   */
  start(samSec: number, countInMatras = 0, endAfterCycles?: number): void {
    this.stop();
    this.samSec = samSec;
    this.countInMatras = countInMatras;
    this.cursorSec = samSec - (countInMatras * MATRA_MS) / 1000;
    this.endSec =
      endAfterCycles === undefined
        ? null
        : samSec + (endAfterCycles * CYCLE_MS) / 1000;
    this.tick();
    this.timer = this.setTimer(() => this.tick(), this.intervalMs);
  }

  stop(): void {
    if (this.timer !== null) {
      this.clearTimer(this.timer);
      this.timer = null;
    }
  }

  /** One scheduler wake. Public for tests with a fake clock. */
  /** Seconds of missed scheduling dropped after backgrounding. */
  lastDroppedSec = 0;

  tick(): void {
    if (this.samSec === null) return;
    // Backgrounding guard: if the timer slept (tab hidden, phone locked),
    // drop everything already past instead of burst-scheduling it on
    // return. Sam anchor is unchanged, so musical phase is preserved
    // and playback re-enters cleanly on the next matra.
    if (this.cursorSec < this.context.currentTime - 1) { // >1 s = backgrounded, not a late wake
      this.lastDroppedSec = this.context.currentTime - this.cursorSec;
      this.cursorSec = this.context.currentTime;
    }
    const horizon = this.context.currentTime + this.lookaheadSec;
    const toSec = this.endSec === null ? horizon : Math.min(horizon, this.endSec);
    if (toSec <= this.cursorSec) {
      if (this.endSec !== null && this.cursorSec >= this.endSec) this.stop();
      return;
    }
    const theka = thekaInWindow(this.samSec, this.cursorSec, toSec, this.countInMatras);
    const layerEvents = layerEventsInWindow(
      this.layers,
      this.samSec,
      Math.max(this.cursorSec, this.samSec),
      toSec,
    );
    this.cursorSec = toSec;
    if (theka.length > 0 || layerEvents.length > 0) {
      this.onSchedule(theka, layerEvents);
    }
    if (this.endSec !== null && this.cursorSec >= this.endSec) this.stop();
  }

  /** Current musical position, for coach/beat-cue rendering. Null if idle. */
  position(): {
    cycleIndex: number;
    matraIndex: number;
    /** 0..1 through the current matra. */
    matraProgress: number;
    inCountIn: boolean;
  } | null {
    if (this.samSec === null) return null;
    const elapsedMatras = (this.context.currentTime - this.samSec) / (MATRA_MS / 1000);
    const whole = Math.floor(elapsedMatras);
    const matraIndex =
      ((whole % MATRAS_PER_CYCLE) + MATRAS_PER_CYCLE) % MATRAS_PER_CYCLE;
    return {
      cycleIndex: Math.floor(whole / MATRAS_PER_CYCLE),
      matraIndex,
      matraProgress: elapsedMatras - whole,
      inCountIn: elapsedMatras < 0,
    };
  }
}
