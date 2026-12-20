import { differenceInCalendarDays, parseISO } from 'date-fns';
import { isDeadKitten } from './kittenCounts';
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