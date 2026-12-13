import { addDays, format, isValid, parseISO } from 'date-fns';
import { DELIVERY_DAYS, NRR_DEADLINE_DAYS } from './litterSchedule';

export type MatingResult = 'pending' | 'pregnant' | 'not_pregnant';

/** Estimates from the first mating, not a confirmation of pregnancy or actual birth. */
export function matingEstimates(date: string | null | undefined, result: MatingResult) {
  if (!date || result === 'not_pregnant' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const start = parseISO(date);
  if (!isValid(start)) return null;
  const iso = (days: number) => format(addDays(start, days), 'yyyy-MM-dd');
  return {
    pinkFrom: iso(20),
    birth: iso(65),
    twelveWeeks: iso(65 + NRR_DEADLINE_DAYS),
    fourteenWeeks: iso(65 + DELIVERY_DAYS),
  };
}

export const MATING_RESULT_LABEL: Record<MatingResult, string> = {
  pending: 'Avventer',
  pregnant: 'Drektig',
  not_pregnant: 'Ikke drektig',
};

export interface MatingRow {
  id: string;
  cat_id: string;
  partner_cat_id: string | null;
  partner_name: string;
  mating_date: string | null;
  mating_date_to: string | null;
  result: MatingResult;
  notes: string | null;
  cat?: { name: string } | null;
  partner?: { name: string } | null;
}

export interface MatingSummary {
  attempts: number;
  pregnant: number;
  notPregnant: number;
  pending: number;
}

/** Counts mating attempts by outcome. Attempts are never counted as born litters. */
export function summarizeMatings(rows: { result: MatingResult }[]): MatingSummary {
  return {
    attempts: rows.length,
    pregnant: rows.filter((r) => r.result === 'pregnant').length,
    notPregnant: rows.filter((r) => r.result === 'not_pregnant').length,
    pending: rows.filter((r) => r.result === 'pending').length,
  };
}

/** The other cat in a mating, seen from the cat whose page is open. */
export function matingPartnerName(row: MatingRow, viewedCatId: string): string {
  if (row.cat_id === viewedCatId) return row.partner?.name || row.partner_name || '';
  return row.cat?.name || '';
}

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

/** Possible litters belong to an owned female; unsuccessful attempts remain in the cat log only. */
export function possibleLitterMatings(rows: MatingRow[], cats: { id: string; gender: string }[]) {
  return rows.flatMap((row) => {
    if (row.result === 'not_pregnant') return [];
    const mother = cats.find((cat) => cat.gender === 'female' && (cat.id === row.cat_id || cat.id === row.partner_cat_id));
    return mother ? [{ row, motherId: mother.id }] : [];
  });
}

/** Links a typed partner name to one of the user's own cats, when the name matches exactly. */
export function resolvePartnerCatId(
  name: string,
  cats: { id: string; name: string }[],
  selfId: string,
): string | null {
  const n = norm(name);
  if (!n) return null;
  return cats.find((c) => c.id !== selfId && norm(c.name) === n)?.id ?? null;
}
