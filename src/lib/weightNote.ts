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
 * Days in the note replace the same days in the log; other days are kept.
 * The first weighing on the birth date becomes the birth weight.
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
    if (birthDate && day.date === birthDate) birthWeight = day.weights[0];
    byDate.set(day.date, { date: day.date, weight, weights: [...day.weights] });
  }

  return {
    birthWeight,
    weightLog: Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date)),
  };
}
