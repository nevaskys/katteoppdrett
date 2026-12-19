import { differenceInCalendarDays, isValid, parseISO } from 'date-fns';

/** Calendar-day ages on a weighing date; absent dates are never estimated. */
export function motherWeightDays(date: string, matingDate?: string | null, birthDate?: string | null) {
  const weighing = parseISO(date);
  const since = (reference?: string | null) => {
    if (!reference || !isValid(weighing)) return null;
    const start = parseISO(reference);
    if (!isValid(start)) return null;
    const days = differenceInCalendarDays(weighing, start);
    return days >= 0 ? days : null;
  };
  return { afterMating: since(matingDate), kittenAge: since(birthDate) };
}

export function motherWeightDayLabel(date: string, matingDate?: string | null, birthDate?: string | null) {
  const { afterMating, kittenAge } = motherWeightDays(date, matingDate, birthDate);
  return [
    afterMating === null ? null : `${afterMating} ${afterMating === 1 ? 'dag' : 'dager'} etter første parring`,
    kittenAge === null ? null : `Kattungene er ${kittenAge} ${kittenAge === 1 ? 'dag' : 'dager'}`,
  ].filter(Boolean).join(' · ');
}