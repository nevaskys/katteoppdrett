// One point per day for a single kitten's weight curve: the birth weight on the
// birth date (unless that day is already logged) followed by each day's weight.
export interface WeightPoint {
  date: string;
  weight: number;
  time?: string;
}

export function kittenWeightSeries(
  kitten: { birth_weight: number | null; weight_log: { date: string; weight: number; time?: string }[] | null },
  birthDate?: string | null,
): WeightPoint[] {
  const byDate = new Map<string, WeightPoint>();
  if (birthDate && kitten.birth_weight) {
    const date = birthDate.slice(0, 10);
    byDate.set(date, { date, weight: kitten.birth_weight });
  }
  for (const entry of kitten.weight_log ?? []) {
    if (entry?.date && typeof entry.weight === 'number' && entry.weight > 0) {
      const date = entry.date.slice(0, 10);
      byDate.set(date, { date, weight: entry.weight, ...(entry.time ? { time: entry.time } : {}) });
    }
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** Prefill one time for the whole litter only when every saved entry agrees. */
export function commonWeightTime(
  kittens: { weight_log: { date: string; time?: string }[] | null }[],
  date: string,
): string {
  const entries = kittens.map((kitten) => kitten.weight_log?.find((entry) => entry.date === date)).filter(Boolean);
  if (!entries.length || entries.some((entry) => !entry?.time)) return '';
  const time = entries[0]?.time;
  return entries.every((entry) => entry?.time === time) ? time ?? '' : '';
}
