import { addDays, differenceInCalendarDays, isValid, parseISO } from 'date-fns';

export interface MotherLitterRef { id: string; name: string; matingDate: string | null; birthDate: string | null }
export interface CurvePoint { day: number; weight: number; date: string }
export interface LitterCurve { litterId: string; name: string; points: CurvePoint[] }
export type CurveAxis = 'mating' | 'birth';

/** Weighings before a known mating date are not part of the litter; without one, 70 days before birth are. */
const DAYS_BEFORE_BIRTH = 70;
/** A litter's period ends when the kittens are 14 weeks old. */
const DAYS_AFTER_BIRTH = 98;

const day = (value: string | null) => {
  if (!value) return null;
  const date = parseISO(value);
  return isValid(date) ? date : null;
};

/**
 * Splits the mother's weighings by litter and places each on the same axis as the
 * current litter (days after first mating, or days from birth when no mating date
 * is saved), so earlier litters can be compared with it. A litter without the date
 * the axis needs is left out rather than estimated.
 */
function litterWindows(litters: MotherLitterRef[]) {
  const windows = litters.flatMap((litter) => {
    const mating = day(litter.matingDate);
    const birth = day(litter.birthDate);
    if (!mating && !birth) return [];
    const start = mating ?? addDays(birth!, -DAYS_BEFORE_BIRTH);
    const end = birth ? addDays(birth, DAYS_AFTER_BIRTH) : addDays(mating!, DAYS_BEFORE_BIRTH + DAYS_AFTER_BIRTH);
    return [{ litter, mating, birth, start, end }];
  }).sort((a, b) => a.start.getTime() - b.start.getTime());
  windows.forEach((w, i) => {
    const next = windows[i + 1];
    if (next && next.start <= w.end) w.end = addDays(next.start, -1);
  });
  return windows;
}

/** All actual weighings, including those outside a known litter period. Explicit origin takes precedence. */
export function motherWeightTimeline(weights: { date: string; weight: number; sourceLitterId?: string }[], litters: MotherLitterRef[]) {
  const windows = litterWindows(litters);
  return weights.flatMap((entry) => {
    const date = day(entry.date);
    if (!date || !Number.isFinite(entry.weight)) return [];
    const litter = entry.sourceLitterId
      ? litters.find((l) => l.id === entry.sourceLitterId)
      : windows.find((w) => date >= w.start && date <= w.end)?.litter;
    return [{ date: entry.date, timestamp: date.getTime(), weight: entry.weight, litterName: litter?.name ?? null }];
  }).sort((a, b) => a.timestamp - b.timestamp);
}

export function motherWeightComparison(
  weights: { date: string; weight: number }[],
  litters: MotherLitterRef[],
  currentId: string,
): { axis: CurveAxis | null; current: LitterCurve | null; previous: LitterCurve[]; skipped: number } {
  const windows = litterWindows(litters);

  const current = windows.find((w) => w.litter.id === currentId);
  const axis: CurveAxis | null = current ? (current.mating ? 'mating' : 'birth') : null;
  if (!current || !axis) return { axis: null, current: null, previous: [], skipped: 0 };

  const curve = (w: (typeof windows)[number]): LitterCurve | null => {
    const anchor = axis === 'mating' ? w.mating : w.birth;
    if (!anchor) return null;
    const points = weights.flatMap((entry) => {
      const date = day(entry.date);
      if (!date || date < w.start || date > w.end) return [];
      return [{ day: differenceInCalendarDays(date, anchor), weight: entry.weight, date: entry.date }];
    }).sort((a, b) => a.day - b.day || a.date.localeCompare(b.date));
    return { litterId: w.litter.id, name: w.litter.name, points };
  };

  const earlier = windows.filter((w) => w.start < current.start).reverse();
  const previous = earlier.map(curve).filter((c): c is LitterCurve => !!c && c.points.length > 0);
  const skipped = earlier.filter((w) => !(axis === 'mating' ? w.mating : w.birth)).length;
  return { axis, current: curve(current), previous, skipped };
}

/** One row per day for the chart; the last weighing of a day is used. */
export function comparisonRows(current: CurvePoint[], previous: CurvePoint[]) {
  const rows = new Map<number, { day: number; current?: number; previous?: number }>();
  const put = (points: CurvePoint[], key: 'current' | 'previous') => {
    for (const p of points) rows.set(p.day, { ...(rows.get(p.day) ?? { day: p.day }), [key]: p.weight });
  };
  put(current, 'current');
  put(previous, 'previous');
  return [...rows.values()].sort((a, b) => a.day - b.day);
}
