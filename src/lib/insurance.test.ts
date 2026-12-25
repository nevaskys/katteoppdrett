import { describe, expect, it } from 'vitest';
import {
  EMPTY_INSURANCE_FORM, applySuggestions, checklistDone, insuranceFormError, insurancePayload, insuranceSaveError, insuranceTotals,
  kittenInsuranceStatus, policyState, termsInForce, type InsurancePolicy,
} from './insurance';

const policy = (over: Partial<InsurancePolicy>): InsurancePolicy => ({
  id: 'p', scope: 'litter', cat_id: null, litter_id: 'l', kitten_id: null, company: 'Selskap', policyholder: null,
  insurance_type: null, vet_cover: null, life_cover: null, breeding_cover: null, hidden_defects_cover: null, deductible: null,
  premium: null, premium_period: 'year', start_date: null, waiting_days: null, renewal_date: null, end_date: null,
  breeding_change_date: null, breeding_change_note: null, reservations: null, limitations: null, notes: null, files: [], ...over,
});

describe('forsikring', () => {
  it('skiller feil ved innlogging, vedlegg og lagring uten å vise private servermeldinger', () => {
    expect(insuranceSaveError(null, 'session')).toMatch(/Innloggingen/);
    expect(insuranceSaveError({ statusCode: '413' }, 'file')).toMatch(/for stort/);
    expect(insuranceSaveError(new TypeError('Failed to fetch'), 'file')).toMatch(/forsikringsbeviset/);
    expect(insuranceSaveError({ code: '23514', message: 'private document contents' }, 'policy')).toMatch(/feilkode 23514/);
    expect(insuranceSaveError({ code: '42501' }, 'policy')).toMatch(/tilhører kontoen/);
    expect(insuranceSaveError({ message: 'private document contents' }, 'policy')).not.toContain('private document');
  });
  it('status følger startdato, karenstid og utløpsdato', () => {
    const p = { start_date: '2026-12-01', waiting_days: 20, end_date: '2027-11-30' };
    expect(policyState(p, '2026-11-30')).toBe('upcoming');
    expect(policyState(p, '2026-12-20')).toBe('waiting');
    expect(policyState(p, '2026-12-21')).toBe('active');
    expect(policyState(p, '2027-11-30')).toBe('active');
    expect(policyState(p, '2027-12-01')).toBe('ended');
  });

  it('kattungens egen forsikring går foran kullforsikringen, og utløpt forsikring teller ikke', () => {
    const litter = policy({ id: 'kull' });
    const own = policy({ id: 'egen', scope: 'kitten', kitten_id: 'k1' });
    expect(kittenInsuranceStatus('k1', [litter, own], '2026-12-22')).toMatchObject({ kind: 'own', policy: { id: 'egen' } });
    expect(kittenInsuranceStatus('k2', [litter, own], '2026-12-22')).toMatchObject({ kind: 'litter' });
    expect(kittenInsuranceStatus('k2', [policy({ end_date: '2026-12-01' }), own], '2026-12-22')).toEqual({ kind: 'none' });
  });

  it('fødselsnummer kan ikke lagres, og fjernes fra forslag fra dokumentet', () => {
    expect(insuranceFormError({ ...EMPTY_INSURANCE_FORM, company: 'Selskap', policyholder: 'Kari 010190 12345' })).toMatch(/fødselsnummer/);
    expect(insuranceFormError({ ...EMPTY_INSURANCE_FORM, company: 'Selskap', deductible: '1 500 kr + 20 %' })).toBeNull();
    const { form } = applySuggestions(EMPTY_INSURANCE_FORM, { company: 'Selskap', policyholder: 'Kari 01019012345' });
    expect(form.policyholder).toBe('Kari [fjernet]');
  });

  it('forslag fyller bare tomme felt og sier hvilke felt som må kontrolleres', () => {
    const { form, fields } = applySuggestions(
      { ...EMPTY_INSURANCE_FORM, company: 'Mitt selskap' },
      { company: 'Annet', deductible: '2 000 kr', premium: 3490.5, premiumPeriod: 'year', startDate: '2026-12-01', waitingDays: 20, endDate: 'ukjent' },
    );
    expect(form.company).toBe('Mitt selskap');
    expect(form).toMatchObject({ deductible: '2 000 kr', premium: '3490,5', startDate: '2026-12-01', waitingDays: '20', endDate: '' });
    expect(fields).toEqual(['deductible', 'premium', 'waitingDays', 'startDate']);
  });

  it('lagrer premie som tall og tomme felt som tomme', () => {
    expect(insurancePayload({ ...EMPTY_INSURANCE_FORM, company: ' Selskap ', premium: '3 490,50', waitingDays: '20', startDate: '2026-12-01' }))
      .toMatchObject({ company: 'Selskap', premium: 3490.5, waiting_days: 20, policyholder: null, end_date: null });
    expect(insuranceFormError({ ...EMPTY_INSURANCE_FORM, company: 'S', waitingDays: '20' })).toMatch(/startdato/);
  });

  it('summerer premier, veterinærutgifter og utbetalinger per forsikring', () => {
    const entries = [
      { insurance_policy_id: 'p', amount: 3000, direction: 'expense', category: 'forsikring' },
      { insurance_policy_id: 'p', amount: 1200, direction: 'expense', category: 'veterinær' },
      { insurance_policy_id: 'p', amount: 900, direction: 'income', category: 'inntekt' },
      { insurance_policy_id: 'x', amount: 5000, direction: 'expense', category: 'forsikring' },
    ];
    expect(insuranceTotals(entries, 'p')).toEqual({ premiums: 3000, vet: 1200, payouts: 900, other: 0 });
    const unpaid = { insurance_policy_id: 'p', amount: 500, direction: 'income', category: 'inntekt', is_unpaid: true };
    expect(insuranceTotals([...entries, unpaid], 'p').payouts).toBe(900);
  });

  it('oppgaven er ferdig først når alle levende kattunger er kvittert ut', () => {
    expect(checklistDone(['a'], ['a', 'b'])).toBe(false);
    expect(checklistDone(['a', 'b', 'gammel'], ['a', 'b'])).toBe(true);
    expect(checklistDone([], [])).toBe(false);
  });

  it('finner vilkårene som gjaldt på en tidligere dato', () => {
    const terms = [
      { id: '2025', valid_from: '2025-01-01', created_at: '2025-01-02' },
      { id: '2026', valid_from: '2026-01-01', created_at: '2026-01-02' },
    ];
    expect(termsInForce(terms, '2025-06-01')?.id).toBe('2025');
    expect(termsInForce(terms, '2026-12-22')?.id).toBe('2026');
    expect(termsInForce(terms, '2024-12-31')).toBeNull();
  });
});
