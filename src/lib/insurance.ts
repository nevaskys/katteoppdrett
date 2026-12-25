import { addDays, format, parseISO } from 'date-fns';
import { parseCostAmount } from '@/lib/costEntry';

export type InsuranceScope = 'cat' | 'litter' | 'kitten';
export type PremiumPeriod = 'year' | 'month' | 'once';

export interface InsurancePolicy {
  id: string;
  scope: string;
  cat_id: string | null;
  litter_id: string | null;
  kitten_id: string | null;
  company: string;
  policyholder: string | null;
  insurance_type: string | null;
  vet_cover: string | null;
  life_cover: string | null;
  breeding_cover: string | null;
  hidden_defects_cover: string | null;
  deductible: string | null;
  premium: number | null;
  premium_period: string;
  start_date: string | null;
  waiting_days: number | null;
  renewal_date: string | null;
  end_date: string | null;
  breeding_change_date: string | null;
  breeding_change_note: string | null;
  reservations: string | null;
  limitations: string | null;
  notes: string | null;
  files: string[];
}

export interface InsuranceTerms {
  id: string;
  policy_id: string;
  label: string;
  valid_from: string;
  files: string[];
  notes: string | null;
  created_at: string;
}

export const PREMIUM_PERIODS: Record<PremiumPeriod, string> = { year: 'per år', month: 'per måned', once: 'engangsbeløp' };

/** The text fields of the form, with the label shown in the form and on the card. */
export const TEXT_FIELDS = [
  ['policyholder', 'Forsikringstaker'],
  ['insuranceType', 'Forsikringstype'],
  ['vetCover', 'Veterinærdekning'],
  ['lifeCover', 'Livsforsikring'],
  ['breedingCover', 'Avlsforsikring'],
  ['hiddenDefectsCover', 'Skjulte feil'],
  ['deductible', 'Egenandel'],
  ['reservations', 'Reservasjoner'],
  ['limitations', 'Begrensninger'],
] as const;
type TextField = (typeof TEXT_FIELDS)[number][0];

export type InsuranceForm = Record<TextField, string> & {
  id?: string;
  company: string;
  premium: string;
  premiumPeriod: PremiumPeriod;
  startDate: string;
  waitingDays: string;
  renewalDate: string;
  endDate: string;
  breedingChangeDate: string;
  breedingChangeNote: string;
  notes: string;
};

export const FIELD_LABELS: Record<string, string> = {
  ...Object.fromEntries(TEXT_FIELDS),
  company: 'Forsikringsselskap', premium: 'Premie', premiumPeriod: 'Premien gjelder', startDate: 'Startdato',
  waitingDays: 'Karenstid', renewalDate: 'Fornyelsesdato', endDate: 'Utløpsdato',
};

export const EMPTY_INSURANCE_FORM: InsuranceForm = {
  company: '', policyholder: '', insuranceType: '', vetCover: '', lifeCover: '', breedingCover: '', hiddenDefectsCover: '',
  deductible: '', premium: '', premiumPeriod: 'year', startDate: '', waitingDays: '', renewalDate: '', endDate: '',
  breedingChangeDate: '', breedingChangeNote: '', reservations: '', limitations: '', notes: '',
};

export function formFromPolicy(p: InsurancePolicy): InsuranceForm {
  return {
    id: p.id, company: p.company, policyholder: p.policyholder ?? '', insuranceType: p.insurance_type ?? '',
    vetCover: p.vet_cover ?? '', lifeCover: p.life_cover ?? '', breedingCover: p.breeding_cover ?? '',
    hiddenDefectsCover: p.hidden_defects_cover ?? '', deductible: p.deductible ?? '',
    premium: p.premium == null ? '' : String(p.premium).replace('.', ','),
    premiumPeriod: (p.premium_period in PREMIUM_PERIODS ? p.premium_period : 'year') as PremiumPeriod,
    startDate: p.start_date ?? '', waitingDays: p.waiting_days == null ? '' : String(p.waiting_days),
    renewalDate: p.renewal_date ?? '', endDate: p.end_date ?? '', breedingChangeDate: p.breeding_change_date ?? '',
    breedingChangeNote: p.breeding_change_note ?? '', reservations: p.reservations ?? '', limitations: p.limitations ?? '',
    notes: p.notes ?? '',
  };
}

/** Eleven digits in a row (optionally split 6 + 5) is how a Norwegian national ID number is written. */
export const looksLikeNationalId = (text: string) => /(^|\D)\d{6}[ .-]?\d{5}(\D|$)/.test(text);
export const scrubNationalId = (text: string) => text.replace(/(^|\D)\d{6}[ .-]?\d{5}(?=\D|$)/g, '$1[fjernet]');

const FREE_TEXT: (keyof InsuranceForm)[] = [...TEXT_FIELDS.map(([key]) => key), 'company', 'breedingChangeNote', 'notes'];

export function insuranceFormError(form: InsuranceForm): string | null {
  if (!form.company.trim()) return 'Skriv inn forsikringsselskap.';
  if (form.premium.trim() && parseCostAmount(form.premium) === null) return 'Premien må være et beløp større enn 0 (maks to desimaler).';
  if (form.waitingDays.trim() && !/^\d{1,4}$/.test(form.waitingDays.trim())) return 'Karenstid skrives som antall dager, for eksempel 20.';
  if (form.waitingDays.trim() && !form.startDate) return 'Legg inn startdato for å regne ut når karenstiden er over.';
  if (form.startDate && form.endDate && form.endDate < form.startDate) return 'Utløpsdatoen kan ikke være før startdatoen.';
  if (FREE_TEXT.some((key) => looksLikeNationalId(String(form[key] ?? ''))))
    return 'Et av feltene ser ut til å inneholde et fødselsnummer. Fjern det før du lagrer.';
  return null;
}

const text = (value: string) => value.trim() || null;

export function insurancePayload(form: InsuranceForm) {
  return {
    company: form.company.trim(), policyholder: text(form.policyholder), insurance_type: text(form.insuranceType),
    vet_cover: text(form.vetCover), life_cover: text(form.lifeCover), breeding_cover: text(form.breedingCover),
    hidden_defects_cover: text(form.hiddenDefectsCover), deductible: text(form.deductible),
    premium: form.premium.trim() ? parseCostAmount(form.premium) : null, premium_period: form.premiumPeriod,
    start_date: form.startDate || null, waiting_days: form.waitingDays.trim() ? Number(form.waitingDays.trim()) : null,
    renewal_date: form.renewalDate || null, end_date: form.endDate || null,
    breeding_change_date: form.breedingChangeDate || null, breeding_change_note: text(form.breedingChangeNote),
    reservations: text(form.reservations), limitations: text(form.limitations), notes: text(form.notes),
  };
}

export type PolicyState = 'upcoming' | 'waiting' | 'active' | 'ended';
export const POLICY_STATE_LABELS: Record<PolicyState, string> = {
  upcoming: 'Ikke startet', waiting: 'I karenstid', active: 'Registrert som løpende', ended: 'Utløpt',
};

type Dated = Pick<InsurancePolicy, 'start_date' | 'waiting_days' | 'end_date'>;

/** The day the waiting period is over, or null when it cannot be worked out. */
export function waitingEnds(policy: Dated): string | null {
  if (!policy.start_date || !policy.waiting_days) return null;
  return format(addDays(parseISO(policy.start_date), policy.waiting_days), 'yyyy-MM-dd');
}

/** Where a registered insurance stands on a day, from its own dates only; it says nothing about cover. */
export function policyState(policy: Dated, today: string): PolicyState {
  if (policy.end_date && policy.end_date < today) return 'ended';
  if (policy.start_date && policy.start_date > today) return 'upcoming';
  const ends = waitingEnds(policy);
  return ends && today < ends ? 'waiting' : 'active';
}

export type KittenInsurance =
  | { kind: 'own' | 'litter'; policy: InsurancePolicy; state: PolicyState }
  | { kind: 'none' };

/** A kitten's own insurance goes before the litter's; an expired one counts as none. */
export function kittenInsuranceStatus(kittenId: string, policies: InsurancePolicy[], today: string): KittenInsurance {
  const live = policies.filter((p) => policyState(p, today) !== 'ended');
  const own = live.find((p) => p.scope === 'kitten' && p.kitten_id === kittenId);
  if (own) return { kind: 'own', policy: own, state: policyState(own, today) };
  const litter = live.find((p) => p.scope === 'litter');
  return litter ? { kind: 'litter', policy: litter, state: policyState(litter, today) } : { kind: 'none' };
}

export function kittenInsuranceLabel(status: KittenInsurance): string {
  if (status.kind === 'none') return 'Ingen forsikring registrert';
  const suffix = status.state === 'active' ? '' : ` · ${POLICY_STATE_LABELS[status.state].toLowerCase()}`;
  return `${status.kind === 'own' ? 'Egen forsikring' : 'Kullforsikring'} – ${status.policy.company}${suffix}`;
}

export interface InsuranceSuggestion {
  company?: string | null; policyholder?: string | null; insuranceType?: string | null; vetCover?: string | null;
  lifeCover?: string | null; breedingCover?: string | null; hiddenDefectsCover?: string | null; deductible?: string | null;
  premium?: number | null; premiumPeriod?: string | null; startDate?: string | null; waitingDays?: number | null;
  renewalDate?: string | null; endDate?: string | null; reservations?: string | null; limitations?: string | null;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Puts what was read from a document into the fields the breeder has left empty and names them,
 * so she can check each one. Nothing she typed is overwritten, and ID numbers are taken out.
 */
export function applySuggestions(form: InsuranceForm, s: InsuranceSuggestion): { form: InsuranceForm; fields: string[] } {
  const next = { ...form };
  const fields: string[] = [];
  const put = (key: keyof InsuranceForm, value: string | null | undefined) => {
    const clean = value ? scrubNationalId(String(value)).trim() : '';
    if (!clean || String(next[key] ?? '').trim()) return;
    (next as Record<string, unknown>)[key] = clean;
    fields.push(key);
  };
  put('company', s.company);
  for (const [key] of TEXT_FIELDS) put(key, s[key]);
  if (typeof s.premium === 'number' && s.premium > 0 && !next.premium.trim()) {
    put('premium', String(Math.round(s.premium * 100) / 100).replace('.', ','));
    if (s.premiumPeriod && s.premiumPeriod in PREMIUM_PERIODS) next.premiumPeriod = s.premiumPeriod as PremiumPeriod;
  }
  if (Number.isInteger(s.waitingDays) && (s.waitingDays as number) > 0) put('waitingDays', String(s.waitingDays));
  for (const key of ['startDate', 'renewalDate', 'endDate'] as const) if (s[key] && ISO.test(s[key] as string)) put(key, s[key]);
  return { form: next, fields };
}

export interface InsuranceCost { insurance_policy_id: string | null; amount: number; direction: string; category: string; is_unpaid?: boolean }

/** Premiums, vet costs and payouts registered in the economy for one insurance. */
export function insuranceTotals(entries: InsuranceCost[], policyId: string) {
  const totals = { premiums: 0, vet: 0, payouts: 0, other: 0 };
  for (const e of entries) {
    if (e.insurance_policy_id !== policyId || e.is_unpaid) continue;
    if (e.direction === 'income') totals.payouts += Number(e.amount);
    else if (e.category === 'forsikring') totals.premiums += Number(e.amount);
    else if (e.category === 'veterinær') totals.vet += Number(e.amount);
    else totals.other += Number(e.amount);
  }
  return totals;
}

/** The task is done when every living kitten is ticked off; a litter without kittens is never done this way. */
export const checklistDone = (checkedIds: string[], kittenIds: string[]) =>
  kittenIds.length > 0 && kittenIds.every((id) => checkedIds.includes(id));

/** The version of the terms that applied on a day: the newest one valid from that day or earlier. */
export function termsInForce<T extends Pick<InsuranceTerms, 'valid_from' | 'created_at'>>(terms: T[], date: string): T | null {
  return [...terms]
    .filter((t) => t.valid_from <= date)
    .sort((a, b) => b.valid_from.localeCompare(a.valid_from) || b.created_at.localeCompare(a.created_at))[0] ?? null;
}

export const INSURANCE_TASK_KINDS = ['renewal', 'expiry', 'waiting', 'breeding', 'litter_insurance', 'litter_delivery_insurance'];
/** Explain the failed step without exposing document contents or raw server messages. */
export function insuranceSaveError(error: unknown, step: 'session' | 'file' | 'policy'): string {
  const e = error as { code?: string; status?: number; statusCode?: string | number; message?: string } | null;
  const status = Number(e?.status ?? e?.statusCode);
  const code = e?.code;
  if (step === 'session' || status === 401 || code === 'PGRST301')
    return 'Innloggingen kunne ikke bekreftes. Kopier opplysningene før du laster siden på nytt og logger inn igjen.';
  const detail = code && /^[A-Z0-9]{5,12}$/.test(code) ? ` (feilkode ${code})` : '';
  if (step === 'file') {
    if (status === 413) return 'Vedlegget er for stort. Velg en mindre fil og prøv igjen.';
    if (status === 403) return 'Vedlegget kunne ikke lastes opp med denne innloggingen. Opplysningene står fortsatt i skjemaet.';
    return 'Kunne ikke laste opp forsikringsbeviset. Prøv igjen, eller fjern vedlegget og lagre opplysningene først.';
  }
  if (code === '42501' || status === 403)
    return `Forsikringen kunne ikke lagres med denne innloggingen. Kontroller at katten eller kullet tilhører kontoen din.${detail}`;
  if (code === '23514' || code === '22007' || code === '22008' || code === '22P02')
    return `Et beløp, en dato eller en annen opplysning kunne ikke lagres. Kontroller feltene og prøv igjen.${detail}`;
  return `Kunne ikke lagre forsikringsopplysningene. De står fortsatt i skjemaet, så du kan prøve igjen.${detail}`;
}
export const INSURANCE_DISCLAIMER =
  'BreedingBoard garanterer ikke forsikringsdekning og tolker ikke vilkårene. Det som står her er dine egne notater – gjeldende forsikringsavtale er alltid styrende.';
