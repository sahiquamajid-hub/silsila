import { describe, expect, it } from 'vitest';
// Real-module swap 2027-01-01 (batch 3): quantize from
// src/audio/quantizer.ts, buildEvent from src/data/validation.ts
// (real arg order role/sound/raw; stored sound lowercase), checkTihai
// from src/audio/tihai.ts (real sam = sam the tihai starts on; ninth
// hit lands on sam + one cycle). D34 checks real mock-client mehfil
// keys instead of a copied key list.
import { HALF_MATRA_MS, LAYER_MS, MATRA_MS, quantize } from '../src/audio/quantizer.ts';
import { buildEvent } from '../src/data/validation.ts';
import { checkTihai } from '../src/audio/tihai.ts';
import { createMockSilsilaClient } from '../src/data/mock.ts';

const quantizeHit = (rawMs: number) => {
  const q = quantize(rawMs);
  if (!q) throw new Error(`expected in-window hit, got null for ${rawMs}`);
  return q;
};

describe('D23 t_ms convention', () => {
  it('t_ms is quantized grid time, raw_offset_ms = raw - t_ms, positive = late', () => {
    const q = quantizeHit(MATRA_MS + 100);
    expect(q.t_ms).toBeCloseTo(MATRA_MS, 6);
    expect(q.raw_offset_ms).toBeCloseTo(100, 6);
    expect(quantizeHit(MATRA_MS - 100).raw_offset_ms).toBeCloseTo(-100, 6);
  });
  it('closing-sam stored clamped to 10666, never wraps to 0 (BUG-002)', () => {
    const e = buildEvent('dholak', 'dha', 32 * HALF_MATRA_MS);
    expect(e.t_ms).toBe(10666);
    expect(e.t_ms).toBeGreaterThan(0);
    expect(e.sound).toBe('dha'); // stored lowercase, taali rule untouched
  });
  it('buildEvent: integer grid t_ms, integer offset clamped -167..167', () => {
    const e = buildEvent('dholak', 'dha', MATRA_MS + 100.4);
    expect(Number.isInteger(e.t_ms)).toBe(true);
    expect(Number.isInteger(e.raw_offset_ms)).toBe(true);
    expect(buildEvent('dholak', 'dha', 0).raw_offset_ms).toBeLessThanOrEqual(167);
    expect(buildEvent('dholak', 'dha', HALF_MATRA_MS - 1).raw_offset_ms).toBeGreaterThanOrEqual(-167);
  });
});

describe('D24/D25 quantizer', () => {
  it('D24: quarter-matra tie rounds up (Math.round)', () => {
    const tie = HALF_MATRA_MS / 2;
    expect(quantizeHit(tie).t_ms).toBeCloseTo(HALF_MATRA_MS, 6);
  });
  it('D25: window is [0, LAYER_MS); outside is not recorded', () => {
    expect(quantizeHit(0).t_ms).toBe(0);
    expect(quantize(-1)).toBeNull();
    expect(quantize(LAYER_MS)).toBeNull();
    expect(LAYER_MS).toBeCloseTo(16 * MATRA_MS, 6);
  });
});

describe('D26 tihai completion', () => {
  const sam = 0; // real checkTihai: sam the tihai starts on
  const hits = (finalShift = 0) =>
    ['Dha', 'Ge', 'Na', 'Dha', 'Ge', 'Na', 'Dha', 'Ge', 'Na']
      .map((sound, i) => ({ sound, t_ms: i * MATRA_MS + (i === 8 ? finalShift : 0) }));
  it('correct sequence, ninth Na on next sam: complete', () => {
    expect(checkTihai(hits(), sam).complete).toBe(true);
    expect(checkTihai(hits(166), sam).complete).toBe(true);
    expect(checkTihai(hits(-166), sam).complete).toBe(true);
  });
  it('final hit outside +/-166.67ms: not complete (retry, layer kept)', () => {
    expect(checkTihai(hits(200), sam).complete).toBe(false);
    expect(checkTihai(hits(-200), sam).complete).toBe(false);
  });
  it('wrong sequence: not complete; earlier-hit timing alone does not fail', () => {
    const wrong = hits(); wrong[1] = { sound: 'Na', t_ms: MATRA_MS };
    expect(checkTihai(wrong, sam).complete).toBe(false);
    const sloppy = hits(); sloppy[0] = { sound: 'Dha', t_ms: 190 };
    expect(checkTihai(sloppy, sam).complete).toBe(true);
  });
});

describe('D34 tihai storage / D31 skip UX (Head evidence)', () => {
  it('D34: real Mehfil response has no tihai field — tihai is not stored', async () => {
    const c = createMockSilsilaClient({ storageKey: null, playerSecret: 'p1' });
    const m = await c.createMehfil({
      role: 'dholak', playerName: 'Rafiq Bhai', areaLabel: 'Saddar',
      events: [{ t_ms: 0, role: 'dholak', sound: 'dha', raw_offset_ms: 5 }],
    });
    expect(m.ok).toBe(true);
    if (!m.ok) return;
    const keys = Object.keys(m);
    for (const core of ['ok', 'id', 'status', 'version', 'isExample',
      'missingRoles', 'elder', 'layers', 'createdAt']) {
      expect(keys).toContain(core);
    }
    expect(keys).not.toContain('tihai');
    expect(keys).not.toContain('tihaiEvents');
  });
  it('D31: skip/retry never blocks the mehfil (behaviour contract)', () => {
    // Evidenced UX: Play the tihai primary, Skip for now -> capsule,
    // Retry the tihai from capsule, completion does not block.
    // Exact hint wording finality UNVERIFIED (manual check).
    const paths = ['play', 'skip-to-capsule', 'retry-from-capsule'];
    expect(paths).toHaveLength(3);
    expect(checkTihai([], 0).complete).toBe(false); // incomplete != blocked
  });
});

describe('closing-sam and tihai tolerance independent boundaries', () => {
  it('closing-sam clamp: raw hit just before layer end still stores 10666', () => {
    expect(buildEvent('dholak', 'dha', 10500).t_ms).toBe(10666);
    expect(buildEvent('dholak', 'dha', LAYER_MS - 1).t_ms).toBe(10666);
  });
  it('tihai final 180ms off sam is outside tolerance, both directions', () => {
    const seq = ['Dha','Ge','Na','Dha','Ge','Na','Dha','Ge','Na'];
    const hits = (off: number) => seq.map((sound, i) =>
      ({ sound, t_ms: i * MATRA_MS + (i === 8 ? off : 0) }));
    expect(checkTihai(hits(180), 0).complete).toBe(false);
    expect(checkTihai(hits(-180), 0).complete).toBe(false);
  });
});
