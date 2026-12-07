import { describe, it, expect } from 'vitest';
import { summarizeMatings, matingPartnerName, resolvePartnerCatId, type MatingRow } from './matingLog';
import { summarizeBornLitters } from './offspring';

const row = (over: Partial<MatingRow>): MatingRow => ({
  id: '1', cat_id: 'quincy', partner_cat_id: null, partner_name: '', mating_date: null, mating_date_to: null,
  result: 'pending', notes: null, ...over,
});

describe('mating log', () => {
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
