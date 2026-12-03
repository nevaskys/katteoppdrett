import { describe, expect, it } from 'vitest';
import { kittenColors } from './kittenColor';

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
});
