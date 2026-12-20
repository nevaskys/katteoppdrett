import { describe, expect, it } from 'vitest';
import { buildOwnerSummary, DEFAULT_SUMMARY_OPTIONS, generalNoteId, selectableNotes, SummaryInput } from './ownerSummary';

const kitten = (id: string, extra = {}) => ({
  id, name: id.toUpperCase(), gender: 'female', color: 'n 09', ems_code: 'NEM n 09', notes: null as string | null,
  birth_weight: 98, weight_log: [{ date: '2026-12-15', weight: 320 }], complication_type: null as string | null,
  reserved_by: 'Mia Vårli', status: 'reserved', complication_notes: 'intern', ...extra,
});
const input: SummaryInput = {
  litter: { name: '3A', birthDate: '2026-11-25' },
  kittens: [kitten('rød', { notes: 'Rolig og kosete' }), kitten('grønn'), kitten('blå', { complication_type: 'deceased' })],
  mother: { id: 'm', name: 'Mor', breed: 'Neva Masquerade' },
  externalFatherName: 'Lånt hann',
  health: [{ cat_id: 'm', kind: 'hd', record_date: '2026-01-02', title: 'HD', result: null, hd_left: 'normal', hd_right: 'normal' }],
  notes: [
    { id: 'n1', kitten_id: 'rød', note_date: '2026-12-10', note: 'Kjøper var på besøk', category: 'note' },
    { id: 'c1', kitten_id: 'rød', note_date: '2026-12-12', note: 'Ormkur', category: 'deworming' },
    { id: 'c2', kitten_id: 'rød', note_date: '2026-12-01', note: 'Nobivac', category: 'vaccination' },
  ],
  breeder: { cattery_name: "NevaSky's", contact_email: 'a@b.no' },
  today: '2026-12-20',
};

describe('Sammendrag til ny eier', () => {
  it('tar ikke med notater før de er valgt, og aldri kjøper, status eller komplikasjonsnotat', () => {
    const doc = buildOwnerSummary({ ...input, kittenId: 'rød' }, DEFAULT_SUMMARY_OPTIONS);
    expect(doc.kittens).toHaveLength(1);
    expect(doc.kittens[0].notes).toEqual([]);
    const text = JSON.stringify(doc);
    expect(text).not.toContain('Kjøper var på besøk');
    expect(text).not.toContain('Rolig og kosete');
    expect(text).not.toContain('Mia Vårli');
    expect(text).not.toContain('intern');
    expect(text).not.toContain('reserved');
  });

  it('tar bare med de notatene som er krysset av', () => {
    const one = { ...input, kittenId: 'rød' };
    expect(selectableNotes(one).map((n) => n.id)).toEqual([generalNoteId('rød'), 'n1']);
    const doc = buildOwnerSummary(one, { ...DEFAULT_SUMMARY_OPTIONS, noteIds: ['n1'] });
    expect(doc.kittens[0].notes).toEqual([{ date: '10.12.2026', text: 'Kjøper var på besøk' }]);
  });

  it('viser ormkur og vaksine i datorekkefølge, fødselsvekt og siste vekt', () => {
    const k = buildOwnerSummary({ ...input, kittenId: 'rød' }, DEFAULT_SUMMARY_OPTIONS).kittens[0];
    expect(k.care).toEqual([
      { date: '01.12.2026', type: 'Vaksine', text: 'Nobivac' },
      { date: '12.12.2026', type: 'Ormkur', text: '' },
    ]);
    expect(k.facts).toContainEqual(['Fødselsvekt', '98 g']);
    expect(k.facts).toContainEqual(['Siste vekt', '320 g (15.12.2026)']);
    expect(k.weights).toEqual([{ date: '2026-11-25', weight: 98 }, { date: '2026-12-15', weight: 320 }]);
  });

  it('utelater det som er valgt bort, og helserapporter for foreldrene til de er valgt', () => {
    const base = buildOwnerSummary(input, DEFAULT_SUMMARY_OPTIONS);
    expect(base.parents.map((p) => [p.role, p.name])).toEqual([['Mor', 'Mor'], ['Far', 'Lånt hann']]);
    expect(base.parents[0].health).toEqual([]);
    expect(buildOwnerSummary(input, { ...DEFAULT_SUMMARY_OPTIONS, parentHealth: true }).parents[0].health[0]).toContain('HD-røntgen');
    const bare = buildOwnerSummary(input, { ...DEFAULT_SUMMARY_OPTIONS, parents: false, weights: false, care: false, contact: false });
    expect(bare.parents).toEqual([]);
    expect(bare.breeder).toEqual([]);
    expect(bare.kittens[0].weights).toBeNull();
    expect(bare.kittens[0].care).toBeNull();
  });

  it('kullsammendraget tar bare med levende kattunger', () => {
    const doc = buildOwnerSummary(input, DEFAULT_SUMMARY_OPTIONS);
    expect(doc.kittens.map((k) => k.name)).toEqual(['RØD', 'GRØNN']);
    expect(doc.facts).toContainEqual(['Antall kattunger', '2']);
  });
});
