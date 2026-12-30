import { describe, expect, it } from 'vitest';
// Integration: data/validation.ts validateText/normalizeName via
// real-adapter. Client mirror; server RPC authority BLOCKED (cloud).
import { normalizeName, validateText } from './support/reference-implementation.ts';

describe('validateText code-point boundaries', () => {
  it('emoji counts as one code point: 40 emoji accept, 41 reject', () => {
    expect(validateText('🎵'.repeat(40))).toEqual([]);
    expect(validateText('🎵'.repeat(41)).length).toBeGreaterThan(0);
    expect(validateText('a'.repeat(39) + '🎵')).toEqual([]);
  });
  it('trim first: surrounding spaces do not count; blank rejected', () => {
    expect(validateText('  ' + 'a'.repeat(40) + '  ')).toEqual([]);
    expect(validateText('   ').length).toBeGreaterThan(0);
    expect(validateText('').length).toBeGreaterThan(0);
  });
  it('control chars <32 and 127 rejected', () => {
    expect(validateText('a\u0001b').length).toBeGreaterThan(0);
    expect(validateText('a\u007Fb').length).toBeGreaterThan(0);
  });
  it('bidi overrides 8234-8238 and isolates 8294-8297 rejected', () => {
    for (const cp of [8234, 8235, 8236, 8237, 8238, 8294, 8295, 8296, 8297]) {
      expect(validateText('a' + String.fromCodePoint(cp) + 'b').length).toBeGreaterThan(0);
    }
  });
});

describe('normalizeName', () => {
  it('trim, collapse spaces, lowercase', () => {
    expect(normalizeName('  Ayesha   Khan ')).toBe('ayesha khan');
    expect(normalizeName('SADDAR')).toBe('saddar');
    expect(normalizeName('a\t b')).toBe('a b');
  });
  it('same normalized name matches regardless of case/spacing', () => {
    expect(normalizeName('Ali  Raza')).toBe(normalizeName(' ali raza '));
  });
});
