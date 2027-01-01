import { describe, expect, it } from 'vitest';
// Real module (swapped from reference double 2027-01-01, Head-verified).
// Real validateText returns boolean (true = valid), not an error list;
// cases are the same locked contract the reference-double suite covered.
import { normalizeName, validateText } from '../src/data/validation.ts';

describe('validateText code-point boundaries (real module)', () => {
  it('emoji counts as one code point: 40 emoji accept, 41 reject', () => {
    expect(validateText('🎵'.repeat(40))).toBe(true);
    expect(validateText('🎵'.repeat(41))).toBe(false);
    expect(validateText('a'.repeat(39) + '🎵')).toBe(true);
  });
  it('trim first: surrounding spaces do not count; blank rejected', () => {
    expect(validateText('  ' + 'a'.repeat(40) + '  ')).toBe(true);
    expect(validateText('   ')).toBe(false);
    expect(validateText('')).toBe(false);
  });
  it('control chars <32 and 127 rejected; interior BOM rejected', () => {
    expect(validateText('a' + String.fromCodePoint(1) + 'b')).toBe(false);
    expect(validateText('a' + String.fromCodePoint(127) + 'b')).toBe(false);
    // Locked contract: BOM (U+FEFF) rejection. The real module accepted
    // an interior BOM before the 2027-01-01 fix in src/data/validation.ts.
    expect(validateText('a' + String.fromCodePoint(0xfeff) + 'b')).toBe(false);
  });
  it('bidi overrides 8234-8238 and isolates 8294-8297 rejected', () => {
    for (const cp of [8234, 8235, 8236, 8237, 8238, 8294, 8295, 8296, 8297]) {
      expect(validateText('a' + String.fromCodePoint(cp) + 'b')).toBe(false);
    }
  });
});

describe('normalizeName (real module)', () => {
  it('trim, collapse spaces, lowercase', () => {
    expect(normalizeName('  Ayesha   Khan ')).toBe('ayesha khan');
    expect(normalizeName('SADDAR')).toBe('saddar');
    expect(normalizeName('a' + String.fromCharCode(9) + ' b')).toBe('a b');
  });
  it('same normalized name matches regardless of case/spacing', () => {
    expect(normalizeName('Ali  Raza')).toBe(normalizeName(' ali raza '));
  });
});
