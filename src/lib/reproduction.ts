export const REPRODUCTION_OUTCOMES = {
  pending: 'Avventer utfall',
  not_pregnant: 'Ikke drektig',
  miscarriage_all: 'Spontanabort – hele kullet',
  birth: 'Fødsel',
  unknown: 'Ukjent utfall',
} as const;
export interface Reproduction {
  historical: boolean;
  confirmed: boolean;
  partialMiscarriage: boolean;
  outcome: keyof typeof REPRODUCTION_OUTCOMES;
  deadFetuses: number | null;
  cause: string;
  veterinaryNotes: string;
}
export const emptyReproduction: Reproduction = { historical: false, confirmed: false, partialMiscarriage: false, outcome: 'pending', deadFetuses: null, cause: '', veterinaryNotes: '' };
export function parseReproduction(value: unknown): Reproduction | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  return { historical: v.historical === true, confirmed: v.confirmed === true, partialMiscarriage: v.partialMiscarriage === true,
    outcome: typeof v.outcome === 'string' && v.outcome in REPRODUCTION_OUTCOMES ? v.outcome as Reproduction['outcome'] : 'pending',
    deadFetuses: typeof v.deadFetuses === 'number' ? v.deadFetuses : null,
    cause: typeof v.cause === 'string' ? v.cause : '', veterinaryNotes: typeof v.veterinaryNotes === 'string' ? v.veterinaryNotes : '' };
}
/** A birth resolves only the awaiting outcome; preserve every explicit outcome and all history. */
export function reproductionForBirth(value: unknown, birthDate?: string | null): Reproduction | null {
  const r = parseReproduction(value);
  return r && birthDate && r.outcome === 'pending' ? { ...r, outcome: 'birth' } : r;
}
/** Pregnancy follow-up stops at birth, but an active born litter can still be completed. */
export function canAdvanceReproduction(value: unknown, birthDate?: string | null) {
  const r = reproductionForBirth(value, birthDate);
  return !r || (!r.historical && (r.outcome === 'pending' || r.outcome === 'birth'));
}
export function reproductionLabel(value: unknown, birthDate?: string | null, birthLabel = 'Fødsel') {
  const r = reproductionForBirth(value, birthDate);
  if (!r) return '';
  return [r.confirmed && 'Drektighet bekreftet', r.partialMiscarriage && 'Spontanabort – deler av kullet', r.outcome === 'birth' ? birthLabel : REPRODUCTION_OUTCOMES[r.outcome], r.historical && 'Historisk'].filter(Boolean).join(' · ');
}
/** Only explicit historical/closed outcomes leave the active follow-up; existing rows retain their behaviour. */
export function followsPregnancy(value: unknown) {
  const r = parseReproduction(value);
  return !r || (!r.historical && r.outcome === 'pending');
}
/** Preserve the old caller's birth rule for old records; new outcomes cannot manufacture a born litter. */
export function countsAsBorn(value: unknown, birthDate: string | null, count: number | null, rowCount = 0, legacyCountOnly = false) {
  const r = parseReproduction(value);
  if (!r) return !!birthDate || (legacyCountOnly && (count ?? 0) > 0);
  if (r.outcome === 'not_pregnant' || r.outcome === 'miscarriage_all') return false;
  return (!!birthDate || r.outcome === 'birth') && Math.max(count ?? 0, rowCount) > 0;
}