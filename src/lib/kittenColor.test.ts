import { describe, expect, it } from 'vitest';
import { COLOR_CODES, kittenColors } from './kittenColor';

describe('kittenColors', () => {
  it('draws a kitten in the colour its name says', () => {
    const c = kittenColors([{ name: 'RØD' }, { name: 'GRØNN' }, { name: 'BLÅ' }, { name: 'ROSA' }, { name: 'BRUN' }]);
    expect(c).toEqual(['#ef4444', '#22c55e', '#3b82f6', '#ec4899', '#92400e']);
  });

  it('gives unnamed kittens colours not used by the named ones', () => {
    const c = kittenColors([{ name: 'Grønn' }, { name: null }, { name: 'Luna' }]);
    expect(c[0]).toBe('#22c55e');
    expect(new Set(c).size).toBe(3);
  });

  it('uses the chosen colour code before the name, and keeps other kittens off that colour', () => {
    const c = kittenColors([{ name: 'Grønn', color_code: 'pink' }, { name: '2', color_code: 'green' }, { name: '3' }, { name: '4', color_code: 'other' }]);
    expect(c[0]).toBe('#ec4899');
    expect(c[1]).toBe('#22c55e');
    expect(new Set(c).size).toBe(4);
  });

  it('offers exactly the colour codes the owner listed', () => {
    expect(COLOR_CODES.map((x) => x.label)).toEqual(['Sort', 'Grønn', 'Rød', 'Rosa', 'Blå', 'Oransje', 'Hvit', 'Lilla', 'Blank', 'Brun', 'Grå', 'Annet']);
  });
});
