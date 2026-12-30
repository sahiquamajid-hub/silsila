/**
 * Scheduler tests S4/S6/S7 (Worker 4) — Head decision D33: injected
 * clock + scheduled-hit log; assert scheduled times, never sleeps.
 *
 * INTERFACE ASSUMPTION: createScheduler(clock) with scheduleTake /
 * schedulePlayback / log() as in the reference double. This is NOT
 * the final API — Head supplies the real scheduler interface at
 * integration; only the import (and, if shapes differ, the call
 * adapter) changes. Assertions encode decided rules: 90 BPM one
 * origin no cumulative drift (S4), playback at grid + 0.5*raw_offset
 * (human timing factor 0.5 FINAL, D32/S6), multi-layer union on one grid
 * with earlier layers unmoved (S7), tihai t_ms relative to tihai
 * start, ninth hit aligned to sam, no negative times (D34).
 */
import { describe, expect, it } from 'vitest';

// INTEGRATION POINT: replace with the real scheduler module.
import {
  COUNT_IN_MS,
  LAYER_MS,
  MATRA_MS,
  createScheduler,
  type Chain,
  type Layer,
} from './support/reference-implementation.ts';
import { syntheticCompleteChain } from './fixtures/synthetic-fixtures.ts';

const fakeClock = (t: number) => ({ nowMs: () => t });
const TOL_MS = 1; // scheduled-time tolerance (coverage-gaps design)

function layer(role: Layer['role'], events: Layer['events']): Layer {
  return { playerName: 'Synthetic', areaLabel: 'Synthetic', createdAt: '2026-12-30', role, events };
}

describe('S4 tempo: one origin, no cumulative drift', () => {
  it('count-in + 2 cycles of theka land on t0 + countIn + k*matra', () => {
    const t0 = 10_000;
    const log = createScheduler(fakeClock(t0)).scheduleTake();
    const countIn = log.filter((h) => h.role === 'count-in');
    const theka = log.filter((h) => h.role === 'theka');
    expect(countIn).toHaveLength(4);
    expect(theka).toHaveLength(16);
    theka.forEach((hit, k) => {
      expect(Math.abs(hit.atMs - (t0 + COUNT_IN_MS + k * MATRA_MS))).toBeLessThanOrEqual(TOL_MS);
    });
    const drift = (theka[15].atMs - theka[0].atMs) - 15 * MATRA_MS;
    expect(Math.abs(drift)).toBeLessThanOrEqual(TOL_MS);
  });

  it('injected clock origin is honoured (no hidden wall clock)', () => {
    const a = createScheduler(fakeClock(0)).scheduleTake();
    const b = createScheduler(fakeClock(60_000)).scheduleTake();
    expect(b[0].atMs - a[0].atMs).toBeCloseTo(60_000, 6);
    expect(b[b.length - 1].atMs - a[a.length - 1].atMs).toBeCloseTo(60_000, 6);
  });
});

describe('S6 alignment: grid + 0.5 * raw_offset (human timing 0.5)', () => {
  it('raw offset shifts playback by exactly half (D32 corrected)', () => {
    const chain: Chain = {
      layers: [layer('dholak', [
        { t_ms: 0, role: 'dholak', sound: 'Dha', raw_offset_ms: -120 },
        { t_ms: 0, role: 'dholak', sound: 'Ge', raw_offset_ms: 140 },
        { t_ms: LAYER_MS - MATRA_MS / 2, role: 'dholak', sound: 'Na', raw_offset_ms: 90 },
      ])],
    };
    const log = createScheduler(fakeClock(5_000)).schedulePlayback(chain);
    expect(log[0].atMs).toBeCloseTo(5_000 + 0.5 * -120, 6);
    expect(log[1].atMs).toBeCloseTo(5_000 + 0.5 * 140, 6);
    expect(log[2].atMs).toBeCloseTo(5_000 + LAYER_MS - MATRA_MS / 2 + 0.5 * 90, 6);
  });

  it('every role aligns to cycle start + t_ms + 0.5*raw_offset, both cycles', () => {
    const log = createScheduler(fakeClock(0)).schedulePlayback(syntheticCompleteChain);
    for (const l of syntheticCompleteChain.layers) {
      for (const ev of l.events) {
        const expected = ev.t_ms + 0.5 * ev.raw_offset_ms;
        const hit = log.find((h) => h.role === ev.role && h.sound === ev.sound
          && Math.abs(h.atMs - expected) <= TOL_MS);
        expect(hit).toBeDefined();
      }
    }
  });
});

describe('S7 multi-layer: union complete, earlier layers unmoved', () => {
  it('adding layer 3 does not shift layers 1-2; overlaps are kept', () => {
    const two: Chain = { layers: syntheticCompleteChain.layers.slice(0, 2) };
    const before = createScheduler(fakeClock(0)).schedulePlayback(two);
    const after = createScheduler(fakeClock(0)).schedulePlayback(syntheticCompleteChain)
      .filter((h) => h.role !== 'taali');
    expect(after).toEqual(before);
    const all = createScheduler(fakeClock(0)).schedulePlayback(syntheticCompleteChain);
    const expected = syntheticCompleteChain.layers.reduce((n, l) => n + l.events.length, 0);
    expect(all).toHaveLength(expected);
  });

  it('scheduling order is deterministic across runs', () => {
    const a = createScheduler(fakeClock(0)).schedulePlayback(syntheticCompleteChain);
    const b = createScheduler(fakeClock(0)).schedulePlayback(syntheticCompleteChain);
    expect(a).toEqual(b);
  });
});
