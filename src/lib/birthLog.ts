import { differenceInCalendarDays, format, parseISO } from 'date-fns';

export type Presentation = 'head' | 'hind' | 'breech' | 'transverse';
export type BirthComplication = 'stillborn' | 'complications';

export const PRESENTATION_LABELS: Record<Presentation, string> = {
  head: 'Hode først',
  hind: 'Bakbeina først',
  breech: 'Setefødsel',
  transverse: 'Tverrleie',
};

export const BIRTH_COMPLICATION_LABELS: Record<BirthComplication, string> = {
  complications: 'Komplikasjoner',
  stillborn: 'Dødfødt',
};

export interface BirthKitten {
  id: string;
  bornAt: string;
  gender: 'male' | 'female' | null;
  presentation: Presentation | null;
  /** Birth weight in grams. */
  weight: number | null;
  placentaAt: string | null;
  firstNursingAt: string | null;
  complicationType: BirthComplication | null;
  complicationNotes: string | null;
  /** Summary written to the kitten's notes when the birth is finished. */
  note?: string;
  /** Set once the kitten has been created on the litter. */
  kittenId?: string;
}

export interface BirthLog {
  firstSignsAt: string | null;
  waterBrokeAt: string | null;
  contractions: string[];
  kittens: BirthKitten[];
  complications: string | null;
  endedAt: string | null;
}

export const emptyBirthLog = (): BirthLog => ({
  firstSignsAt: null,
  waterBrokeAt: null,
  contractions: [],
  kittens: [],
  complications: null,
  endedAt: null,
});

const text = (value: unknown) => (typeof value === 'string' && value ? value : null);

export function parseBirthLog(value: unknown): BirthLog {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return emptyBirthLog();
  const raw = value as Record<string, unknown>;
  return {
    firstSignsAt: text(raw.firstSignsAt),
    waterBrokeAt: text(raw.waterBrokeAt),
    contractions: Array.isArray(raw.contractions) ? raw.contractions.filter((c): c is string => typeof c === 'string') : [],
    kittens: Array.isArray(raw.kittens)
      ? (raw.kittens.filter(k => k && typeof k === 'object' && typeof (k as BirthKitten).bornAt === 'string') as BirthKitten[])
      : [],
    complications: text(raw.complications),
    endedAt: text(raw.endedAt),
  };
}

const time = (iso: string) => new Date(iso).getTime();

/** The birth starts at the earliest thing registered, whatever it was. */
export function birthStart(log: BirthLog): string | null {
  const all = [log.firstSignsAt, log.waterBrokeAt, ...log.contractions, ...log.kittens.map(k => k.bornAt)].filter(
    (v): v is string => !!v,
  );
  if (!all.length) return null;
  return all.reduce((earliest, v) => (time(v) < time(earliest) ? v : earliest));
}

export type BirthStatus = 'not_started' | 'ongoing' | 'finished';

export function birthSummary(log: BirthLog, now: Date) {
  const start = birthStart(log);
  const end = log.endedAt ? time(log.endedAt) : now.getTime();
  const lastBornAt = log.kittens.length
    ? log.kittens.map(k => k.bornAt).reduce((latest, v) => (time(v) > time(latest) ? v : latest))
    : null;
  const status: BirthStatus = log.endedAt ? 'finished' : start ? 'ongoing' : 'not_started';
  return {
    status,
    born: log.kittens.length,
    placentas: log.kittens.filter(k => k.placentaAt).length,
    durationMs: start ? Math.max(0, end - time(start)) : null,
    lastBornAt,
    sinceLastKittenMs: lastBornAt && !log.endedAt ? Math.max(0, now.getTime() - time(lastBornAt)) : null,
  };
}

const two = (n: number) => String(n).padStart(2, '0');

/** "03 t 24 min" */
export function formatDuration(ms: number) {
  const minutes = Math.floor(ms / 60000);
  return `${two(Math.floor(minutes / 60))} t ${two(minutes % 60)} min`;
}

/** "00:42:18" */
export function formatClock(ms: number) {
  const seconds = Math.floor(ms / 1000);
  return `${two(Math.floor(seconds / 3600))}:${two(Math.floor((seconds % 3600) / 60))}:${two(seconds % 60)}`;
}

export const clockTime = (iso: string) => format(new Date(iso), 'HH:mm');

/** Placentas are counted, not matched: the next one goes on the first kitten still missing one. */
export function registerPlacenta(log: BirthLog, at: string): BirthLog {
  const index = log.kittens.findIndex(k => !k.placentaAt);
  if (index < 0) return log;
  return { ...log, kittens: log.kittens.map((k, i) => (i === index ? { ...k, placentaAt: at } : k)) };
}

/** What follows the kitten into its notes; the weight, sex and complication go to their own fields. */
export function kittenBirthNote(kitten: BirthKitten) {
  return [
    `Født kl. ${clockTime(kitten.bornAt)}`,
    kitten.presentation ? PRESENTATION_LABELS[kitten.presentation] : null,
    kitten.placentaAt ? `Morkake kl. ${clockTime(kitten.placentaAt)}` : null,
    kitten.firstNursingAt ? `Første diegivning kl. ${clockTime(kitten.firstNursingAt)}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** The litter's birth date is the local date of the first kitten. */
export function birthDateOf(log: BirthLog): string | null {
  if (!log.kittens.length) return null;
  const first = log.kittens.map(k => k.bornAt).reduce((earliest, v) => (time(v) < time(earliest) ? v : earliest));
  return format(new Date(first), 'yyyy-MM-dd');
}

/** Calendar days since the first mating; the mating date itself is day 0. Never guessed. */
export function gestationDay(matingDate: string | null | undefined, on: Date): number | null {
  if (!matingDate) return null;
  const days = differenceInCalendarDays(on, parseISO(matingDate));
  return days >= 0 ? days : null;
}
