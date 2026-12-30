import { emptyReproduction, followsPregnancy, parseReproduction, reproductionForBirth, type Reproduction } from './reproduction';
import { addDays, format, isValid, parseISO } from 'date-fns';
import { DELIVERY_DAYS, NRR_DEADLINE_DAYS } from './litterSchedule';

export type MatingResult = 'pending' | 'pregnant' | 'not_pregnant';
export type MatingOutcome = MatingResult | 'miscarriage_all' | 'miscarriage_partial';

/** The select value for a mating, including the two miscarriage outcomes. */
export function matingOutcomeValue(result: MatingResult, reproduction?: unknown): MatingOutcome {
  const r = parseReproduction(reproduction);
  if (r?.outcome === 'miscarriage_all') return 'miscarriage_all';
  if (r?.partialMiscarriage) return 'miscarriage_partial';
  return result;
}

/** Same result/reproduction update in the inline select and the full edit form. */
export function matingOutcomePatch(value: MatingOutcome, reproduction?: unknown): { result: MatingResult; reproduction: Reproduction | null } {
  const current = parseReproduction(reproduction);
  if (value === 'miscarriage_all' || value === 'miscarriage_partial') {
    return {
      result: 'pregnant',
      reproduction: {
        ...(current ?? emptyReproduction),
        confirmed: true,
        outcome: value === 'miscarriage_all' ? 'miscarriage_all' : 'pending',
        partialMiscarriage: value === 'miscarriage_partial',
      },
    };
  }
  return {
    result: value,
    reproduction: current ? {
      ...current,
      confirmed: value === 'pregnant',
      outcome: value === 'not_pregnant' ? 'not_pregnant' : 'pending',
      partialMiscarriage: false,
    } : null,
  };
}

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
  reproduction?: unknown;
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
export interface PossibleLitterRecord {
  id: string;
  name: string;
  motherId?: string | null;
  fatherId?: string | null;
  matingDate?: string | null;
  matingDateFrom?: string | null;
  matingDateTo?: string | null;
  birthDate?: string | null;
  reproduction?: unknown;
}

export function possibleLitterMatings(rows: MatingRow[], cats: { id: string; gender: string }[], litters: PossibleLitterRecord[] = []) {
  return rows.flatMap((row) => {
    if (row.result === 'not_pregnant' || !followsPregnancy(row.reproduction)) return [];
    const mother = cats.find((cat) => cat.gender === 'female' && (cat.id === row.cat_id || cat.id === row.partner_cat_id));
    if (!mother) return [];
    const registered = litters.filter((l) => l.motherId === mother.id).map((l): LitterMating => ({
      id: l.id, litterId: l.id, name: l.name, partnerCatId: l.fatherId ?? null, partnerName: '',
      dateFrom: l.matingDateFrom || l.matingDate || null, dateTo: l.matingDateTo || null,
      birthDate: l.birthDate || null, asMother: true, reproduction: l.reproduction,
    }));
    if (mergeLitterMatings([row], registered, mother.id).linked[row.id]) return [];
    return [{ row, motherId: mother.id }];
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

/** A litter (own or sired elsewhere) seen as a mating of the cat whose page is open. */
export interface LitterMating {
  id: string;
  /** Own litters link to the litter page; litters at other catteries have no page. */
  litterId: string | null;
  name: string;
  partnerCatId: string | null;
  partnerName: string;
  dateFrom: string | null;
  dateTo: string | null;
  birthDate: string | null;
  /** The viewed cat is the mother: she has one litter per pregnancy, so the dates alone identify the mating. */
  asMother?: boolean;
  reproduction?: unknown;
}

/** Titles and country prefixes vary between entries, so one name may contain the other. */
function sameName(a: string, b: string) {
  const x = norm(a), y = norm(b);
  return !!x && !!y && (x.includes(y) || y.includes(x));
}

const dayNumber = (iso: string) => Math.round(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);

/** True when a logged mating and a litter are the same mating: same partner, dates that fit. */
function sameMating(row: MatingRow, litter: LitterMating, viewedCatId: string) {
  if ((row.result === 'not_pregnant' && !litter.reproduction) || !row.mating_date) return false;
  const rowPartnerId = row.cat_id === viewedCatId ? row.partner_cat_id : row.cat_id;
  const samePartner = rowPartnerId && litter.partnerCatId
    ? rowPartnerId === litter.partnerCatId
    : sameName(matingPartnerName(row, viewedCatId), litter.partnerName);
  if (!samePartner && !litter.asMother) return false;
  const day = dayNumber(row.mating_date);
  if (litter.dateFrom) return day >= dayNumber(litter.dateFrom) - 7 && day <= dayNumber(litter.dateTo || litter.dateFrom) + 7;
  if (litter.birthDate) { const before = dayNumber(litter.birthDate) - day; return before >= 55 && before <= 75; }
  return false;
}

/**
 * Successful matings are often registered only as a litter. They are added to the log,
 * and a logged mating that became a litter is linked to it instead of being listed twice.
 */
export function mergeLitterMatings(rows: MatingRow[], litters: LitterMating[], viewedCatId: string) {
  const linked: Record<string, LitterMating> = {};
  const extra: LitterMating[] = [];
  for (const storedLitter of litters) {
    const litter = { ...storedLitter, reproduction: reproductionForBirth(storedLitter.reproduction, storedLitter.birthDate) };
    if (!litter.birthDate && !litter.dateFrom && !litter.reproduction) continue;
    const match = rows.find((row) => !linked[row.id] && sameMating(row, litter, viewedCatId));
    if (match) linked[match.id] = litter; else extra.push(litter);
  }
  const countsPregnancy = (l: LitterMating) => { const r = parseReproduction(l.reproduction); return !!l.birthDate || !r || r.confirmed || r.partialMiscarriage || r.outcome === 'birth' || r.outcome === 'miscarriage_all'; };
  const successful = rows.filter((r) => linked[r.id] ? countsPregnancy(linked[r.id]) : r.reproduction ? countsPregnancy({ reproduction: r.reproduction } as LitterMating) : r.result === 'pregnant').length + extra.filter(countsPregnancy).length;
  return {
    linked,
    extra,
    summary: {
      total: rows.length + extra.length,
      successful,
      notPregnant: rows.filter((r) => linked[r.id] ? parseReproduction(linked[r.id].reproduction)?.outcome === 'not_pregnant' : r.reproduction ? parseReproduction(r.reproduction)?.outcome === 'not_pregnant' : r.result === 'not_pregnant').length + extra.filter(l => parseReproduction(l.reproduction)?.outcome === 'not_pregnant').length,
      pending: rows.filter((r) => r.result === 'pending' && !linked[r.id] && followsPregnancy(r.reproduction)).length + extra.filter(l => l.reproduction && followsPregnancy(l.reproduction)).length,
    },
  };
}
