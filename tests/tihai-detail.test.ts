import { describe, expect, it } from 'vitest';
// Integration: audio/tihai.ts checkTihai via real-adapter.
// Evidence Head-supplied; real run UNVERIFIED.
import { checkTihaiDetailed, MATRA_MS } from './support/reference-implementation.ts';

const SEQ = ['Dha', 'Ge', 'Na', 'Dha', 'Ge', 'Na', 'Dha', 'Ge', 'Na'];
const hits = (mutate?: (h: { sound: string; t_ms: number }[]) => void) => {
  const h = SEQ.map((sound, i) => ({ sound, t_ms: i * MATRA_MS }));
  mutate?.(h);
  return h;
};

describe('checkTihaiDetailed statuses (evidence)', () => {
  it('perfect tihai: all hit, sequence correct, final on sam, complete', () => {
    const r = checkTihaiDetailed(hits(), 0);
    expect(r.results.map((x) => x.status)).toEqual(Array(9).fill('hit'));
    expect(r.sequenceCorrect).toBe(true);
    expect(r.finalOnSam).toBe(true);
    expect(r.complete).toBe(true);
    expect(r.results[8].expectedSound).toBe('Na');
    expect(r.results[8].expectedAtMs).toBeCloseTo(8 * MATRA_MS, 6);
  });
  it('missing in the middle breaks the sequence', () => {
    const r = checkTihaiDetailed(hits().slice(0, 4), 0);
    expect(r.results[4].status).toBe('missing');
    expect(r.results[8].status).toBe('missing');
    expect(r.sequenceCorrect).toBe(false);
    expect(r.complete).toBe(false);
  });
  it('wrong sound breaks the sequence even on time', () => {
    const r = checkTihaiDetailed(hits((h) => { h[1].sound = 'Na'; }), 0);
    expect(r.results[1].status).toBe('wrong-sound');
    expect(r.sequenceCorrect).toBe(false);
    expect(r.complete).toBe(false);
  });
  it('off-time earlier hit does not break sequence; complete if final on sam', () => {
    const r = checkTihaiDetailed(hits((h) => { h[2].t_ms += 250; }), 0);
    expect(r.results[2].status).toBe('off-time');
    expect(r.sequenceCorrect).toBe(true);
    expect(r.complete).toBe(true);
  });
  it('final hit 166ms late still on sam; 167ms late is outside', () => {
    expect(checkTihaiDetailed(hits((h) => { h[8].t_ms += 166; }), 0).finalOnSam).toBe(true);
    expect(checkTihaiDetailed(hits((h) => { h[8].t_ms += 166; }), 0).complete).toBe(true);
    expect(checkTihaiDetailed(hits((h) => { h[8].t_ms += 167; }), 0).finalOnSam).toBe(false);
    expect(checkTihaiDetailed(hits((h) => { h[8].t_ms += 167; }), 0).complete).toBe(false);
  });
  it('timingScore only over right-sound hits; null when none', () => {
    const r = checkTihaiDetailed(hits((h) => { h[0].sound = 'Ge'; }), 0);
    expect(r.timingScore).not.toBeNull();
    const none = checkTihaiDetailed([], 0);
    expect(none.timingScore).toBeNull();
    expect(none.complete).toBe(false);
  });
});
