import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { isDeadKitten } from './kittenCounts';
import { weightReadings, type LoggedWeight } from './weightNote';

// Every registered weighing is analysed here: change since the previous one, and
// development over a day. The limits are the ones the app already used, kept until
// they have been reviewed professionally.
/** A day's gain is too low below this percentage … */
export const LOW_GAIN_PERCENT = 5;
/** … or below this many grams. */
export const LOW_GAIN_GRAMS = 8;
/** A weighing from the day before counts as «about 24 hours ago» within these hours. */
export const DAY_WINDOW_HOURS = { min: 18, max: 30 };

export interface Weighing {
  date: string;
  /** Only when a clock time was actually registered */
  time?: string;
  weight: number;
  birth?: boolean;
}

export interface WeighingComparison {
  ref: Weighing;
  grams: number;
  percent: number;
  /** Actual minutes between the weighings; null when a clock time is missing */
  minutes: number | null;
}

/** '24h' is timed on both sides; 'day' only compares one date with the date before. */
export type DailyComparison = WeighingComparison & { basis: '24h' | 'day' };

export interface WeightAlert {
  kind: 'drop' | 'daily' | 'birth-loss' | 'birth-weight';
  level: 'red' | 'yellow';
  title: string;
  message: string;
  weighing: Weighing;
  comparison?: WeighingComparison;
}

export interface AnalysedWeighing extends Weighing {
  sincePrevious: WeighingComparison | null;
  daily: DailyComparison | null;
  dropAlert: WeightAlert | null;
  dailyAlert: WeightAlert | null;
}

export interface WeighedKitten {
  birth_weight: number | null;
  weight_log: LoggedWeight[] | null;
  complication_type?: string | null;
}

/** All weighings in the order they were made, the birth weight included. */
export function kittenWeighings(kitten: WeighedKitten, birthDate?: string | null): Weighing[] {
  const list: Weighing[] = [...(kitten.weight_log ?? [])]
    .filter((entry) => entry?.date)
    .sort((a, b) => a.date.slice(0, 10).localeCompare(b.date.slice(0, 10)))
    .flatMap((entry) => weightReadings(entry).map((r) => ({ date: entry.date.slice(0, 10), ...r })))
    .filter((w) => typeof w.weight === 'number' && w.weight > 0);
  if (birthDate && kitten.birth_weight) {
    const date = birthDate.slice(0, 10);
    const at = list.findIndex((w) => w.date >= date);
    // The same value noted first on the birth date is the birth weighing itself.
    if (at >= 0 && list[at].date === date && list[at].weight === kitten.birth_weight) list[at] = { ...list[at], birth: true };
    else list.splice(at < 0 ? list.length : at, 0, { date, weight: kitten.birth_weight, birth: true });
  }
  return list;
}

function minutesBetween(from: Weighing, to: Weighing): number | null {
  if (!from.time || !to.time) return null;
  const minutes = Math.round((parseISO(`${to.date}T${to.time}`).getTime() - parseISO(`${from.date}T${from.time}`).getTime()) / 60000);
  return minutes >= 0 ? minutes : null;
}

const daysBetween = (from: string, to: string) => differenceInCalendarDays(parseISO(to), parseISO(from));

function compare(ref: Weighing, current: Weighing): WeighingComparison {
  const grams = current.weight - ref.weight;
  return { ref, grams, percent: (grams / ref.weight) * 100, minutes: minutesBetween(ref, current) };
}

function dailyComparison(current: Weighing, all: Weighing[], lastOfDay: boolean): DailyComparison | null {
  const dayBefore = all.filter((w) => daysBetween(w.date, current.date) === 1);
  if (!dayBefore.length) return null;
  const timed = dayBefore
    .map((ref) => ({ ref, minutes: minutesBetween(ref, current) }))
    .filter((c): c is { ref: Weighing; minutes: number } => c.minutes !== null);
  const distance = (minutes: number) => Math.abs(minutes - 24 * 60);
  const closest = timed
    .filter((c) => c.minutes >= DAY_WINDOW_HOURS.min * 60 && c.minutes <= DAY_WINDOW_HOURS.max * 60)
    .sort((a, b) => distance(a.minutes) - distance(b.minutes))[0];
  if (closest) return { basis: '24h', ...compare(closest.ref, current) };

  // Without a usable clock time, only the day's last weighing is compared date by date.
  if (!lastOfDay) return null;
  if (!current.time) return { basis: 'day', ...compare(dayBefore[dayBefore.length - 1], current) };
  // Longer than the window still shows too little growth; shorter is too soon to judge.
  const longer = timed.filter((c) => c.minutes > DAY_WINDOW_HOURS.max * 60).sort((a, b) => a.minutes - b.minutes)[0];
  const ref = longer?.ref ?? dayBefore.filter((w) => !w.time).at(-1);
  return ref ? { basis: 'day', ...compare(ref, current) } : null;
}

function dailyAlert(weighing: Weighing, daily: DailyComparison): WeightAlert | null {
  const { grams, percent, basis } = daily;
  if (grams > 0 && percent >= LOW_GAIN_PERCENT && grams >= LOW_GAIN_GRAMS) return null;
  const title = basis === '24h' ? 'For lite økning over ca. et døgn' : 'For lite økning fra dagen før';
  const base = { kind: 'daily' as const, title, weighing, comparison: daily };
  if (grams < 0) return { ...base, level: 'red', message: `Lavere enn ${basis === '24h' ? 'for ca. et døgn siden' : 'dagen før'} – kontakt veterinær.` };
  if (grams === 0) return { ...base, level: 'red', message: 'Ingen vektøkning – faresignal, kontakt veterinær.' };
  return { ...base, level: 'yellow', message: `Lav vektøkning (under ${LOW_GAIN_PERCENT} % eller ${LOW_GAIN_GRAMS} g) – ekstra oppfølging.` };
}

export function analyseKittenWeighings(kitten: WeighedKitten, birthDate?: string | null): AnalysedWeighing[] {
  const all = kittenWeighings(kitten, birthDate);
  return all.map((weighing, i) => {
    const sincePrevious = i > 0 ? compare(all[i - 1], weighing) : null;
    const daily = dailyComparison(weighing, all, all[i + 1]?.date !== weighing.date);
    const dropAlert: WeightAlert | null = sincePrevious && sincePrevious.grams < 0 ? {
      kind: 'drop', level: 'red', title: 'Nedgang siden forrige veiing',
      message: 'Vektnedgang – kontakt veterinær (alarm etter første levedøgn).', weighing, comparison: sincePrevious,
    } : null;
    return { ...weighing, sincePrevious, daily, dropAlert, dailyAlert: daily ? dailyAlert(weighing, daily) : null };
  });
}

/** A kitten's current warnings, each at most once. Empty for old or dead kittens' weighings. */
export function activeWeightAlerts(kitten: WeighedKitten, birthDate: string | null | undefined, today = new Date()): WeightAlert[] {
  if (isDeadKitten(kitten)) return [];
  const all = analyseKittenWeighings(kitten, birthDate);
  const latest = all.at(-1);
  if (!latest || all.length < 2) return [];
  const recent = (date: string) => {
    const age = daysBetween(date, format(today, 'yyyy-MM-dd'));
    return age >= 0 && age <= 2;
  };
  if (!recent(latest.date)) return [];

  const alerts: WeightAlert[] = [];
  const birth = kitten.birth_weight;
  if (birth && birth < 63) {
    alerts.push({ kind: 'birth-weight', level: 'red', title: 'Svært lav fødselsvekt', message: 'Under 63 g – høy risiko. Følg ekstra tett og snakk med veterinær.', weighing: latest });
  }
  if (birth && (latest.weight - birth) / birth <= -0.1) {
    alerts.push({ kind: 'birth-loss', level: 'red', title: 'Vekttap fra fødselsvekt', message: 'Vekttap på 10 % eller mer fra fødselsvekt – kontakt veterinær.', weighing: latest });
  }
  if (latest.dropAlert) alerts.push(latest.dropAlert);
  // A weighing too soon for a new daily judgement does not clear the latest one.
  const judged = latest.daily ? latest : [...all].reverse().find((w) => w.daily);
  if (judged?.dailyAlert && daysBetween(judged.date, latest.date) <= 1) {
    // Compared with the same weighing, the drop already says it.
    if (!(judged === latest && latest.dropAlert && latest.daily?.ref === latest.sincePrevious?.ref)) alerts.push(judged.dailyAlert);
  }
  if (!alerts.length && birth && birth < 90) {
    alerts.push({ kind: 'birth-weight', level: 'yellow', title: 'Lav fødselsvekt', message: 'Fødselsvekt under 90 g – risikokattunge, tettere oppfølging.', weighing: latest });
  }
  return alerts;
}

export function formatWeighingMoment(w: Weighing): string {
  return `${format(parseISO(w.date), 'dd.MM')}${w.time ? ` kl. ${w.time}` : ''}`;
}

export function formatWeightChange({ grams, percent }: WeighingComparison): string {
  const sign = grams > 0 ? '+' : '';
  const number = (n: number) => n.toLocaleString('nb-NO', { maximumFractionDigits: 1 });
  return `${sign}${number(grams)} g (${sign}${number(percent)} %)`;
}

/** The real time between two weighings, or the number of days when a clock time is missing. */
export function formatWeighingInterval(comparison: WeighingComparison, date: string): string {
  const { minutes, ref } = comparison;
  if (minutes !== null) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return [hours ? `${hours} t` : '', rest || !hours ? `${rest} min` : ''].filter(Boolean).join(' ');
  }
  const days = daysBetween(ref.date, date);
  const span = days === 0 ? 'samme dag' : days === 1 ? '1 dag' : `${days} dager`;
  return `${span}, klokkeslett mangler`;
}
