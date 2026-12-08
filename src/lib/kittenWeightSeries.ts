// One point per day for a single kitten's weight curve: the birth weight on the
// birth date (unless that day is already logged) followed by each day's weight.
export interface WeightPoint {
  date: string;
  weight: number;
}

export function kittenWeightSeries(
  kitten: { birth_weight: number | null; weight_log: { date: string; weight: number }[] | null },
  birthDate?: string | null,
): WeightPoint[] {
  const byDate = new Map<string, number>();
  if (birthDate && kitten.birth_weight) byDate.set(birthDate.slice(0, 10), kitten.birth_weight);
  for (const entry of kitten.weight_log ?? []) {
    if (entry?.date && typeof entry.weight === 'number' && entry.weight > 0) byDate.set(entry.date.slice(0, 10), entry.weight);
  }
  return [...byDate.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, weight]) => ({ date, weight }));
}
