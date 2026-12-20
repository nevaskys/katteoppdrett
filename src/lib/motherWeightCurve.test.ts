import { describe, expect, it } from 'vitest';
import { comparisonRows, motherWeightComparison, motherWeightTimeline } from './motherWeightCurve';

const litters = [
  { id: 'old', name: 'Kull 1', matingDate: '2025-03-01', birthDate: '2025-05-05' },
  { id: 'new', name: 'Kull 2', matingDate: '2026-09-01', birthDate: null },
];
const weights = [
  { date: '2025-02-20', weight: 3900 }, // before the first mating: belongs to no litter
  { date: '2025-03-01', weight: 4000 },
  { date: '2025-04-10', weight: 4600 },
  { date: '2026-09-01', weight: 4100 },
  { date: '2026-10-11', weight: 4900 },
];

describe('mother weight by actual weighing date', () => {
  it('keeps all weighings in chronological order with known litter names', () => {
    const points = motherWeightTimeline([...weights].reverse(), litters);
    expect(points.map((p) => p.date)).toEqual(weights.map((p) => p.date));
    expect(points.map((p) => p.litterName)).toEqual([null, 'Kull 1', 'Kull 1', 'Kull 2', 'Kull 2']);
  });
  it('keeps earlier weighings when mating dates are missing, using birth only for the label', () => {
    const points = motherWeightTimeline(weights, litters.map((l) => ({ ...l, matingDate: null })));
    expect(points).toHaveLength(weights.length);
    expect(points[1].litterName).toBe('Kull 1');
    expect(points[4].litterName).toBeNull();
  });
  it('uses saved litter origin even when no litter dates are known', () => {
    const points = motherWeightTimeline([{ date: '2026-10-11', weight: 4900, sourceLitterId: 'old' }], litters.map((l) => ({ ...l, matingDate: null, birthDate: null })));
    expect(points[0].litterName).toBe('Kull 1');
  });
  it('retains separate weighings on the same date and leaves unknown links unlabelled', () => {
    const points = motherWeightTimeline([{ date: '2026-10-11', weight: 4900 }, { date: '2026-10-11', weight: 4950, sourceLitterId: 'missing' }], litters);
    expect(points.map((p) => [p.weight, p.litterName])).toEqual([[4900, 'Kull 2'], [4950, null]]);
  });
});

describe('mother weight compared between litters', () => {
  it('places both litters on days after first mating', () => {
    const result = motherWeightComparison(weights, litters, 'new');
    expect(result.axis).toBe('mating');
    expect(result.current?.points.map((p) => [p.day, p.weight])).toEqual([[0, 4100], [40, 4900]]);
    expect(result.previous).toHaveLength(1);
    expect(result.previous[0].name).toBe('Kull 1');
    expect(result.previous[0].points.map((p) => [p.day, p.weight])).toEqual([[0, 4000], [40, 4600]]);
  });

  it('never compares with a later litter', () => {
    expect(motherWeightComparison(weights, litters, 'old').previous).toEqual([]);
  });

  it('leaves out an earlier litter without a mating date instead of estimating it', () => {
    const result = motherWeightComparison(weights, [{ ...litters[0], matingDate: null }, litters[1]], 'new');
    expect(result.previous).toEqual([]);
    expect(result.skipped).toBe(1);
  });

  it('uses days from birth when the current litter has no mating date', () => {
    const result = motherWeightComparison(
      [{ date: '2026-11-01', weight: 5000 }, { date: '2026-11-11', weight: 4500 }],
      [{ id: 'x', name: 'Kull', matingDate: null, birthDate: '2026-11-06' }], 'x');
    expect(result.axis).toBe('birth');
    expect(result.current?.points.map((p) => p.day)).toEqual([-5, 5]);
  });

  it('gives no comparison for a litter without dates', () => {
    expect(motherWeightComparison(weights, [{ id: 'x', name: 'Kull', matingDate: null, birthDate: null }], 'x').axis).toBeNull();
  });

  it('merges both curves per day', () => {
    const { current, previous } = motherWeightComparison(weights, litters, 'new');
    expect(comparisonRows(current!.points, previous[0].points)).toEqual([
      { day: 0, current: 4100, previous: 4000 },
      { day: 40, current: 4900, previous: 4600 },
    ]);
  });
});
