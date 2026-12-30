// Silsila — audio engine (Worker 2, src/audio)
// Owns the AudioContext, master chain, lookahead clock wiring, live-hit
// playback, and the performance.now() <-> audio-clock mapping the recorder
// needs. Synthesized voices only (Head's ruling); samples swap in later
// behind sounds.ts.

import { LookaheadClock } from "./clock.ts";
import { COUNT_IN_MATRAS, LAYER_CYCLES, MATRA_MS } from "./quantizer.ts";
import { HarmoniumVoiceGate, playDholak, playSound } from "./sounds.ts";
import type { SoundVariant } from "./sounds.ts";
import type { GestureEvent, LayerEvent, Role } from "../input/types.ts";

export interface EngineOptions {
  /** Injectable for tests; defaults to a real AudioContext. */
  createContext?: () => AudioContext;
  /** Injectable clock for tests. */
  nowMs?: () => number;
}

export class AudioEngine {
  private createContext: () => AudioContext;
  private nowMs: () => number;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private roleGains: Record<Role, GainNode> | null = null;
  private clock: LookaheadClock | null = null;
  private soundVariant: SoundVariant = "warm"; // Head: shipped default
  private harmoniumGate = new HarmoniumVoiceGate();

  constructor(options: EngineOptions = {}) {
    this.createContext = options.createContext ?? (() => new AudioContext());
    this.nowMs = options.nowMs ?? (() => performance.now());
  }

  /** A/B switch for the user to judge by ear. Applies to live + scheduled. */
  setSoundVariant(variant: SoundVariant): void {
    this.soundVariant = variant;
  }
  getSoundVariant(): SoundVariant {
    return this.soundVariant;
  }

  get context(): AudioContext | null {
    return this.ctx;
  }

  /**
   * Create/resume the context. MUST be called from a user gesture
   * (tap/click) or browsers keep it suspended.
   */
  async ensureRunning(): Promise<AudioContext> {
    if (!this.ctx) {
      this.ctx = this.createContext();
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.ratio.value = 12; // limiter-leaning: 3 layers + theka must not clip
      compressor.connect(this.ctx.destination);

      this.master = this.ctx.createGain();
      this.master.gain.value = 0.85;
      this.master.connect(compressor);

      const makeRole = (gain: number, pan: number): GainNode => {
        const g = this.ctx!.createGain();
        g.gain.value = gain;
        if (typeof this.ctx!.createStereoPanner === "function") {
          const panner = this.ctx!.createStereoPanner();
          panner.pan.value = pan;
          g.connect(panner).connect(this.master!);
        } else {
          g.connect(this.master!);
        }
        return g;
      };
      this.roleGains = {
        dholak: makeRole(1, 0),
        harmonium: makeRole(0.75, -0.15), // pile-up headroom
        taali: makeRole(0.8, 0.15), // clap harshness headroom
      };
    }
    if (this.ctx.state === "suspended") await this.ctx.resume();
    return this.ctx;
  }

  private destinationFor(role: Role): AudioNode {
    if (!this.ctx || !this.roleGains || !this.master)
      throw new Error("AudioEngine.ensureRunning() must be called first");
    return this.roleGains[role] ?? this.master;
  }

  /** Live hit: play now, no lookahead delay, no grid snapping. */
  playLive(event: GestureEvent): void {
    if (!this.ctx) return; // audio not unlocked yet; input still records
    if (
      event.role === "harmonium" &&
      !this.harmoniumGate.admit(
        event.sound as "Sa" | "Re" | "Ga" | "Pa",
        event.capturedAtMs,
      )
    )
      return; // pile-up guard: suppressed retrigger
    playSound(
      this.ctx,
      this.destinationFor(event.role),
      event.sound,
      this.ctx.currentTime,
      event.velocity ?? 0.85,
      this.soundVariant,
    );
  }

  /**
   * Audio-clock seconds -> performance.now() ms, sampled now.
   * Uses getOutputTimestamp when available for a tighter mapping.
   */
  audioSecToPerformanceMs(whenSec: number): number {
    if (!this.ctx) throw new Error("AudioEngine.ensureRunning() must be called first");
    const ctx = this.ctx as AudioContext & {
      getOutputTimestamp?: () => { contextTime?: number; outputTimestamp?: number };
    };
    const ts = ctx.getOutputTimestamp?.() as { contextTime?: number; outputTimestamp?: number } | undefined;
    if (ts && typeof ts.contextTime === "number" && typeof ts.outputTimestamp === "number") {
      return ts.outputTimestamp + (whenSec - ts.contextTime) * 1000;
    }
    return this.nowMs() + (whenSec - this.ctx.currentTime) * 1000;
  }

  /**
   * Start a recording take: count-in (4 matras) + theka for 2 cycles.
   * Returns the layer sam in both timebases so the recorder can anchor.
   * leadInSec gives the player a breath before the count-in starts.
   */
  startTake(
    existingLayers: readonly (readonly LayerEvent[])[] = [],
    leadInSec = 0.35,
  ): { samAudioSec: number; samPerformanceMs: number } {
    if (!this.ctx) throw new Error("AudioEngine.ensureRunning() must be called first");
    const countInSec = (COUNT_IN_MATRAS * MATRA_MS) / 1000;
    const samAudioSec = this.ctx.currentTime + leadInSec + countInSec;
    this.startClock(samAudioSec, existingLayers, COUNT_IN_MATRAS, LAYER_CYCLES);
    return {
      samAudioSec,
      samPerformanceMs: this.audioSecToPerformanceMs(samAudioSec),
    };
  }

  /** Looping playback of stored layers + theka, from the next sam anchor. */
  startPlayback(
    layers: readonly (readonly LayerEvent[])[],
    leadInSec = 0.25,
  ): { samAudioSec: number } {
    if (!this.ctx) throw new Error("AudioEngine.ensureRunning() must be called first");
    const samAudioSec = this.ctx.currentTime + leadInSec;
    this.startClock(samAudioSec, layers, 0, undefined);
    return { samAudioSec };
  }

  private startClock(
    samAudioSec: number,
    layers: readonly (readonly LayerEvent[])[],
    countInMatras: number,
    endAfterCycles: number | undefined,
  ): void {
    if (!this.ctx) throw new Error("AudioEngine.ensureRunning() must be called first");
    this.stopClock();
    this.clock = new LookaheadClock({
      context: this.ctx,
      onSchedule: (theka, layerEvents) => {
        if (!this.ctx) return;
        for (const hit of theka) {
          // Count-in cue: same theka, lighter, last count accented by
          // velocity ramp so sam arrival is felt coming.
          const velocity = hit.countIn
            ? 0.45 + 0.1 * (COUNT_IN_MATRAS + hit.cycleIndex * 8 + hit.matraIndex)
            : hit.velocity * 0.8; // theka sits under the player's layer
          playDholak(
            this.ctx,
            this.destinationFor("dholak"),
            hit.bol,
            hit.whenSec,
            Math.min(1, velocity),
            this.soundVariant,
          );
        }
        for (const { event, whenSec } of layerEvents) {
          playSound(
            this.ctx,
            this.destinationFor(event.role),
            event.sound,
            whenSec,
            0.9,
            this.soundVariant,
          );
        }
      },
    });
    this.clock.setLayers(layers);
    this.clock.start(samAudioSec, countInMatras, endAfterCycles);
  }

  /**
   * Visibility/backgrounding handling: hidden stops scheduling cleanly;
   * visible resumes the context. Caller re-anchors by restarting
   * playback/take — the clock also drops missed time, so no burst.
   * Returns the action taken for UI state.
   */
  async handleVisibility(hidden: boolean): Promise<"stopped" | "resumed" | "idle"> {
    if (hidden) {
      if (!this.clock?.running) return "idle";
      this.stopClock();
      return "stopped";
    }
    if (!this.ctx) return "idle";
    if (this.ctx.state === "suspended") await this.ctx.resume();
    return "resumed";
  }

  /** Actual context sample rate; never assume 44.1 kHz. */
  get sampleRate(): number | null {
    return this.ctx?.sampleRate ?? null;
  }

  stopClock(): void {
    this.clock?.stop();
    this.clock = null;
  }

  position(): ReturnType<LookaheadClock["position"]> {
    return this.clock?.position() ?? null;
  }
}
