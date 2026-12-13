import { describe, it, expect } from 'vitest';
import { matingEstimates, possibleLitterMatings, summarizeMatings, matingPartnerName, resolvePartnerCatId, type MatingRow } from './matingLog';
import { summarizeBornLitters } from './offspring';

const row = (over: Partial<MatingRow>): MatingRow => ({
  id: '1', cat_id: 'quincy', partner_cat_id: null, partner_name: '', mating_date: null, mating_date_to: null,
  result: 'pending', notes: null, ...over,
});

describe('mating log', () => {
  it('shows possible litters once for owned females from either side, excluding unsuccessful attempts', () => {
    const cats = [{ id: 'una', gender: 'female' }, { id: 'quincy', gender: 'male' }];
    const attempts = [row({ id: '1', cat_id: 'una' }), row({ id: '2', partner_cat_id: 'una', result: 'pregnant' }), row({ id: '3', cat_id: 'una', result: 'not_pregnant' }), row({ id: '4' })];
    expect(possibleLitterMatings(attempts, cats).map(({ row, motherId }) => [row.id, motherId])).toEqual([['1', 'una'], ['2', 'una']]);
    expect(summarizeBornLitters([], [], [])).toEqual({ litters: 0, kittens: 0 });
  });
  it('estimates the earliest pink nipples 20 days after the first mating', () => {
    expect(matingEstimates('2026-12-13', 'pending')?.pinkFrom).toBe('2027-01-02');
    expect(matingEstimates('2026-12-08', 'pregnant')?.pinkFrom).toBe('2026-12-28');
  });

  it('estimates birth 65 days after the first mating across a year boundary', () => {
    expect(matingEstimates('2026-12-13', 'pregnant')?.birth).toBe('2027-02-16');
  });

  it('estimates 12 weeks as 84 days after estimated birth', () => {
    expect(matingEstimates('2026-12-13', 'pending')?.twelveWeeks).toBe('2027-05-11');
  });

  it('estimates 14 weeks as 98 days after estimated birth', () => {
    expect(matingEstimates('2026-12-13', 'pregnant')?.fourteenWeeks).toBe('2027-05-25');
  });

  it('recalculates when the mating date changes, including leap day', () => {
    expect(matingEstimates('2028-02-29', 'pending')?.birth).toBe('2028-05-04');
    expect(matingEstimates('2026-12-14', 'pending')?.birth).toBe('2027-02-17');
  });

  it('shows no estimates without a valid date or when the cat is not pregnant', () => {
    expect(matingEstimates(null, 'pending')).toBeNull();
    expect(matingEstimates('invalid', 'pending')).toBeNull();
    expect(matingEstimates('2026-02-30', 'pending')).toBeNull();
    expect(matingEstimates('2026-12-13', 'not_pregnant')).toBeNull();
  });

  it('counts attempts by result', () => {
    expect(summarizeMatings([{ result: 'not_pregnant' }, { result: 'not_pregnant' }, { result: 'pregnant' }, { result: 'pending' }]))
      .toEqual({ attempts: 4, pregnant: 1, notPregnant: 2, pending: 1 });
  });

  it('does not count mating attempts as born litters', () => {
    const attempts = [{ result: 'not_pregnant' as const }, { result: 'pregnant' as const }];
    expect(summarizeMatings(attempts).attempts).toBe(2);
    expect(summarizeBornLitters([], [], [])).toEqual({ litters: 0, kittens: 0 });
  });

  it('shows the other cat as partner from both cats pages', () => {
    const r = row({ partner_cat_id: 'una', partner_name: 'Una', cat: { name: 'Quincy' }, partner: { name: 'GIC Una' } });
    expect(matingPartnerName(r, 'quincy')).toBe('GIC Una');
    expect(matingPartnerName(r, 'una')).toBe('Quincy');
    expect(matingPartnerName(row({ partner_name: 'Fremmed hunn' }), 'quincy')).toBe('Fremmed hunn');
  });

  it('links a typed partner to an own cat only on an exact name, never to the cat itself', () => {
    const cats = [{ id: 'quincy', name: 'Quincy' }, { id: 'una', name: 'NO*NevaSky\'s Una' }];
    expect(resolvePartnerCatId("  no*nevasky's  una ", cats, 'quincy')).toBe('una');
    expect(resolvePartnerCatId('Una', cats, 'quincy')).toBeNull();
    expect(resolvePartnerCatId('Quincy', cats, 'quincy')).toBeNull();
  });
});
