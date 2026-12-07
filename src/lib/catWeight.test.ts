import { describe, expect, it } from 'vitest';
import { catWeightPayload } from './catWeight';

describe('cat weight entries', () => {
  it('stores a decimal comma as kilograms alongside the dated note', () => {
    expect(catWeightPayload('2026-12-07', '5,250', ' Fin form ')).toEqual({
      entry_date: '2026-12-07', weight_kg: 5.25, notes: 'Fin form',
    });
  });
  it('allows a dated note without a weighing', () => {
    expect(catWeightPayload('2026-12-07', '', 'Spiser godt').weight_kg).toBeNull();
  });
  it('rejects invalid weight and empty records', () => {
    for (const weight of ['-1', '0', 'abc', 'Infinity']) {
      expect(() => catWeightPayload('2026-12-07', weight, 'Notat')).toThrow();
    }
    expect(() => catWeightPayload('2026-12-07', '', ' ')).toThrow();
    expect(() => catWeightPayload('', '5', '')).toThrow();
  });
});