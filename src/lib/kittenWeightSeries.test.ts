import { describe, expect, it } from 'vitest';
import { kittenWeightSeries } from './kittenWeightSeries';

describe('kittenWeightSeries', () => {
  it('starts with the birth weight and sorts the days', () => {
    const series = kittenWeightSeries(
      { birth_weight: 95, weight_log: [{ date: '2026-11-27', weight: 120 }, { date: '2026-11-26', weight: 104 }] },
      '2026-11-25',
    );
    expect(series).toEqual([
      { date: '2026-11-25', weight: 95 },
      { date: '2026-11-26', weight: 104 },
      { date: '2026-11-27', weight: 120 },
    ]);
  });

  it('uses the logged weight when the birth date is already in the log', () => {
    const series = kittenWeightSeries({ birth_weight: 95, weight_log: [{ date: '2026-11-25', weight: 99 }] }, '2026-11-25');
    expect(series).toEqual([{ date: '2026-11-25', weight: 99 }]);
  });
});
