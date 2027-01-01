/**
 * Scheduler tests S4/S6/S7 (Worker 4) — real-module swap 2027-01-01
 * (QA batch 4). The double's createScheduler(clock) does not exist in
 * the real app; the real surfaces are:
 * - thekaInWindow (src/audio/clock.ts): pure take timeline, samSec
 *   anchor, count-in matras flagged, groove microtiming per matra.
 * - buildPlaybackSchedule (src/audio/schedule.ts): playback at
 *   grid + 0.5*raw_offset (human timing 0.5 FINAL).
 * Legitimate differences: times are audio-clock seconds in
 * thekaInWindow (converted to ms here); theka hits carry groove
 * offsets (+-10 ms, identical every cycle — character, not drift), so
 * spacing is matra + offset delta, asserted exactly; playback hits
 * carry pan, which re-centres when a layer is added, so S7 compares
 * time/role/sound, not whole hit objects. Stored fixture sounds are
 * lowercase; the engine-case conversion below mirrors
 * src/integration/realAdapters.ts toEngineEvents (that adapter line
 * itself stays UNVERIFIED, as noted in batch 3).
 */
import { describe, expect, it } from 'vitest';
import { thekaInWindow, thekaOffsetMs } from '../src/audio/clock.ts';
import { buildPlaybackSchedule } from '../src/audio/schedule.ts';
import {
  COUNT_IN_MS,
  LAYER_MS,
  MATRA_MS,
} from '../src/audio/quantizer.ts';
import { syntheticCompleteChain } from './fixtures/synthetic-fixtures.ts';
import type { LayerEvent, Role, Sound } from '../src/input/types.ts';

const TOL_MS = 1;

function engineEvents(events: readonly { t_ms: number; role: Role; sound: string; raw_offset_ms: number }[]): LayerEvent[] {
  return events.map((e) => ({
    t_ms: e.t_ms,
    role: e.role,
    sound: (e.sound === 'taali'
      ? 'taali'
      : e.sound.charAt(0).toUpperCase() + e.sound.slice(1)) as Sound,
    raw_offset_ms: e.raw_offset_ms,
  }));
}

function takeLog(samMs: number) {
  const samSec = samMs / 1000;
  return thekaInWindow(
    samSec,
    samSec - COUNT_IN_MS / 1000,
    samSec + LAYER_MS / 1000,
    4,
  ).map((h) => ({ ...h, atMs: h.whenSec * 1000 }));
}

describe('S4 tempo: one origin, no cumulative drift (real thekaInWindow)', () => {
  it('count-in + 2 cycles of theka land on sam + k*matra + groove offset', () => {
    const samMs = 10_000 + COUNT_IN_MS;
    const log = takeLog(samMs);
    const countIn = log.filter((h) => h.countIn);
    const theka = log.filter((h) => !h.countIn);
    expect(countIn).toHaveLength(4);
    expect(theka).toHaveLength(16);
    theka.forEach((hit, k) => {
      const expected = samMs + k * MATRA_MS + thekaOffsetMs(hit.matraIndex);
      expect(Math.abs(hit.atMs - expected)).toBeLessThanOrEqual(TOL_MS);
    });
    // No cumulative drift: span is 15 matras plus the groove delta
    // between matra 8 and sam, identical every cycle.
    const drift = (theka[15].atMs - theka[0].atMs)
      - 15 * MATRA_MS
      - (thekaOffsetMs(theka[15].matraIndex) - thekaOffsetMs(theka[0].matraIndex));
    expect(Math.abs(drift)).toBeLessThanOrEqual(TOL_MS);
  });

  it('sam anchor origin is honoured (no hidden wall clock)', () => {
    const a = takeLog(COUNT_IN_MS);
    const b = takeLog(60_000 + COUNT_IN_MS);
    expect(b[0].atMs - a[0].atMs).toBeCloseTo(60_000, 6);
    expect(b[b.length - 1].atMs - a[a.length - 1].atMs).toBeCloseTo(60_000, 6);
  });
});

describe('S6 alignment: grid + 0.5 * raw_offset (real buildPlaybackSchedule)', () => {
  it('raw offset shifts playback by exactly half (human timing 0.5)', () => {
    const events: LayerEvent[] = [
      { t_ms: 0, role: 'dholak', sound: 'Dha', raw_offset_ms: -120 },
      { t_ms: 0, role: 'dholak', sound: 'Ge', raw_offset_ms: 140 },
      { t_ms: LAYER_MS - MATRA_MS / 2, role: 'dholak', sound: 'Na', raw_offset_ms: 90 },
    ];
    const log = buildPlaybackSchedule([{ events }], 5_000);
    expect(log[0].atMs).toBeCloseTo(5_000 + 0.5 * -120, 6);
    expect(log[1].atMs).toBeCloseTo(5_000 + 0.5 * 140, 6);
    expect(log[2].atMs).toBeCloseTo(5_000 + LAYER_MS - MATRA_MS / 2 + 0.5 * 90, 6);
  });

  it('every role aligns to cycle start + t_ms + 0.5*raw_offset', () => {
    const layers = syntheticCompleteChain.layers.map((l) => ({
      events: engineEvents(l.events),
    }));
    const log = buildPlaybackSchedule(layers, 0);
    for (const layer of layers) {
      for (const ev of layer.events) {
        const expected = ev.t_ms + 0.5 * ev.raw_offset_ms;
        const hit = log.find((h) => h.role === ev.role && h.sound === ev.sound
          && Math.abs(h.atMs - expected) <= TOL_MS);
        expect(hit).toBeDefined();
      }
    }
  });
});

describe('S7 multi-layer: union complete, earlier layers unmoved', () => {
  it('adding layer 3 does not shift layers 1-2 times; overlaps are kept', () => {
    const layers = syntheticCompleteChain.layers.map((l) => ({
      events: engineEvents(l.events),
    }));
    const shape = (hits: ReturnType<typeof buildPlaybackSchedule>) =>
      hits.map((h) => [h.atMs, h.role, h.sound, h.layerIndex]);
    const before = buildPlaybackSchedule(layers.slice(0, 2), 0);
    const after = buildPlaybackSchedule(layers, 0)
      .filter((h) => h.role !== 'taali');
    expect(shape(after)).toEqual(shape(before));
    const all = buildPlaybackSchedule(layers, 0);
    const expected = layers.reduce((n, l) => n + l.events.length, 0);
    expect(all).toHaveLength(expected);
  });

  it('scheduling order is deterministic across runs', () => {
    const layers = syntheticCompleteChain.layers.map((l) => ({
      events: engineEvents(l.events),
    }));
    expect(buildPlaybackSchedule(layers, 0))
      .toEqual(buildPlaybackSchedule(layers, 0));
  });
});
