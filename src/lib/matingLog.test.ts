import { describe, it, expect } from 'vitest';
import { mergeLitterMatings, matingEstimates, matingOutcomePatch, matingOutcomeValue, possibleLitterMatings, summarizeMatings, matingPartnerName, resolvePartnerCatId, type MatingRow } from './matingLog';
import { summarizeBornLitters } from './offspring';

const row = (over: Partial<MatingRow>): MatingRow => ({
  id: '1', cat_id: 'quincy', partner_cat_id: null, partner_name: '', mating_date: null, mating_date_to: null,
  result: 'pending', notes: null, ...over,
});

describe('mating log', () => {
  it('maps direct result choices to the same reproduction fields as the edit form', () => {
    expect(matingOutcomeValue('pregnant', { outcome: 'miscarriage_all' })).toBe('miscarriage_all');
    expect(matingOutcomeValue('pregnant', { partialMiscarriage: true, outcome: 'pending' })).toBe('miscarriage_partial');
    expect(matingOutcomePatch('miscarriage_all')).toMatchObject({ result: 'pregnant', reproduction: { confirmed: true, outcome: 'miscarriage_all', partialMiscarriage: false } });
    expect(matingOutcomePatch('miscarriage_partial')).toMatchObject({ result: 'pregnant', reproduction: { confirmed: true, outcome: 'pending', partialMiscarriage: true } });
  });

  it('preserves veterinary history when a result is changed directly', () => {
    const previous = { historical: false, confirmed: true, partialMiscarriage: true, outcome: 'pending' as const, deadFetuses: 1, cause: 'Test', veterinaryNotes: 'Behold dette notatet' };
    expect(matingOutcomePatch('not_pregnant', previous)).toEqual({ result: 'not_pregnant', reproduction: { ...previous, confirmed: false, outcome: 'not_pregnant', partialMiscarriage: false } });
  });

  it('keeps a whole miscarriage as pregnancy history without a possible upcoming or born litter', () => {
    const attempt = row({ cat_id: 'mother', result: 'pregnant', reproduction: { confirmed: true, outcome: 'miscarriage_all' } });
    expect(possibleLitterMatings([attempt], [{ id: 'mother', gender: 'female' }])).toEqual([]);
    expect(mergeLitterMatings([attempt], [], 'mother').summary).toEqual({ total: 1, successful: 1, notPregnant: 0, pending: 0 });
    expect(summarizeBornLitters([], [], [])).toEqual({ litters: 0, kittens: 0 });
  });
  it('keeps a partial miscarriage awaiting birth until its final outcome or historical flag closes follow-up', () => {
    const attempt = row({ cat_id: 'mother', result: 'pregnant', reproduction: { confirmed: true, partialMiscarriage: true, outcome: 'pending' } });
    const cats = [{ id: 'mother', gender: 'female' }];
    expect(possibleLitterMatings([attempt], cats)).toHaveLength(1);
    expect(possibleLitterMatings([{ ...attempt, reproduction: { partialMiscarriage: true, outcome: 'birth' } }], cats)).toEqual([]);
    expect(possibleLitterMatings([{ ...attempt, reproduction: { partialMiscarriage: true, outcome: 'pending', historical: true } }], cats)).toEqual([]);
  });
  it('shows possible litters once for owned females from either side, excluding unsuccessful attempts', () => {
    const cats = [{ id: 'una', gender: 'female' }, { id: 'quincy', gender: 'male' }];
    const attempts = [row({ id: '1', cat_id: 'una' }), row({ id: '2', partner_cat_id: 'una', result: 'pregnant' }), row({ id: '3', cat_id: 'una', result: 'not_pregnant' }), row({ id: '4' })];
    expect(possibleLitterMatings(attempts, cats).map(({ row, motherId }) => [row.id, motherId])).toEqual([['1', 'una'], ['2', 'una']]);
    expect(summarizeBornLitters([], [], [])).toEqual({ litters: 0, kittens: 0 });
  });
  it('shows an awaiting mating as pending without creating a litter, and removes it once linked', () => {
    const cats = [{ id: 'noelle', gender: 'female' }, { id: 'quincy', gender: 'male' }];
    const attempts = [row({ id: 'a', cat_id: 'noelle', partner_cat_id: 'quincy', mating_date: '2026-12-08' })];
    expect(possibleLitterMatings(attempts, cats, []).map((a) => a.row.id)).toEqual(['a']);
    expect(possibleLitterMatings(attempts, cats, [{ id: 'l', name: 'Kull', motherId: 'noelle', matingDate: '2026-12-08' }])).toEqual([]);
    expect(possibleLitterMatings(attempts, cats, [{ id: 'old', name: 'Forrige kull', motherId: 'noelle', birthDate: '2026-06-01' }])).toHaveLength(1);
  });
  it('hides a pregnant mating once its litter is born, even without a saved mating date', () => {
    const attempts = [row({ cat_id: 'julita', mating_date: '2026-09-22', result: 'pregnant' })];
    expect(possibleLitterMatings(attempts, [{ id: 'julita', gender: 'female' }],
      [{ id: 'l', name: 'Født kull', motherId: 'julita', birthDate: '2026-11-26' }])).toEqual([]);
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
  it('counts matings that gave a litter, without listing a logged mating twice', () => {
    const litter = (over: object) => ({ id: 'l', litterId: 'l', name: 'Kull', partnerCatId: 'una', partnerName: 'Una', dateFrom: null, dateTo: null, birthDate: null, ...over });
    const attempts = [
      row({ id: 'a', partner_cat_id: 'una', mating_date: '2026-03-01', result: 'pending' }),
      row({ id: 'b', partner_cat_id: 'una', mating_date: '2026-01-01', result: 'not_pregnant' }),
      row({ id: 'c', partner_name: 'Fremmed', mating_date: '2026-06-01', result: 'pregnant' }),
    ];
    const merged = mergeLitterMatings(attempts, [
      litter({ id: 'l1', name: '3A', dateFrom: '2026-03-02', birthDate: '2026-05-05' }),
      litter({ id: 'l2', name: '2A', birthDate: '2025-05-05' }),
      litter({ id: 'l3', name: 'Planlagt' }),
    ], 'quincy');
    expect(merged.linked.a.name).toBe('3A');
    expect(merged.extra.map((l) => l.name)).toEqual(['2A']);
    expect(merged.summary).toEqual({ total: 4, successful: 3, notPregnant: 1, pending: 0 });
    // Sett fra moren holder datoene, selv om farens navn er skrevet ulikt eller mangler på kullet.
    const mother = mergeLitterMatings([row({ id: 'm', cat_id: 'julita', partner_name: "Majmel's Liam", mating_date: '2026-09-22', result: 'pregnant' })],
      [litter({ id: 'l4', partnerCatId: null, partnerName: '', birthDate: '2026-11-26', asMother: true })], 'julita');
    expect(mother.summary).toEqual({ total: 1, successful: 1, notPregnant: 0, pending: 0 });
  });
});


it('links an unsuccessful logged mating to its historical outcome once, with no possible upcoming litter',()=>{
 const historical={id:'history',litterId:'history',name:'Historisk',partnerCatId:'quincy',partnerName:'Quincy',dateFrom:'2025-01-01',dateTo:null,birthDate:null,asMother:true,reproduction:{historical:true,confirmed:false,outcome:'not_pregnant'}};
 const attempt=row({id:'a',cat_id:'mother',partner_cat_id:'quincy',mating_date:'2025-01-01',result:'not_pregnant'});
 const result=mergeLitterMatings([attempt],[historical],'mother');
 expect(result.summary).toEqual({total:1,successful:0,notPregnant:1,pending:0});
 expect(result.linked.a.id).toBe('history');
 expect(possibleLitterMatings([attempt],[{id:'mother',gender:'female'}],[{id:'history',name:'Historisk',motherId:'mother',matingDateFrom:'2025-01-01',reproduction:historical.reproduction}])).toEqual([]);
});


it.each([false, true])('counts born litters with old pending pregnancy notes once (linked=%s)', linked => {
  const litter = { id: 'born', litterId: 'born', name: 'Born', partnerCatId: 'father', partnerName: '', dateFrom: '2026-10-24', dateTo: null, birthDate: '2026-12-28', asMother: true, reproduction: { outcome: 'pending', confirmed: false, veterinaryNotes: 'Test notes' } };
  const attempts = linked ? [row({ cat_id: 'mother', partner_cat_id: 'father', mating_date: '2026-10-24' })] : [];
  const merged = mergeLitterMatings(attempts, [litter], 'mother');
  expect(merged.summary).toEqual({ total: 1, successful: 1, notPregnant: 0, pending: 0 });
  const displayed = linked ? merged.linked['1'] : merged.extra[0];
  expect(displayed.reproduction).toMatchObject({ outcome: 'birth', veterinaryNotes: 'Test notes' });
  expect(litter.reproduction.outcome).toBe('pending');
});
