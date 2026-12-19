import { describe, expect, it } from 'vitest';
import { isDeadKitten, kittenCounts, kittenCountLabel } from './kittenCounts';

describe('Kattungers antall uten døde', () => {
  it.each(['deceased', 'stillborn', 'died'])('holder %s utenfor hovedantallet', complication_type => {
    expect(isDeadKitten({ complication_type })).toBe(true);
    expect(kittenCountLabel(5, 1, 'kattunger')).toBe('4 kattunger (1 døde)');
  });
  it('teller komplikasjoner uten død som levende', () => {
    expect(isDeadKitten({ complication_type: 'complications' })).toBe(false);
    expect(kittenCountLabel(5, 0)).toBe('5');
  });
  it('viser null når alle er døde, uten å bruke fødselsantallet som reserve', () => {
    expect(kittenCounts(3, 3)).toEqual({ living: 0, dead: 3 });
  });
  it('tar kattungen med igjen når dødsmerkingen fjernes', () => {
    const kittens = [{ complication_type: 'deceased' }, { complication_type: null }];
    expect(kittenCountLabel(2, kittens.filter(isDeadKitten).length)).toBe('1 (1 døde)');
    kittens[0].complication_type = null;
    expect(kittenCountLabel(2, kittens.filter(isDeadKitten).length)).toBe('2');
  });
});
