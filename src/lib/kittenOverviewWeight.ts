import { differenceInCalendarDays, parseISO } from 'date-fns';
import { isDeadKitten } from './kittenCounts';
import { colorCodeLabel } from './kittenColor';
import { assessKittenWeight } from './kittenWeight';
import { kittenWeightSeries } from './kittenWeightSeries';

/** Only recent, consecutive daily measurements can establish a daily warning. */
export function kittenOverviewWeight(kitten: {
  birth_weight: number | null;
  weight_log: { date: string; weight: number }[] | null;
  complication_type?: string | null;
}, birthDate: string | null, today = new Date()) {
  if (isDeadKitten(kitten)) return null;
  const series = kittenWeightSeries(kitten, birthDate);
  const current = series.at(-1);
  const previous = series.at(-2);
  if (!current || !previous) return null;
  const age = differenceInCalendarDays(today, parseISO(current.date));
  if (age < 0 || age > 2 || differenceInCalendarDays(parseISO(current.date), parseISO(previous.date)) !== 1) return null;
  const assessment = assessKittenWeight(kitten.birth_weight, previous.weight, current.weight);
  if (assessment.level !== 'red' && assessment.level !== 'yellow') return null;
  return { ...assessment, date: current.date };
}

export interface WeightWarningKitten {
  id: string;
  litter_id: string;
  name: string | null;
  color_code?: string | null;
  birth_weight: number | null;
  weight_log: { date: string; weight: number }[] | null;
  complication_type?: string | null;
}

/** Weight warnings for the overview: one per kitten that has one today, the most serious first. */
export function overviewWeightWarnings(
  kittens: WeightWarningKitten[],
  litters: { id: string; name: string; birthDate?: string | null }[],
  today = new Date(),
) {
  return kittens.flatMap((kitten) => {
    const litter = litters.find((l) => l.id === kitten.litter_id);
    if (!litter) return [];
    const warning = kittenOverviewWeight(kitten, litter.birthDate ?? null, today);
    if (!warning) return [];
    return [{
      kittenId: kitten.id,
      litterId: litter.id,
      litterName: litter.name,
      name: kitten.name?.trim() || colorCodeLabel(kitten.color_code) || 'Kattunge',
      link: `/litters/${litter.id}/kittens?kitten=${kitten.id}`,
      ...warning,
    }];
  }).sort((a, b) => Number(b.level === 'red') - Number(a.level === 'red'));
}
