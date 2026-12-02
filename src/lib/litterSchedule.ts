import { addDays, differenceInDays, format, isValid, parseISO, startOfDay } from 'date-fns';

/** Kittens go to their new homes at exactly 14 weeks. */
export const DELIVERY_DAYS = 98;
/** NRR registration deadline: 12 weeks. */
export const NRR_DEADLINE_DAYS = 84;
/** First vet visit (first vaccine) default: week 9 (range 9–11). */
export const FIRST_VET_DAYS = 63;
/** Second vet visit default: 4 weeks after the first. */
export const SECOND_VET_GAP_DAYS = 28;

export type MilestoneType = 'required' | 'optional' | 'deadline';

export interface Milestone {
  id: string;
  task: string;
  type: MilestoneType;
  category: string;
  /** Default offset from birth when it does not depend on another milestone */
  defaultDays: number;
}

export const MILESTONES: Milestone[] = [
  { id: 'weighing-day1', defaultDays: 0, task: 'Veiing og registrering av alle kattunger', type: 'required', category: 'Etter fødsel' },
  { id: 'daily-weighing', defaultDays: 1, task: 'Start daglig veiing av kattunger (uke 1-8)', type: 'required', category: 'Etter fødsel' },
  { id: 'deworming-consider', defaultDays: 21, task: 'Vurder ormebehandling – rådfør deg med veterinær om du er usikker', type: 'optional', category: 'Etter fødsel' },

  { id: 'vet-1', defaultDays: FIRST_VET_DAYS, task: '1. veterinærbesøk: første vaksine (uke 9-11)', type: 'required', category: 'Veterinær' },
  { id: 'vet-2', defaultDays: FIRST_VET_DAYS + SECOND_VET_GAP_DAYS, task: '2. veterinærbesøk: andre vaksine, ID-chip og helseattest', type: 'required', category: 'Veterinær' },

  { id: 'nrr-registration', defaultDays: NRR_DEADLINE_DAYS, task: 'Registrere kullet hos NRR (frist 12 uker)', type: 'deadline', category: 'Registrering (NRR)' },
  { id: 'pedigrees', defaultDays: NRR_DEADLINE_DAYS, task: 'Stamtavler bestilt/mottatt', type: 'required', category: 'Registrering (NRR)' },

  { id: 'deworming-pre-delivery', defaultDays: DELIVERY_DAYS - 7, task: 'Vurder ormebehandling – rådfør deg med veterinær', type: 'optional', category: 'Levering' },
  { id: 'delivery', defaultDays: DELIVERY_DAYS, task: 'Levering (14 uker)', type: 'required', category: 'Levering' },
];

export const HANDOVER_CHECKLIST = [
  { id: 'contract', label: 'Kjøpekontrakt signert' },
  { id: 'health-cert', label: 'Helseattest med' },
  { id: 'vaccination-card', label: 'Vaksinasjonskort / pass med' },
  { id: 'pedigree', label: 'Stamtavle (eller bekreftelse fra NRR)' },
  { id: 'ownership-transfer', label: 'Eierskifte registrert' },
  { id: 'food-sample', label: 'Fôrprøve med' },
];

export interface ResolvedMilestone extends Milestone {
  date: Date;
  overridden: boolean;
  warning: string | null;
}

export function parseBirthDate(birthDate: string): Date {
  return startOfDay(parseISO(birthDate));
}

function parseOverride(value: string | undefined): Date | null {
  if (!value) return null;
  const d = startOfDay(parseISO(value));
  return isValid(d) ? d : null;
}

export function toIsoDate(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

/** Resolves every milestone's date from birth date plus the litter's saved overrides. */
export function resolveMilestones(birthDate: string, overrides: Record<string, string> = {}): ResolvedMilestone[] {
  const birth = parseBirthDate(birthDate);
  const dates: Record<string, { date: Date; overridden: boolean }> = {};

  for (const m of MILESTONES) {
    const own = parseOverride(overrides[m.id]);
    if (own) {
      dates[m.id] = { date: own, overridden: true };
    } else if (m.id === 'vet-2') {
      // Follows the first visit unless set explicitly
      dates[m.id] = { date: addDays(dates['vet-1'].date, SECOND_VET_GAP_DAYS), overridden: false };
    } else {
      dates[m.id] = { date: addDays(birth, m.defaultDays), overridden: false };
    }
  }
  // deworming-pre-delivery follows delivery (listed before it, so set it once delivery is known)
  if (!dates['deworming-pre-delivery'].overridden) {
    dates['deworming-pre-delivery'].date = addDays(dates['delivery'].date, -7);
  }

  const delivery = dates['delivery'].date;
  const nrrDeadline = addDays(birth, NRR_DEADLINE_DAYS);

  return MILESTONES.map((m) => {
    const { date, overridden } = dates[m.id];
    let warning: string | null = null;
    if ((m.id === 'vet-1' || m.id === 'vet-2') && date > delivery) warning = 'Etter levering';
    if (m.id === 'vet-2' && date <= dates['vet-1'].date) warning = 'Før 1. besøk';
    if (m.id === 'nrr-registration' && date > nrrDeadline) warning = 'Etter fristen (12 uker)';
    return { ...m, date, overridden, warning };
  });
}

/** Age in weeks (one decimal) on a given date. */
export function weeksAfterBirth(birthDate: string, date: Date): number {
  return Math.round((differenceInDays(date, parseBirthDate(birthDate)) / 7) * 10) / 10;
}

export function dateFromWeeks(birthDate: string, weeks: number): Date {
  return addDays(parseBirthDate(birthDate), Math.round(weeks * 7));
}
