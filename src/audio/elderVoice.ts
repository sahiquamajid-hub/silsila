// Silsila — elder voice line audio handling (Worker 2, src/audio)
// The optional elder line is the only audio file in the product.
// Pure logic, headless-testable. Recording UI, upload, and persistence
// are other owners' boundaries. Privacy: voice is a deliberate user
// action, never auto-recorded, deletable/replaceable by the creator.

export const ELDER_MAX_DURATION_SEC = 20;
export const ELDER_MAX_SIZE_BYTES = 5 * 1024 * 1024;
export const ELDER_ACCEPTED_MIME: readonly string[] = [
  "audio/webm",
  "audio/mp4",
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
  "audio/ogg",
];

export interface ElderVoiceMeta {
  durationSec: number;
  mimeType: string;
  sizeBytes: number;
}

export interface ElderValidation {
  ok: boolean;
  errors: string[];
}

export function validateElderVoice(meta: ElderVoiceMeta): ElderValidation {
  const errors: string[] = [];
  if (!Number.isFinite(meta.durationSec) || meta.durationSec <= 0)
    errors.push("invalid-duration");
  else if (meta.durationSec > ELDER_MAX_DURATION_SEC)
    errors.push("duration-over-cap");
  const mime = meta.mimeType.split(";")[0].trim().toLowerCase();
  if (!ELDER_ACCEPTED_MIME.includes(mime)) errors.push("unsupported-format");
  if (!Number.isFinite(meta.sizeBytes) || meta.sizeBytes <= 0)
    errors.push("invalid-size");
  else if (meta.sizeBytes > ELDER_MAX_SIZE_BYTES) errors.push("size-over-cap");
  return { ok: errors.length === 0, errors };
}

/**
 * Trim silence head/tail from decoded PCM. Threshold is absolute amplitude;
 * keeps a small pad so consonants are not clipped. All-silence returns
 * empty with trimmed flags set — caller should reject as no voice.
 */
export function trimSilence(
  pcm: Float32Array,
  sampleRate: number,
  // 0.01, not 0.02: a quiet elder voice peaking at 0.02 was trimmed
  // as all-silence in the Build 28 sweep.
  threshold = 0.01,
  padMs = 80,
): { pcm: Float32Array; startMs: number; endMs: number; allSilence: boolean } {
  let first = -1;
  let last = -1;
  for (let i = 0; i < pcm.length; i++) {
    if (Math.abs(pcm[i]) >= threshold) {
      if (first < 0) first = i;
      last = i;
    }
  }
  if (first < 0)
    return { pcm: new Float32Array(0), startMs: 0, endMs: 0, allSilence: true };
  const pad = Math.floor((padMs / 1000) * sampleRate);
  const start = Math.max(0, first - pad);
  const end = Math.min(pcm.length, last + 1 + pad);
  return {
    pcm: pcm.slice(start, end),
    startMs: (start / sampleRate) * 1000,
    endMs: (end / sampleRate) * 1000,
    allSilence: false,
  };
}

/**
 * Loudness normalization gain: bring RMS to target, never push peak
 * past ceiling. Returns gain to apply at playback (non-destructive).
 */
export function normalizationGain(
  pcm: Float32Array,
  targetRms = 0.12,
  peakCeiling = 0.89,
): number {
  if (pcm.length === 0) return 1;
  let sum = 0;
  let peak = 0;
  for (const v of pcm) {
    sum += v * v;
    peak = Math.max(peak, Math.abs(v));
  }
  const rms = Math.sqrt(sum / pcm.length);
  if (rms === 0 || peak === 0) return 1;
  return Math.min(targetRms / rms, peakCeiling / peak);
}

/** Waveform peaks for UI: max abs amplitude per bucket, 0..1. */
export function waveformPeaks(pcm: Float32Array, buckets = 64): number[] {
  if (pcm.length === 0 || buckets <= 0) return [];
  const out: number[] = [];
  const per = pcm.length / buckets;
  for (let b = 0; b < buckets; b++) {
    let peak = 0;
    const from = Math.floor(b * per);
    const to = Math.min(pcm.length, Math.floor((b + 1) * per));
    for (let i = from; i < to; i++) peak = Math.max(peak, Math.abs(pcm[i]));
    out.push(Math.min(1, peak));
  }
  return out;
}

/**
 * Playback scheduling into route/capsule timeline: the elder line plays
 * once, starting one matra before the first sam (a voice opening the
 * mehfil), ducking the theka underneath. Data for Worker 1/engine.
 */
export function elderPlaybackPlan(
  routeStartSamMs: number,
  durationMs: number,
  matraMs: number,
): { startMs: number; endMs: number; thekaDuckGain: number } {
  const startMs = routeStartSamMs - matraMs;
  return { startMs, endMs: startMs + durationMs, thekaDuckGain: 0.35 };
}

export type ElderVoiceState = "empty" | "present" | "deleted";

/**
 * Delete/replace semantics: creator may replace (old line discarded,
 * never kept) or delete (gone, state deleted, playback plan null).
 * No auto-record path exists in this module by design.
 */
export class ElderVoiceSlot {
  private meta: ElderVoiceMeta | null = null;
  private state: ElderVoiceState = "empty";

  get currentState(): ElderVoiceState {
    return this.state;
  }
  get current(): ElderVoiceMeta | null {
    return this.state === "present" ? this.meta : null;
  }

  /** Deliberate user action only. Validates before accepting. */
  set(meta: ElderVoiceMeta): ElderValidation {
    const result = validateElderVoice(meta);
    if (!result.ok) return result;
    this.meta = meta; // replace discards the previous line entirely
    this.state = "present";
    return result;
  }

  delete(): void {
    this.meta = null;
    this.state = "deleted";
  }
}

/**
 * MediaRecorder mime fallback across browsers: Chrome/Android produce
 * webm/opus, iOS Safari mp4/aac, some Firefox ogg. Pick the first the
 * browser claims to support; null means let the browser default and
 * validate whatever it produces with validateElderVoice.
 */
export const RECORDER_MIME_CANDIDATES: readonly string[] = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
  "audio/ogg",
];

export function pickRecorderMime(
  isTypeSupported: (mime: string) => boolean,
): string | null {
  for (const mime of RECORDER_MIME_CANDIDATES) {
    try {
      if (isTypeSupported(mime)) return mime;
    } catch {
      // Some browsers throw instead of returning false; keep walking.
    }
  }
  return null;
}
