// Heat (løpetid) and behaviour observations per cat. Signs are stored as their Norwegian labels.
export const HEAT_SIGNS = [
  'Roper / mjauer mye', 'Ruller seg', 'Løfter bakparten og tråkker', 'Ekstra kjælen', 'Urolig',
  'Markering', 'Mindre matlyst', 'Slikker seg mye bak',
];
export const FEMALE_BEHAVIOUR_SIGNS = ['Markering', 'Roper / mjauer mye', 'Urolig', 'Mindre matlyst', 'Utagerende mot andre katter'];
export const MALE_SIGNS = [
  'Markering', 'Roper / mjauer mye', 'Urolig', 'Mindre matlyst', 'Går ned i vekt',
  'Interessert i hunnkatter', 'Utagerende mot andre katter',
];

export type BehaviourKind = 'heat' | 'behaviour';
export interface BehaviourForm { id?: string; kind: BehaviourKind; start: string; end: string; time: string; signs: string[]; notes: string }
export interface BehaviourEntry { id: string; kind: string; start_date: string; end_date: string | null; observed_time: string | null; signs: string[]; notes: string | null; created_by?: string | null }

export const signsFor = (kind: BehaviourKind, isMale: boolean) => (isMale ? MALE_SIGNS : kind === 'heat' ? HEAT_SIGNS : FEMALE_BEHAVIOUR_SIGNS);

/** Returns why the form cannot be saved, or null when it can. */
export function behaviourFormError(form: BehaviourForm): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.start)) return 'Velg dato.';
  if (form.end && form.end < form.start) return 'Til-dato kan ikke være før fra-dato.';
  if (form.kind === 'behaviour' && form.signs.length === 0 && !form.notes.trim()) return 'Velg minst én observasjon eller skriv et notat.';
  return null;
}

export function behaviourPayload(form: BehaviourForm, isMale: boolean) {
  const kind: BehaviourKind = isMale ? 'behaviour' : form.kind;
  return {
    kind,
    start_date: form.start,
    end_date: kind === 'heat' && form.end ? form.end : null,
    observed_time: form.time || null,
    signs: form.signs,
    notes: form.notes.trim() || null,
  };
}

const dayNumber = (iso: string) => Math.round(Date.parse(`${iso.slice(0, 10)}T12:00:00Z`) / 86400000);

/** Length of a heat in days, counting both the first and the last day. */
export const heatDays = (e: { start_date: string; end_date: string | null }) => (e.end_date ? dayNumber(e.end_date) - dayNumber(e.start_date) + 1 : null);

/** Days from the start of the previous heat to the start of each heat, keyed by entry id. */
export function daysSincePreviousHeat(entries: BehaviourEntry[]): Record<string, number> {
  const heats = entries.filter((e) => e.kind === 'heat').sort((a, b) => a.start_date.localeCompare(b.start_date));
  const result: Record<string, number> = {};
  heats.forEach((h, i) => { if (i > 0) result[h.id] = dayNumber(h.start_date) - dayNumber(heats[i - 1].start_date); });
  return result;
}
