import { describe, expect, it } from 'vitest';
// Real-module swap 2027-01-01 (batch 3): buildPlaybackSchedule and
// LAYER_MS from the real audio modules. Event sounds here are engine
// case (Dha/Ge/taali) because the schedule consumes adapter-converted
// events; stored sounds stay lowercase (see constants-evidence).
import { buildPlaybackSchedule } from '../src/audio/schedule.ts';
import { LAYER_MS } from '../src/audio/quantizer.ts';
import type { Role, Sound } from '../src/input/types.ts';

const ev = (t_ms: number, raw_offset_ms = 0, sound: Sound = 'Dha', role: Role = 'dholak') =>
  ({ t_ms, role, sound, raw_offset_ms });

describe('buildPlaybackSchedule (real module)', () => {
  it('ScheduledHit carries all evidenced fields', () => {
    const [hit] = buildPlaybackSchedule([{ events: [ev(0)] }], 1000);
    expect(Object.keys(hit).sort()).toEqual(
      ['atMs', 'cycleIndex', 'layerIndex', 'onBoundarySam', 'pan', 'role', 'sound']);
    expect(hit.atMs).toBe(1000);
  });
  it('sort by atMs, tie broken by layerIndex', () => {
    const hits = buildPlaybackSchedule([
      { events: [ev(667), ev(0)] },
      { events: [ev(0, 0, 'taali', 'taali')] },
    ], 0);
    expect(hits.map((h) => [h.atMs, h.layerIndex])).toEqual([[0, 0], [0, 1], [667, 0]]);
  });
  it('onBoundarySam true on grid-32 float LAYER_MS', () => {
    const [hit] = buildPlaybackSchedule([{ events: [ev(LAYER_MS)] }], 0);
    expect(hit.onBoundarySam).toBe(true);
  });
  it('BUG-002 impact: stored closing-sam 10666 gives onBoundarySam false', () => {
    const [hit] = buildPlaybackSchedule([{ events: [ev(10666)] }], 0);
    expect(hit.onBoundarySam).toBe(false); // until Head reconciles BUG-002
  });
  it('pan on every hit from panForLayer (3 layers -0.35/0/+0.35)', () => {
    const hits = buildPlaybackSchedule([
      { events: [ev(0)] }, { events: [ev(0)] }, { events: [ev(0)] },
    ], 0);
    expect(hits.map((h) => h.pan)).toEqual([-0.35, 0, 0.35]);
  });
  it('human timing default applies half raw offset; grid ignores it', () => {
    const layers = [{ events: [ev(1000, 140), ev(1000, -120, 'Ge')] }];
    const human = buildPlaybackSchedule(layers, 5000);
    expect(human.map((h) => h.atMs)).toEqual([5940, 6070]);
    const grid = buildPlaybackSchedule(layers, 5000, 1, 'grid');
    expect(grid.map((h) => h.atMs)).toEqual([6000, 6000]);
  });
});
