/**
 * Turning a photographed weight note (rows = kittens, columns = dates, several
 * weighings per day written as "97/94/96") into each kitten's weight log.
 */

export interface NoteDay {
  /** yyyy-MM-dd */
  date: string;
  /** Every weighing that day, in the order written (grams) */
  weights: number[];
}

export interface NoteRow {
  /** What the note calls the kitten, e.g. "RØD" */
  label: string;
  days: NoteDay[];
  /** Free text written about this kitten, if any */
  note: string | null;
}

export interface LoggedWeight {
  date: string;
  weight: number;
  weights?: number[];
  /** Optional time of day, HH:mm */
  time?: string;
  readings?: { weight: number; time?: string }[];
}

/** Expand old imports as well as timed manual weighings without losing history. */
export function weightReadings(entry: LoggedWeight): { weight: number; time?: string }[] {
  if (entry.readings?.length) return entry.readings.map(r => ({ ...r }));
  const weights = entry.weights?.length ? entry.weights : [entry.weight];
  return weights.map((weight, index) => ({ weight, ...(index === weights.length - 1 && entry.time ? { time: entry.time } : {}) }));
}

export function mergeManualWeight(log: LoggedWeight[], date: string, weight: number, time?: string): LoggedWeight[] {
  if (!Number.isFinite(weight) || weight <= 0) return log;
  const previous = log.find(e => e.date === date);
  const readings = previous ? weightReadings(previous) : [];
  const match = time ? readings.findIndex(r => r.time === time) : -1;
  if (match >= 0) readings[match] = { weight, time };
  else if (!time && previous?.weight === weight) return log;
  else readings.push({ weight, ...(time ? { time } : {}) });
  return [...log.filter(e => e.date !== date), dayEntry(date, readings)].sort((a, b) => a.date.localeCompare(b.date));
}

/** One day's log entry from its weighings; the last one is the day's weight. */
function dayEntry(date: string, readings: { weight: number; time?: string }[]): LoggedWeight {
  // Untimed readings keep their original order. Timed readings follow the clock.
  if (readings.every(r => r.time)) readings.sort((a, b) => a.time!.localeCompare(b.time!));
  const last = readings[readings.length - 1];
  const entry: LoggedWeight = { date, weight: last.weight, ...(last.time ? { time: last.time } : {}) };
  if (readings.length > 1) {
    entry.weights = readings.map(r => r.weight);
    entry.readings = readings;
  }
  return entry;
}

/**
 * Adds a note's weighings to an already registered day without removing or changing any of them.
 * A value already registered is not added twice; its clock time stays with it.
 */
function addToDay(existing: LoggedWeight, imported: number[]): LoggedWeight {
  const registered = weightReadings(existing);
  const taken = new Map<number, { weight: number; time?: string }>();
  const onlyRegistered = registered.filter((reading) => {
    const index = imported.findIndex((weight, i) => weight === reading.weight && !taken.has(i));
    if (index < 0) return true;
    taken.set(index, reading);
    return false;
  });
  const added = imported.filter((_, i) => !taken.has(i));
  if (!added.length) return existing;
  // A note that contains every registered value gives their order; otherwise new values come after them.
  const readings = onlyRegistered.length
    ? [...registered, ...added.map(weight => ({ weight }))]
    : imported.map((weight, i) => taken.get(i) ?? { weight });
  return dayEntry(existing.date, readings);
}

export type DayWeightRule = 'last' | 'first' | 'max';

/** Which weighing counts as "the day's weight" in the chart and overview. */
export const DAY_WEIGHT_RULE: DayWeightRule = 'last';

export function dayWeight(weights: number[], rule: DayWeightRule = DAY_WEIGHT_RULE): number | null {
  if (!weights.length) return null;
  if (rule === 'first') return weights[0];
  if (rule === 'max') return Math.max(...weights);
  return weights[weights.length - 1];
}

/** "97/—/96" -> [97, 96]. Dashes, blanks and anything that is not a number are skipped. */
export function parseWeightsText(text: string): number[] {
  return text
    .split(/[/\s,;]+/)
    .map((part) => parseInt(part, 10))
    .filter((n) => Number.isFinite(n) && n > 0);
}

export function formatWeights(weights: number[]): string {
  return weights.join('/');
}

function norm(value: string | null | undefined): string {
  return (value ?? '')
    .toLowerCase()
    .replace(/[♂♀]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Finds the kitten a row belongs to: by name first, then by colour. Null when unsure. */
export function matchKittenId(
  label: string,
  kittens: { id: string; name: string | null; color: string | null }[],
): string | null {
  const wanted = norm(label);
  if (!wanted) return null;
  const byName = kittens.filter((k) => norm(k.name) === wanted);
  if (byName.length === 1) return byName[0].id;
  if (byName.length > 1) return null;
  const byColor = kittens.filter((k) => norm(k.color) === wanted);
  return byColor.length === 1 ? byColor[0].id : null;
}

/**
 * Merges the days from a note into a kitten's existing weights.
 * Nothing already registered is removed or replaced: weighings on the same day are added to it.
 * The first weighing on the birth date becomes the birth weight when none is registered.
 */
export function mergeNoteIntoWeights(
  existing: { birthWeight: number | null; weightLog: LoggedWeight[] },
  days: NoteDay[],
  birthDate: string | null | undefined,
  rule: DayWeightRule = DAY_WEIGHT_RULE,
): { birthWeight: number | null; weightLog: LoggedWeight[] } {
  const byDate = new Map<string, LoggedWeight>();
  for (const entry of existing.weightLog) byDate.set(entry.date, entry);

  let birthWeight = existing.birthWeight;
  for (const day of days) {
    const weight = dayWeight(day.weights, rule);
    if (weight === null) continue;
    if (birthDate && day.date === birthDate) birthWeight ??= day.weights[0];
    const current = byDate.get(day.date);
    byDate.set(day.date, current ? addToDay(current, day.weights) : { date: day.date, weight, weights: [...day.weights] });
  }

  return {
    birthWeight,
    weightLog: Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date)),
  };
}

export interface ReadingTarget {
  date: string;
  index: number;
  reading: { weight: number; time?: string };
}

/** Change exactly one weighing; never remove its siblings or the birth weight. */
export function changeWeightReading(log: LoggedWeight[], target: ReadingTarget, replacement?: { date: string; weight: number; time?: string }): LoggedWeight[] {
  const entry = log.find(e => e.date === target.date);
  const readings = entry ? weightReadings(entry) : [];
  const current = readings[target.index];
  if (!current || current.weight !== target.reading.weight || current.time !== target.reading.time) {
    throw new Error('Veiingen er endret siden du åpnet den. Lukk og åpne igjen.');
  }
  if (replacement && (!/^\d{4}-\d{2}-\d{2}$/.test(replacement.date) || !Number.isFinite(replacement.weight) || replacement.weight <= 0)) {
    throw new Error('Oppgi dato og en vekt større enn null.');
  }
  const result = log.filter(e => e.date !== target.date);
  readings.splice(target.index, 1);
  const put = (date: string, items: { weight: number; time?: string }[]) => {
    if (!items.length) return;
    if (items.every(r => r.time)) items.sort((a, b) => a.time!.localeCompare(b.time!));
    const last = items[items.length - 1];
    result.push({ date, weight: last.weight, ...(last.time ? { time: last.time } : {}), ...(items.length > 1 ? { weights: items.map(r => r.weight), readings: items } : {}) });
  };
  if (replacement?.date === target.date) {
    if (replacement.time && readings.some(r => r.time === replacement.time)) throw new Error('Det finnes allerede en veiing med dette klokkeslettet. Rediger den i stedet.');
    readings.splice(Math.min(target.index, readings.length), 0, { weight: replacement.weight, ...(replacement.time ? { time: replacement.time } : {}) });
    put(target.date, readings);
  } else {
    put(target.date, readings);
    if (replacement) {
      const destination = result.find(e => e.date === replacement.date);
      const items = destination ? weightReadings(destination) : [];
      if (replacement.time && items.some(r => r.time === replacement.time)) throw new Error('Det finnes allerede en veiing med dette klokkeslettet. Rediger den i stedet.');
      if (destination) result.splice(result.indexOf(destination), 1);
      items.push({ weight: replacement.weight, ...(replacement.time ? { time: replacement.time } : {}) });
      put(replacement.date, items);
    }
  }
  return result.sort((a, b) => a.date.localeCompare(b.date));
}
