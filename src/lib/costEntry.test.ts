import { describe, expect, it } from 'vitest';
import { costEntryPatch, parseCostAmount } from './costEntry';

describe('økonomiposter', () => {
  it('leser norske beløp uten å godta delvis ugyldige tall', () => {
    expect(parseCostAmount('1 250,50')).toBe(1250.5);
    expect(parseCostAmount('250abc')).toBeNull();
    expect(parseCostAmount('0')).toBeNull();
    expect(parseCostAmount('-50')).toBeNull();
  });
  it('endrer beløp uten å tømme eksisterende vedlegg eller notater', () => {
    expect(costEntryPatch({ amount: 275.5 })).toEqual({ amount: 275.5 });
  });
  it('lagrer og fjerner katt, kull, annen tilknytning og notat', () => {
    expect(costEntryPatch({ catId: 'cat', litterId: 'litter', relatedTo: 'Utstilling', description: 'Vaksine' }))
      .toEqual({ cat_id: 'cat', litter_id: 'litter', related_to: 'Utstilling', description: 'Vaksine' });
    expect(costEntryPatch({ catId: null, litterId: null, relatedTo: null, description: null }))
      .toEqual({ cat_id: null, litter_id: null, related_to: null, description: null });
  });
});