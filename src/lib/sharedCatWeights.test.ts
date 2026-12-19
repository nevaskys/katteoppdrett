import { describe, expect, it } from 'vitest';
import { mergeCatWeights } from './sharedCatWeights';

describe('Felles vektlogg for mor og kull', () => {
  it('viser kattens kg og kullets gram som én logg uten å kopiere eller miste registreringer', () => {
    const rows = mergeCatWeights([{ id: 'cat1', entry_date: '2026-12-19', weight_kg: 5.1, notes: 'Dieperioden' }], [{ id: 'l1', mother_weight_log: [{ id: 'w1', date: '2026-11-15', weight: 4900 }] }]);
    expect(rows).toEqual([
      { id: 'cat1', entry_date: '2026-12-19', weight_kg: 5.1, notes: 'Dieperioden' },
      { id: 'litter:l1:w1', entry_date: '2026-11-15', weight_kg: 4.9, notes: null, sourceLitterId: 'l1', sourceEntryId: 'w1' },
    ]);
  });
  it('bevarer flere veiinger på samme dato og notater uten vekt', () => {
    const rows = mergeCatWeights([{ id: 'c1', entry_date: '2026-12-19', weight_kg: null, notes: 'Notat' }], [{ id: 'l1', mother_weight_log: [{ id: 'w1', date: '2026-12-19', weight: 4900 }, { id: 'w2', date: '2026-12-19', weight: 4950 }] }]);
    expect(rows).toHaveLength(3);
    expect(rows.filter(row => row.weight_kg !== null).map(row => row.weight_kg)).toEqual([4.9, 4.95]);
  });
});