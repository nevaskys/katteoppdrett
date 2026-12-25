/** Health records on a cat: DNA reports, HD x-rays, vaccinations and other dated findings. */
export const HEALTH_KINDS = {
  dna: 'DNA-rapport',
  hd: 'HD-røntgen (hofteleddsdysplasi)',
  vaccination: 'Vaksine',
  passport: 'Pass og ID',
  veterinary: 'Veterinærbesøk / epikrise',
  other: 'Annet',
} as const;
export type HealthKind = keyof typeof HEALTH_KINDS;
export const HEALTH_KIND_ORDER: HealthKind[] = ['passport', 'vaccination', 'veterinary', 'dna', 'hd', 'other'];
export const HEALTH_GROUP_TITLES: Record<HealthKind, string> = {
  dna: 'DNA-rapporter',
  hd: 'HD-røntgen',
  vaccination: 'Vaksiner',
  passport: 'Pass og identifikasjon',
  veterinary: 'Veterinærbesøk / epikriser',
  other: 'Annet',
};

export const HD_GRADES = {
  normal: 'Normal',
  borderline: 'Grensetilfelle',
  grade1: 'Grad 1',
  grade2: 'Grad 2',
  grade3: 'Grad 3',
} as const;
export type HdGrade = keyof typeof HD_GRADES;

/** Suggestions only; any laboratory name can be typed. */
export const DNA_LABS = ['MyCatDNA', 'Felome', 'Laboklin', 'UC Davis VGL', 'Langford Vets'];

export interface HealthForm {
  id?: string;
  kind: HealthKind;
  date: string;
  title: string;
  result: string;
  hdLeft: string;
  hdRight: string;
  notes: string;
  /** Passport only: the cat's microchip / ID number and the passport number. */
  chipNumber: string;
  passportNumber: string;
  /** Vaccination only: the day the breeder wants a reminder about the next dose. */
  remindDate: string;
}

export const healthKindOf = (value: string): HealthKind => (value in HEALTH_KINDS ? (value as HealthKind) : 'other');
const gradeLabel = (value?: string | null) => (value && value in HD_GRADES ? HD_GRADES[value as HdGrade] : 'ikke oppgitt');

/** Both hips are always named, so a missing side is visible instead of silently absent. */
export function hdSummary(left?: string | null, right?: string | null) {
  return `Venstre: ${gradeLabel(left)} · Høyre: ${gradeLabel(right)}`;
}

/** Returns the reason a form cannot be saved, or null when it can. */
export function healthFormError(form: HealthForm): string | null {
  if (form.kind === 'hd' && !(form.hdLeft in HD_GRADES) && !(form.hdRight in HD_GRADES)) return 'Velg resultat for venstre eller høyre hofte.';
  if (form.kind === 'other' && !form.title.trim()) return 'Skriv hva registreringen gjelder.';
  if (form.kind === 'vaccination' && form.remindDate && form.date && form.remindDate <= form.date) return 'Påminnelsen må være etter datoen vaksinen ble gitt.';
  return null;
}

const text = (value: string) => value.trim() || null;

/** Row values for one record; fields that do not belong to the type are cleared. */
export function healthPayload(form: HealthForm) {
  const hd = form.kind === 'hd';
  const defaultTitle = { dna: 'DNA-rapport', hd: 'HD-røntgen', vaccination: 'Vaksine', passport: 'Pass', veterinary: 'Veterinærbesøk', other: '' }[form.kind];
  return {
    kind: form.kind,
    record_date: form.date || null,
    title: hd || form.kind === 'passport' ? defaultTitle : form.title.trim() || defaultTitle,
    result: form.kind === 'dna' || form.kind === 'other' || form.kind === 'veterinary' ? text(form.result) : null,
    hd_left: hd && form.hdLeft in HD_GRADES ? form.hdLeft : null,
    hd_right: hd && form.hdRight in HD_GRADES ? form.hdRight : null,
    notes: text(form.notes),
    chip_number: form.kind === 'passport' ? text(form.chipNumber) : null,
    passport_number: form.kind === 'passport' ? text(form.passportNumber) : null,
    remind_date: form.kind === 'vaccination' ? form.remindDate || null : null,
  };
}

/** The same day a number of months later (yyyy-MM-dd); the last day of the month when that day does not exist. */
export function monthsAfter(date: string, months: number) {
  const [y, m, d] = date.split('-').map(Number);
  if (!y || !m || !d) return '';
  const first = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d, last));
  return first.toISOString().slice(0, 10);
}

/** «ID-nummer 123 · Passnummer NO456», or an empty string when neither is registered. */
export function identityLine(chip?: string | null, passport?: string | null) {
  return [chip?.trim() && `ID-nummer ${chip.trim()}`, passport?.trim() && `Passnummer ${passport.trim()}`].filter(Boolean).join(' · ');
}

/** Storage-safe file name that keeps the original name readable. */
export function healthFileName(name: string) {
  const safe = name.normalize('NFKD').replace(/[^\w.-]+/g, '_').replace(/^_+/, '').slice(-60);
  return safe || 'vedlegg';
}

/** Display name of a stored file: the original name without the folder and unique prefix. */
export function healthFileLabel(path: string) {
  return (path.split('/').pop() ?? path).replace(/^\d+-[a-z0-9]+-/, '');
}
