import { differenceInCalendarDays, isValid, parseISO } from 'date-fns';
import { litterWeightGraph } from './litterWeightGraph';
import type { WeighedKitten } from './kittenWeightAnalysis';

export interface LitterWeightSeries {
  id: string;
  name: string;
  birthDate: string | null | undefined;
  kittens: (WeighedKitten & { id: string })[];
  birthTimes?: Record<string, string>;
}

export type LitterWeightComparisonRow = { age: number } & Record<string, number | null>;

/** Align each litter's daily average by kitten age, not by calendar date. */
export function litterWeightComparison(litters: LitterWeightSeries[]): LitterWeightComparisonRow[] {
  const rows = new Map<number, Record<string, number | null>>();
  for (const litter of litters) {
    if (!litter.birthDate) continue;
    const birth = parseISO(litter.birthDate);
    if (!isValid(birth)) continue;
    const points = litterWeightGraph(litter.kittens, litter.birthDate, 'weight', litter.birthTimes);
    for (const point of points) {
      if (typeof point.average !== 'number') continue;
      const date = parseISO(String((point as Record<string, unknown>).date));
      if (!isValid(date)) continue;
      const age = differenceInCalendarDays(date, birth);
      if (age < 0) continue;
      const row = rows.get(age) ?? { age };
      row[litter.id] = point.average;
      rows.set(age, row);
    }
  }
  return [...rows.values()].sort((a, b) => Number(a.age) - Number(b.age)) as LitterWeightComparisonRow[];
}
