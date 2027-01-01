/**
 * TEST DOUBLE ONLY — not product code, do not ship in the app.
 *
 * Worker 4 does not have the exact shared type definitions or product
 * modules yet. These tests therefore run against this small reference
 * implementation of the fixed rules, so the cases themselves are
 * executable and verified. At integration, Head replaces the imports
 * in the test files with the real modules (one import line per file,
 * marked INTEGRATION POINT) and deletes this file. Any test that then
 * fails is a real finding about the product, not about this double.
 *
 * RULES (docs/decision-log.md; A6/A8/playback corrected by Head to
 * locked backend contracts. A1-A5, A7, T6, scheduler interface are
 * PENDING contract cross-check with Worker 2/3 — UNVERIFIED, not
 * decided, until that evidence exists):
 *  A1 t_ms is the quantized grid time; raw_offset_ms = raw - quantized.
 *  A2 Quantizer tie at exactly quarter-matra snaps to the LATER grid
 *     point.
 *  A3 Hits during count-in or at/after the end of 2 cycles are
 *     rejected (not stored). A hit that would snap past the layer end
 *     is rejected too.
 *  A4 Tihai spacing is one matra between hits, so the 9 hits span
 *     8 matras and hit 9 lands on sam.
 *  A5 Function names/shapes below are the test-facing interface only;
 *     Head decision: replace with real shared types at integration.
 *  A6 playerName/areaLabel: backend validation 1-40 chars (area: 18
 *     suggested chips + free-text label only), no control/bidi chars.
 *     Script/HTML-like strings are stored verbatim
 *     as data and escaped at display time, never executed or stripped.
 *  D29 Event count cap 64 per layer (Head-confirmed real contract;
 *  corrected from assumed 512); duplicate timestamps are
 *     allowed (test-plan Q12) but events must be sorted non-decreasing
 *     by t_ms — unsorted payloads are rejected, not silently reordered.
 *  A8 Elder voice line: backend cap governs — max 15 seconds, max
 *     512 KB, accepted types audio/webm, audio/mp4, audio/ogg only
 *     (Head correction; backend cap governs).
 *  T6 Off-grid tihai is accepted quantized with retry/skip choice;
 *     no hard gate (UX behaviour, manual QA).
 *  Playback human timing factor 0.5 FINAL: scheduled at quantized
 *     grid + 0.5 * raw_offset_ms; raw timing preserved as data.
 *  Scheduler tests use an injected clock + scheduled-hit log.
 */

export const BPM = 90;
export const MATRA_MS = 60_000 / BPM; // 666.666...
export const HALF_MATRA_MS = MATRA_MS / 2;
export const COUNT_IN_BEATS = 4;
export const CYCLES_PER_LAYER = 2;
export const MATRAS_PER_CYCLE = 8;
export const LAYER_MS = CYCLES_PER_LAYER * MATRAS_PER_CYCLE * MATRA_MS;
export const COUNT_IN_MS = COUNT_IN_BEATS * MATRA_MS;

export const THEKA = ['Dha', 'Ge', 'Na', 'Ti', 'Na', 'Ka', 'Dhi', 'Na'] as const;
export const SAM_MATRA = 1;
export const KHALI_MATRA = 5;

export const ROLE_SOUNDS = {
  dholak: ['Dha', 'Ge', 'Na'],
  harmonium: ['Sa', 'Re', 'Ga', 'Pa'],
  taali: ['taali'], // Head decision: taali sound is exactly "taali"
} as const;

export type Role = keyof typeof ROLE_SOUNDS;

export interface LayerEvent {
  t_ms: number;
  role: Role;
  sound: string;
  raw_offset_ms: number;
}

export interface Layer {
  playerName: string;
  areaLabel: string;
  createdAt: string;
  role: Role;
  events: LayerEvent[];
  // internal fields (id, chain reference, ...) may exist in the real
  // backend type; tests must not assert their absence.
  [internal: string]: unknown;
}

export interface Chain {
  layers: Layer[];
  isExample?: boolean;
  // Tihai storage shape is PENDING (D34): not confirmed against
  // Worker 2/3 contracts / shared types v1, so no field is invented
  // here. Worker 2 contract: guided landing, grid-32 boundary sam,
  // backend layers locked.
}

/** Quantize a raw time (ms from cycle start) to the nearest half matra. */
export function quantizeHit(rawMs: number): { t_ms: number; raw_offset_ms: number } {
  if (!Number.isFinite(rawMs) || rawMs < 0) {
    throw new RangeError(`invalid hit time: ${rawMs}`);
  }
  // A2: Math.round ties go up, i.e. to the later grid point.
  const gridIndex = Math.round(rawMs / HALF_MATRA_MS);
  const t_ms = gridIndex * HALF_MATRA_MS;
  return { t_ms, raw_offset_ms: rawMs - t_ms }; // A1
}

/**
 * Quantize a hit recorded during a layer take.
 * rawMsFromCountInStart includes the 4-beat count-in.
 * Returns the stored event time relative to cycle 1 start, or null if
 * the hit is rejected (A3).
 */
export function quantizeLayerHit(
  rawMsFromCountInStart: number,
): { t_ms: number; raw_offset_ms: number } | null {
  const raw = rawMsFromCountInStart - COUNT_IN_MS;
  if (!Number.isFinite(raw) || raw < 0 || raw >= LAYER_MS) return null;
  const q = quantizeHit(raw);
  if (q.t_ms >= LAYER_MS) return null; // would snap past the end (A3)
  return q;
}

export function thekaAt(matra: number): string {
  if (!Number.isInteger(matra) || matra < 1 || matra > MATRAS_PER_CYCLE) {
    throw new RangeError(`matra out of range: ${matra}`);
  }
  return THEKA[matra - 1];
}

export function isSam(matra: number): boolean {
  return matra === SAM_MATRA;
}

export function isKhali(matra: number): boolean {
  return matra === KHALI_MATRA;
}

/**
 * Guided tihai schedule: Dha Ge Na x3, ninth hit on sam.
 * spacingMs defaults to one matra (Head decision A4).
 */
export function tihaiSchedule(
  samMs: number,
  spacingMs: number = MATRA_MS,
): { sound: string; t_ms: number }[] {
  const sounds = ['Dha', 'Ge', 'Na', 'Dha', 'Ge', 'Na', 'Dha', 'Ge', 'Na'];
  return sounds.map((sound, i) => ({
    sound,
    t_ms: samMs - (sounds.length - 1 - i) * spacingMs,
  }));
}

export function normalizePlayerName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export const MAX_NAME_CHARS = 40; // A6 backend validation 1-40 chars (Head correction)
export const MAX_EVENTS_PER_LAYER = 64; // D29 decided: real MAX_EVENTS 64 (correction from assumed 512)
export const ELDER_VOICE_LIMITS: {
  maxDurationSec: number;
  maxBytes: number;
  allowedTypes: string[];
} = {
  maxDurationSec: 15, // A8 backend cap (Head correction)
  maxBytes: 512 * 1024, // A8 backend cap: 512 KB
  allowedTypes: ['audio/webm', 'audio/mp4', 'audio/ogg'],
};

export const HUMAN_TIMING_FACTOR = 0.5; // FINAL locked (Head correction)

/** Escape user text for HTML display; stored value stays verbatim (A6). */
export function escapeForDisplay(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Structural validation of an untrusted layer payload. Returns errors. */
export function validateLayerPayload(payload: unknown): string[] {
  const errors: string[] = [];
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return ['payload must be an object'];
  }
  const p = payload as Record<string, unknown>;
  for (const field of ['playerName', 'areaLabel', 'createdAt', 'role', 'events']) {
    if (!(field in p)) errors.push(`missing field: ${field}`);
  }
  for (const field of ['playerName', 'areaLabel'] as const) {
    const v = p[field];
    if (field in p) {
      if (typeof v !== 'string' || !v.trim()) errors.push(`${field} must be a non-empty string`);
      else if (v.trim().length > MAX_NAME_CHARS) errors.push(`${field} too long`);
      else if (/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/.test(v)) {
        errors.push(`${field} must not contain control/bidi characters`);
      }
    }
  }
  if ('createdAt' in p && (typeof p.createdAt !== 'string' || Number.isNaN(Date.parse(p.createdAt)))) {
    errors.push('createdAt must be a valid date string');
  }
  const role = p.role;
  const allowed = typeof role === 'string'
    ? (ROLE_SOUNDS[role as Role] as readonly string[] | undefined)
    : undefined;
  if ('role' in p && !allowed) errors.push(`unknown role: ${String(role)}`);
  if ('events' in p) {
    if (!Array.isArray(p.events)) {
      errors.push('events must be an array');
    } else {
      if (p.events.length === 0) errors.push('empty layer: play something first');
      if (p.events.length > MAX_EVENTS_PER_LAYER) errors.push('too many events');
      let prev = -Infinity;
      p.events.forEach((e, i) => {
        if (!e || typeof e !== 'object') { errors.push(`events[${i}] must be an object`); return; }
        const ev = e as Record<string, unknown>;
        for (const f of ['t_ms', 'role', 'sound', 'raw_offset_ms']) {
          if (!(f in ev)) errors.push(`events[${i}] missing ${f}`);
        }
        if (typeof ev.t_ms !== 'number' || !Number.isFinite(ev.t_ms) || ev.t_ms < 0 || ev.t_ms >= LAYER_MS) {
          errors.push(`events[${i}].t_ms out of range`);
        } else {
          if (ev.t_ms < prev) errors.push('events must be sorted by t_ms'); // A7
          prev = ev.t_ms;
        }
        if (typeof ev.raw_offset_ms !== 'number' || !Number.isFinite(ev.raw_offset_ms)
            || Math.abs(ev.raw_offset_ms) > HALF_MATRA_MS / 2 + 1) {
          errors.push(`events[${i}].raw_offset_ms out of range`);
        }
        if (ev.role !== role) errors.push(`events[${i}] role does not match layer role`);
        if (allowed && (typeof ev.sound !== 'string' || !allowed.includes(ev.sound))) {
          errors.push(`events[${i}] sound not valid for role`);
        }
      });
    }
  }
  // No audio field other than the elder voice line (A8 limits decided).
  for (const key of Object.keys(p)) {
    if (/audio/i.test(key) && key !== 'elderVoiceLine') {
      errors.push(`unexpected audio field: ${key}`);
    }
  }
  if ('elderVoiceLine' in p && p.elderVoiceLine !== null
      && typeof p.elderVoiceLine !== 'string') {
    errors.push('elderVoiceLine must be a string reference or null');
  }
  return errors;
}

export type AddLayerResult =
  | { ok: true; chain: Chain }
  | { ok: false; reason: string };

function validateLayer(layer: Layer): string | null {
  const errors = validateLayerPayload(layer);
  return errors.length ? errors[0] : null;
}

/**
 * Add a layer. Rules: valid non-empty single-role layer; same
 * normalized playerName cannot add twice in a row (different name on
 * the same device is fine — device is not checked); any area may
 * answer any area; earlier layers are never modified; if the caller
 * based their layer on a stale layer count (concurrent add), the
 * first accepted layer wins and this returns a clear rejection.
 */
export function addLayer(
  chain: Chain,
  layer: Layer,
  basedOnLayerCount: number = chain.layers.length,
): AddLayerResult {
  const invalid = validateLayer(layer);
  if (invalid) return { ok: false, reason: invalid };
  if (basedOnLayerCount !== chain.layers.length) {
    return { ok: false, reason: 'chain updated / role already taken' };
  }
  const last = chain.layers[chain.layers.length - 1];
  if (last && normalizePlayerName(last.playerName) === normalizePlayerName(layer.playerName)) {
    return { ok: false, reason: 'same player cannot add two layers in a row' };
  }
  // Earlier layers locked: return a new chain, never mutate the input.
  return { ok: true, chain: { ...chain, layers: [...chain.layers, layer] } };
}

/** Example mehfil must be non-destructive to play or to start from. */
export function playExample(example: Chain): Chain {
  return structuredClone(example);
}

export function startOwnChainFromExample(example: Chain): Chain {
  void example;
  return { layers: [] };
}

const FORBIDDEN_PAYLOAD_KEYS = [
  'latitude', 'longitude', 'lat', 'lng', 'coordinates', 'address',
  'exactLocation', 'image', 'frame', 'video', 'photo',
];

/**
 * Privacy checks that code can settle: a stored layer payload carries
 * no location/image/frame fields anywhere, events have exactly the
 * four agreed fields, and the only audio-ish field allowed is the
 * elder voice line reference.
 */
export function findPrivacyViolations(payload: unknown): string[] {
  const violations: string[] = [];
  const walk = (node: unknown, path: string): void => {
    if (Array.isArray(node)) {
      node.forEach((v, i) => walk(v, `${path}[${i}]`));
      return;
    }
    if (node && typeof node === 'object') {
      for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
        if (FORBIDDEN_PAYLOAD_KEYS.includes(key)) {
          violations.push(`forbidden field ${path}.${key}`);
        }
        if (/audio/i.test(key) && key !== 'elderVoiceLine') {
          violations.push(`unexpected audio field ${path}.${key}`);
        }
        walk(value, `${path}.${key}`);
      }
    }
  };
  walk(payload, '$');
  return violations;
}

export function eventFieldNames(event: LayerEvent): string[] {
  return Object.keys(event).sort();
}

// --- Scheduler (interface pending D33; playback factor 0.5 FINAL) ----
// INTERFACE ASSUMPTION (final API comes from Head at integration):
// the scheduler takes an injected clock and exposes a scheduled-hit
// log, so tests assert scheduled times deterministically — never
// wall-clock sleeps. Playback uses human timing factor 0.5 (D32
// corrected): scheduled at grid + 0.5 * raw_offset_ms. Tihai origin
// and storage shape are PENDING contract confirmation (D34); the
// earlier tihai-origin statement is not decided.

export interface Clock {
  nowMs(): number;
}

export interface ScheduledHit {
  sound: string;
  role: Role | 'theka' | 'count-in' | 'tihai';
  atMs: number;
}

export interface Scheduler {
  /** Schedule count-in + theka for a layer take starting at startAtMs
   *  (defaults to the injected clock's now). Returns the hit log. */
  scheduleTake(startAtMs?: number): ScheduledHit[];
  /** Schedule stored layers for playback
   *  from cycle start startAtMs. Earlier layers never shift when a
   *  layer is added: every hit is startAtMs + its quantized t_ms. */
  schedulePlayback(chain: Chain, startAtMs?: number): ScheduledHit[];
  log(): ScheduledHit[];
}

export function createScheduler(clock: Clock): Scheduler {
  const hits: ScheduledHit[] = [];
  const sorted = () =>
    [...hits].sort((a, b) => a.atMs - b.atMs || a.role.localeCompare(b.role) || a.sound.localeCompare(b.sound));
  return {
    scheduleTake(startAtMs = clock.nowMs()) {
      for (let i = 0; i < COUNT_IN_BEATS; i++) {
        hits.push({ sound: 'count-in', role: 'count-in', atMs: startAtMs + i * MATRA_MS });
      }
      const cycleStart = startAtMs + COUNT_IN_MS;
      for (let k = 0; k < CYCLES_PER_LAYER * MATRAS_PER_CYCLE; k++) {
        hits.push({
          sound: THEKA[k % MATRAS_PER_CYCLE],
          role: 'theka',
          atMs: cycleStart + k * MATRA_MS, // one origin, no cumulative drift (S4)
        });
      }
      return sorted();
    },
    schedulePlayback(chain, startAtMs = clock.nowMs()) {
      for (const layer of chain.layers) {
        for (const ev of layer.events) {
          hits.push({ sound: ev.sound, role: ev.role, atMs: startAtMs + ev.t_ms + HUMAN_TIMING_FACTOR * ev.raw_offset_ms });
        }
      }
      return sorted();
    },
    log: sorted,
  };
}

/** Head-stated behaviour: <=1 layer -> 0; else linear -0.35..+0.35. */
export function panForLayer(layerIndex: number, layerCount: number): number {
  if (layerCount <= 1) return 0;
  return -0.35 + (layerIndex / (layerCount - 1)) * 0.7;
}

/**
 * D29 confirmed (Head): MAX_T_MS 10666, GRID_TOLERANCE_MS 2,
 * seen key t_ms:sound (same t_ms+sound rejected, different sound
 * allowed), MAX_EVENTS_BYTES 16384 JSON cap. 1..64 events,
 * exact keys raw_offset_ms/role/sound/t_ms, integer t_ms and
 * raw_offset_ms, t_ms in 0..10666, |raw_offset_ms| <= 167,
 * half-matra grid tolerance 2ms, unsorted t_ms rejected.
 */
export function validateEvents(events: unknown): string[] {
  const errors: string[] = [];
  if (!Array.isArray(events)) return ['events must be an array'];
  if (events.length < 1 || events.length > MAX_EVENTS_PER_LAYER) {
    errors.push('events must be 1..64');
  }
  if (JSON.stringify(events).length > 16384) errors.push('events JSON exceeds 16384 bytes');
  let prev = -Infinity;
  const seen = new Set<string>();
  events.forEach((e, i) => {
    if (!e || typeof e !== 'object') { errors.push(`events[${i}] must be an object`); return; }
    const keys = Object.keys(e as object).sort();
    if (keys.join(',') !== 'raw_offset_ms,role,sound,t_ms') {
      errors.push(`events[${i}] keys must be exactly raw_offset_ms,role,sound,t_ms`);
    }
    const ev = e as Record<string, unknown>;
    if (!Number.isInteger(ev.t_ms) || (ev.t_ms as number) < 0 || (ev.t_ms as number) > 10666) {
      errors.push(`events[${i}].t_ms must be an integer in range`);
    } else {
      const t = ev.t_ms as number;
      if (t < prev) errors.push('events must be sorted by t_ms');
      prev = t;
      const grid = Math.round(t / HALF_MATRA_MS) * HALF_MATRA_MS;
      if (Math.abs(t - grid) > 2) errors.push(`events[${i}].t_ms off half-matra grid`);
    }
    const seenKey = `${String(ev.t_ms)}:${String(ev.sound)}`;
    if (seen.has(seenKey)) errors.push(`events[${i}] duplicate t_ms:sound`);
    seen.add(seenKey);
    if (!Number.isInteger(ev.raw_offset_ms) || Math.abs(ev.raw_offset_ms as number) > 167) {
      errors.push(`events[${i}].raw_offset_ms must be an integer with abs <= 167`);
    }
  });
  return errors;
}

/**
 * D23 data-layer stored shape (Head evidence): buildEvent rounds
 * stored t_ms to integer half-matra grid, raw_offset_ms integer
 * clamped -167..167. Audio quantize t_ms is float grid time;
 * which stored shape is final is stated in the adapter, not here.
 */
export function buildEvent(rawMs: number, role: Role, sound: string): LayerEvent {
  const grid = Math.round(rawMs / HALF_MATRA_MS) * HALF_MATRA_MS;
  return {
    t_ms: Math.min(10666, Math.round(grid)), // closing-sam clamp (BUG-002)
    role,
    sound,
    raw_offset_ms: Math.max(-167, Math.min(167, Math.round(rawMs - grid))),
  };
}

/**
 * D26 tihai completion (Head evidence): correct 9-hit Dha Ge Na x3
 * sequence and final hit within +/-166.67ms of sam. Per-hit window
 * 200ms is feedback/score; earlier hits do not fail the tihai.
 * Miss -> retry, recorded layer never lost (UX, manual).
 */
export function checkTihai(
  hits: { sound: string; t_ms: number }[],
  samMs: number,
): { complete: boolean; finalOffsetMs: number | null } {
  const seq = ['Dha', 'Ge', 'Na', 'Dha', 'Ge', 'Na', 'Dha', 'Ge', 'Na'];
  if (hits.length !== 9 || hits.some((h, i) => h.sound !== seq[i])) {
    return { complete: false, finalOffsetMs: null };
  }
  const finalOffsetMs = hits[8].t_ms - samMs;
  return { complete: Math.abs(finalOffsetMs) <= 166.67, finalOffsetMs };
}

/** D27 evidence: 18 area chips; free-text 1-40, no control/bidi. */
export const AREA_LABELS = [
  'Clifton', 'DHA', 'Saddar', 'PECHS', 'Bahadurabad', 'Gulshan-e-Iqbal',
  'Gulistan-e-Johar', 'North Nazimabad', 'Nazimabad', 'Lyari', 'Korangi',
  'Landhi', 'Malir', 'Shah Faisal', 'Orangi', 'Kemari',
  'Karachi se bahar', 'Other',
] as const;

/** D27 evidence: stored sounds are lowercase. Tihai sequence is
 *  Dha/Ge/Na capitalised — case reconciliation UNVERIFIED (BUG-003). */
export const SOUNDS_BY_ROLE = {
  dholak: ['dha', 'ge', 'na'],
  harmonium: ['sa', 're', 'ga', 'pa'],
  taali: ['taali'],
} as const;

/** BUG-003 downgraded: integration/realAdapters.ts maps stored
 *  lowercase to engine capitalised; taali always lowercase.
 *  Real run verification still pending (UNVERIFIED). */
export function engineSound(stored: string): string {
  if (stored === 'taali') return 'taali';
  return stored.charAt(0).toUpperCase() + stored.slice(1);
}

/** Elder validation evidence: types webm/mp4/ogg after MIME
 *  normalise (codecs stripped, trim, lowercase); size 1..512*1024;
 *  durationMs integer 1..15000; magic-byte check on first 12 bytes
 *  (webm EBML 1A45DFA3, ogg "OggS", mp4 "ftyp" at offset 4).
 *  BUG-001 stays open until elderVoice limits are fixed. */
export function validateElderInput(input: {
  contentType: string; sizeBytes: number; durationMs: number;
  head: readonly number[];
}): string[] {
  const errors: string[] = [];
  const bare = input.contentType.split(';')[0].trim().toLowerCase();
  if (!['audio/webm', 'audio/mp4', 'audio/ogg'].includes(bare)) {
    errors.push('contentType must be audio/webm, audio/mp4 or audio/ogg');
  }
  if (!Number.isInteger(input.sizeBytes) || input.sizeBytes < 1 || input.sizeBytes > 512 * 1024) {
    errors.push('size must be 1..512KB');
  }
  if (!Number.isInteger(input.durationMs) || input.durationMs < 1 || input.durationMs > 15000) {
    errors.push('durationMs must be integer 1..15000');
  }
  const h = input.head;
  const magicOk =
    (bare === 'audio/webm' && h[0] === 0x1a && h[1] === 0x45 && h[2] === 0xdf && h[3] === 0xa3) ||
    (bare === 'audio/ogg' && String.fromCharCode(...h.slice(0, 4)) === 'OggS') ||
    (bare === 'audio/mp4' && String.fromCharCode(...h.slice(4, 8)) === 'ftyp');
  if (!magicOk) errors.push('magic bytes do not match contentType');
  return errors;
}

/** Name/area evidence (client mirror; server RPC authority,
 *  server verification BLOCKED (cloud)): trim, code-point count
 *  1..40, control <32 or 127 rejected, bidi overrides 8234-8238
 *  and isolates 8294-8297 rejected. */
export function validateText(text: string): string[] {
  const errors: string[] = [];
  const trimmed = text.trim();
  const points = [...trimmed];
  if (points.length < 1 || points.length > 40) errors.push('text must be 1..40 code points');
  for (const ch of points) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp < 32 || cp === 127) errors.push('control character not allowed');
    if ((cp >= 8234 && cp <= 8238) || (cp >= 8294 && cp <= 8297)) {
      errors.push('bidi control not allowed');
    }
  }
  return errors;
}

export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

/** validateLayerInput evidence: AND of role in ROLES,
 *  validateText(playerName), validateText(areaLabel),
 *  validateEvents(role, events) in the real module — the double's
 *  validateEvents takes events only; adapter bridges the arg.
 *  Client mirror; server RPC authority BLOCKED (cloud). */
export const ROLES = ['dholak', 'harmonium', 'taali'] as const;

export function validateLayerInput(input: {
  role: string; playerName: string; areaLabel: string; events: unknown;
}): string[] {
  const errors: string[] = [];
  if (!(ROLES as readonly string[]).includes(input.role)) errors.push('role must be one of ROLES');
  errors.push(...validateText(input.playerName));
  errors.push(...validateText(input.areaLabel));
  errors.push(...validateEvents(input.events));
  return errors;
}

/** D33 scheduler evidence: ScheduledHit fields atMs, role, sound,
 *  layerIndex, cycleIndex, onBoundarySam, pan. onBoundarySam true
 *  when t_ms equals LAYER_MS within 1e-6 — so stored closing-sam
 *  10666 yields false until BUG-002 is reconciled (Head-side fix).
 *  Sort by atMs then layerIndex. Pan from panForLayer per hit.
 *  Human timing default: grid + 0.5 * raw_offset_ms. */
export interface ScheduledHit {
  atMs: number; role: string; sound: string;
  layerIndex: number; cycleIndex: number;
  onBoundarySam: boolean; pan: number;
}

export function buildPlaybackSchedule(
  layers: readonly { events: readonly LayerEvent[] }[],
  startSamMs: number,
  cycles = 1,
  timing: 'human' | 'grid' = 'human',
): ScheduledHit[] {
  const hits: ScheduledHit[] = [];
  layers.forEach((layer, layerIndex) => {
    for (let cycleIndex = 0; cycleIndex < cycles; cycleIndex++) {
      for (const ev of layer.events) {
        const offset = timing === 'human' ? HUMAN_TIMING_FACTOR * ev.raw_offset_ms : 0;
        hits.push({
          atMs: startSamMs + cycleIndex * LAYER_MS + ev.t_ms + offset,
          role: ev.role, sound: ev.sound, layerIndex, cycleIndex,
          onBoundarySam: Math.abs(ev.t_ms - LAYER_MS) < 1e-6,
          pan: panForLayer(layerIndex, layers.length),
        });
      }
    }
  });
  return hits.sort((a, b) => a.atMs - b.atMs || a.layerIndex - b.layerIndex);
}

/** Quantizer coach evidence (internal maths only, never a public
 *  score/grade claim): timingScore 1 at offset 0, 0 at quarter-matra
 *  166.67ms and beyond (never below 0); timingBand |offset| <=50
 *  sam-perfect, <=100 in-the-taal, else close; summary empty ->
 *  count 0, means null; loopPositionMs maps grid-32 to 0 for
 *  playback without changing storage; isValidStoredTime 0..LAYER_MS. */
export function timingScore(offsetMs: number): number {
  return Math.max(0, 1 - Math.abs(offsetMs) / (MATRA_MS / 4));
}

export function timingBand(offsetMs: number): 'sam-perfect' | 'in-the-taal' | 'close' {
  const a = Math.abs(offsetMs);
  if (a <= 50) return 'sam-perfect';
  if (a <= 100) return 'in-the-taal';
  return 'close';
}

export function layerTimingSummary(events: readonly LayerEvent[]):
  { count: number; meanScore: number | null; meanAbsOffsetMs: number | null } {
  if (events.length === 0) return { count: 0, meanScore: null, meanAbsOffsetMs: null };
  const meanScore = events.reduce((s, e) => s + timingScore(e.raw_offset_ms), 0) / events.length;
  const meanAbsOffsetMs = events.reduce((s, e) => s + Math.abs(e.raw_offset_ms), 0) / events.length;
  return { count: events.length, meanScore, meanAbsOffsetMs };
}

export function loopPositionMs(tMs: number): number {
  return Math.abs(tMs - LAYER_MS) < 1e-6 ? 0 : tMs;
}

export function isValidStoredTime(tMs: number): boolean {
  return Number.isFinite(tMs) && tMs >= 0 && tMs <= LAYER_MS;
}

/** Tihai detail evidence: hits matched by index, not time. Each
 *  result index/expectedSound/expectedAtMs/status/offset_ms;
 *  status hit | wrong-sound | off-time (|offset|>200, right sound)
 *  | missing. Sequence correct when every status is hit or
 *  off-time. FinalOnSam: ninth sound Na within 166.67ms of
 *  sam+CYCLE_MS. Complete = sequenceCorrect && finalOnSam.
 *  timingScore only over right-sound hits, else null.
 *  (checkTihai above keeps the earlier samMs=next-sam call shape;
 *  adapter bridges.) */
export function checkTihaiDetailed(
  hits: { sound: string; t_ms: number }[],
  samMs: number,
) {
  const seq = ['Dha', 'Ge', 'Na', 'Dha', 'Ge', 'Na', 'Dha', 'Ge', 'Na'];
  const results = seq.map((expectedSound, index) => {
    const expectedAtMs = samMs + index * MATRA_MS;
    const hit = hits[index];
    if (!hit) return { index, expectedSound, expectedAtMs, status: 'missing', offset_ms: null };
    const offset_ms = hit.t_ms - expectedAtMs;
    const status = hit.sound !== expectedSound ? 'wrong-sound'
      : Math.abs(offset_ms) > 200 ? 'off-time' : 'hit';
    return { index, expectedSound, expectedAtMs, status, offset_ms };
  });
  const sequenceCorrect = results.every((r) => r.status === 'hit' || r.status === 'off-time');
  const ninth = hits[8];
  const finalOnSam = !!ninth && ninth.sound === 'Na'
    && Math.abs(ninth.t_ms - (samMs + 8 * MATRA_MS)) <= 166.67;
  const rightSound = results.filter((r) => r.status === 'hit' || r.status === 'off-time');
  const score = rightSound.length === 0 ? null
    : rightSound.reduce((s, r) => s + timingScore(r.offset_ms ?? 0), 0) / rightSound.length;
  return { results, sequenceCorrect, finalOnSam, complete: sequenceCorrect && finalOnSam, timingScore: score };
}

/** validateAppend error names (evidence): role-already-present,
 *  same-player-twice-in-a-row, mehfil-complete. */
export function validateAppend(
  existing: readonly { role: string; playerId: string }[],
  next: { role: string; playerId: string },
): string[] {
  const errors: string[] = [];
  if (existing.length >= 3) errors.push('mehfil-complete');
  if (existing.some((l) => l.role === next.role)) errors.push('role-already-present');
  const last = existing[existing.length - 1];
  if (last && last.playerId === next.playerId) errors.push('same-player-twice-in-a-row');
  return errors;
}

/** Theka groove evidence (internal quality, no public claim):
 *  THEKA Dha Ge Na Ti Na Ka Dhi Na; isSam index 0 mod 8, isKhali
 *  4 mod 8; sam velocity 1.0 offset 0, khali 0.55/0 lightest,
 *  others 0.6..0.85, offsets -4..+10ms; negative/large index wraps.
 *  Exact per-matra values beyond sam/khali UNVERIFIED. */
export const THEKA_GROOVE = [
  { velocity: 1.0, offsetMs: 0 }, { velocity: 0.7, offsetMs: 4 },
  { velocity: 0.8, offsetMs: 0 }, { velocity: 0.65, offsetMs: 6 },
  { velocity: 0.55, offsetMs: 0 }, { velocity: 0.75, offsetMs: 2 },
  { velocity: 0.85, offsetMs: -4 }, { velocity: 0.6, offsetMs: 10 },
] as const;

const wrap8 = (i: number) => ((i % 8) + 8) % 8;
export const isSamIndex = (i: number) => wrap8(i) === 0;
export const isKhaliIndex = (i: number) => wrap8(i) === 4;
export const thekaVelocity = (i: number) => THEKA_GROOVE[wrap8(i)].velocity;
export const thekaOffsetMs = (i: number) => THEKA_GROOVE[wrap8(i)].offsetMs;

/** D27 data shapes (evidence): ElderInput audio Blob/contentType/
 *  durationMs — duration declared, server enforces byte cap,
 *  duration server-side UNVERIFIED (stated in code). MehfilElder
 *  contentType/durationMs/bytes, no audio (fetched separately so
 *  state response stays small). ElderAudio adds ok/id/audioBase64. */
export const ELDER_INPUT_KEYS = ['audio', 'contentType', 'durationMs'] as const;
export const MEHFIL_ELDER_KEYS = ['bytes', 'contentType', 'durationMs'] as const;
export const ELDER_AUDIO_KEYS = ['audioBase64', 'bytes', 'contentType', 'durationMs', 'id', 'ok'] as const;
export const SILSILA_ERROR_CODES = [
  'VALIDATION', 'NOT_FOUND', 'LAYER_TAKEN', 'VERSION_CONFLICT',
  'SAME_PLAYER', 'TRY_LATER', 'NETWORK',
] as const;
