import { describe, it, expect } from 'vitest';
import { calculateColors, defaultParent, possible, impossible, ParentColor } from './coatColor';

const cat = (o: Partial<ParentColor>): ParentColor => ({ ...defaultParent(), ...o });
const keys = (l: { key: string }[]) => l.map((o) => o.key).sort();
const trait = (r: ReturnType<typeof calculateColors>, label: string) => r.traits.find((t) => t.label === label)!;

describe('fargekalkulator', () => {
  it('to klassisk tabby gir bare klassisk mønster blant agouti-kattungene', () => {
    const p = cat({ tabby: true, tabbyPattern: 'classic', carriesSolid: 'no' });
    const r = calculateColors(p, p);
    expect(possible(trait(r, 'Tabbymønster').options).map(o => o.key)).toEqual(['classic']);
    expect(trait(r, 'Tabbymønster').options[0].probability).toBe(1);
  });
  it('to makrellbærere gir 25 prosent klassisk og 75 prosent makrell', () => {
    const p = cat({ tabby: true, tabbyPattern: 'mackerel', carriesClassic: 'yes', carriesSolid: 'no' });
    const r = trait(calculateColors(p, p), 'Tabbymønster').options;
    expect(r[0].probability).toBe(0.25);
    expect(r[1].probability).toBe(0.75);
    expect(r[2].probability).toBe(0);
  });
  it('makrell uten klassisk anlegg utelukker klassisk, også med klassisk partner', () => {
    const r = calculateColors(cat({ tabby: true, tabbyPattern: 'mackerel', carriesClassic: 'no', carriesSolid: 'no' }), cat({ tabby: true, tabbyPattern: 'classic' }));
    expect(impossible(trait(r, 'Tabbymønster').options).map(o => o.key)).toContain('classic');
  });
  it('ticket homozygot forelder gir bare ticket blant agouti-kattungene', () => {
    const r = calculateColors(cat({ tabby: true, tabbyPattern: 'ticked', carriesNonTicked: 'no', carriesSolid: 'no' }), cat({ tabby: true, tabbyPattern: 'classic' }));
    expect(possible(trait(r, 'Tabbymønster').options).map(o => o.key)).toEqual(['ticked']);
  });
  it('spottet og ukjent mønster gir ikke falsk utelukkelse av klassisk eller ticket', () => {
    const r = calculateColors(cat({ tabby: true, tabbyPattern: 'spotted' }), cat({ tabby: true, tabbyPattern: 'unknown' }));
    expect(possible(trait(r, 'Tabbymønster').options).map(o => o.key)).toEqual(['classic', 'mackerel', 'ticked']);
    expect(r.estimated).toBe(true);
  });
  it('to sorte som begge bærer sjokolade gir 25 % sjokolade og ingen cinnamon', () => {
    const p = cat({ carriesChocolate: 'yes', carriesDilute: 'no' });
    const r = calculateColors(p, p);
    expect(r.males.find((o) => o.key === 'chocolate')!.probability).toBeCloseTo(0.25);
    expect(r.males.find((o) => o.key === 'black')!.probability).toBeCloseTo(0.75);
    expect(keys(impossible(r.males))).toEqual(expect.arrayContaining(['cinnamon', 'fawn', 'lilac']));
  });
  it('uten sjokolade- og cinnamonanlegg er sjokolade, lilla, cinnamon og fawn umulig', () => {
    const r = calculateColors(cat({ base: 'blue' }), cat({ base: 'black' }));
    expect(keys(impossible(r.males))).toEqual(expect.arrayContaining(['chocolate', 'lilac', 'cinnamon', 'fawn']));
    expect(keys(impossible(r.females))).toEqual(expect.arrayContaining(['choctortie', 'lilactortie', 'cinntortie', 'fawntortie']));
  });
  it('sjokolade dominerer over cinnamon, og fortynning gir lilla og fawn', () => {
    const r = calculateColors(cat({ base: 'chocolate', carriesCinnamon: 'no', carriesDilute: 'no' }), cat({ base: 'cinnamon', carriesDilute: 'no' }));
    expect(keys(possible(r.males))).toEqual(['chocolate']);
    const d = calculateColors(cat({ base: 'lilac', carriesCinnamon: 'yes' }), cat({ base: 'fawn' }));
    expect(keys(possible(d.males))).toEqual(['fawn', 'lilac']);
    expect(d.males.find((o) => o.key === 'fawn')!.probability).toBeCloseTo(0.5);
  });
  it('sjokolade mor og rød far gir sjokoladeskilpadde hunner når far bærer sjokolade', () => {
    const r = calculateColors(cat({ base: 'chocolate', carriesCinnamon: 'no', carriesDilute: 'no' }), cat({ base: 'red', carriesChocolate: 'yes', carriesDilute: 'no' }));
    expect(keys(possible(r.females))).toEqual(['choctortie', 'tortie']);
    expect(keys(possible(r.males))).toEqual(['chocolate', 'black'].sort());
  });
  it('to langhår gir bare langhår, to korthårsbærere gir 25 % langhår', () => {
    expect(keys(possible(trait(calculateColors(cat({}), cat({})), 'Hårlengde').options))).toEqual(['yes']);
    const s = cat({ hair: 'short', carriesLonghair: 'yes' });
    expect(trait(calculateColors(s, s), 'Hårlengde').options[0].probability).toBeCloseTo(0.25);
    const n = calculateColors(cat({ hair: 'short', carriesLonghair: 'no' }), cat({}));
    expect(keys(possible(trait(n, 'Hårlengde').options))).toEqual(['no']);
  });
  it('dominant hvit krever en hvit forelder, og én kopi gir 50 % helhvite', () => {
    expect(keys(possible(trait(calculateColors(cat({}), cat({})), 'Dominant hvit').options))).toEqual(['no']);
    const r = calculateColors(cat({ dominantWhite: true, carriesNonDominantWhite: 'yes' }), cat({}));
    expect(trait(r, 'Dominant hvit').options[0].probability).toBeCloseTo(0.5);
    expect(r.whiteParent).toBe(true);
    expect(r.bothWhite).toBe(false);
    const hom = calculateColors(cat({ dominantWhite: true, carriesNonDominantWhite: 'no' }), cat({}));
    expect(keys(possible(trait(hom, 'Dominant hvit').options))).toEqual(['yes']);
  });
  it('sort mor og rød far gir sorte hanner og skilpaddefargede hunner', () => {
    const r = calculateColors(cat({ base: 'black', carriesDilute: 'no' }), cat({ base: 'red', carriesDilute: 'no' }));
    expect(keys(possible(r.males))).toEqual(['black']);
    expect(keys(possible(r.females))).toEqual(['tortie']);
    expect(keys(impossible(r.females))).toContain('red');
  });

  it('rød mor og sort far gir røde hanner og skilpaddefargede hunner', () => {
    const r = calculateColors(cat({ base: 'red', carriesDilute: 'no' }), cat({ base: 'black', carriesDilute: 'no' }));
    expect(keys(possible(r.males))).toEqual(['red']);
    expect(keys(possible(r.females))).toEqual(['tortie']);
  });

  it('skilpadde mor og sort far kan ikke gi røde hunner', () => {
    const r = calculateColors(cat({ base: 'tortie', carriesDilute: 'no' }), cat({ base: 'black', carriesDilute: 'no' }));
    expect(keys(possible(r.males))).toEqual(['black', 'red']);
    expect(keys(possible(r.females))).toEqual(['black', 'tortie']);
  });

  it('to fortynnede foreldre gir bare fortynnede kattunger', () => {
    const r = calculateColors(cat({ base: 'blue', carriesPoint: 'no' }), cat({ base: 'cream', carriesPoint: 'no' }));
    expect(keys(possible(r.males))).toEqual(['blue']);
    expect(keys(possible(r.females))).toEqual(['bluetortie']);
    expect(r.estimated).toBe(false);
  });

  it('to bærere av fortynning gir 25 % fortynnet', () => {
    const r = calculateColors(cat({ carriesDilute: 'yes' }), cat({ carriesDilute: 'yes' }));
    expect(r.males.find((o) => o.key === 'blue')!.probability).toBeCloseTo(0.25);
    expect(r.males.find((o) => o.key === 'black')!.probability).toBeCloseTo(0.75);
  });

  it('fortynning er umulig når én forelder ikke bærer den', () => {
    const r = calculateColors(cat({ base: 'blue' }), cat({ carriesDilute: 'no' }));
    expect(keys(possible(r.males))).toEqual(['black']);
  });

  it('to ensfargede kan ikke få tabby, to med maske får bare maske', () => {
    const r = calculateColors(cat({ point: true }), cat({ point: true }));
    expect(keys(possible(trait(r, 'Mønster').options))).toEqual(['yes']);
    expect(keys(possible(trait(r, 'Maske (colourpoint)').options))).toEqual(['yes']);
  });

  it('sølv og hvitt krever at minst én forelder viser det', () => {
    const none = calculateColors(cat({}), cat({}));
    expect(keys(possible(trait(none, 'Sølv / smoke').options))).toEqual(['no']);
    expect(keys(possible(trait(none, 'Hvitt').options))).toEqual(['no']);
    const one = calculateColors(cat({ white: true, carriesNonWhite: 'yes' }), cat({}));
    expect(trait(one, 'Hvitt').options[0].probability).toBeCloseTo(0.5);
  });

  it('maske fra to bærere uten maske er 25 %, og «vet ikke» merkes som anslag', () => {
    const r = calculateColors(cat({ carriesPoint: 'yes' }), cat({ carriesPoint: 'yes' }));
    expect(trait(r, 'Maske (colourpoint)').options[0].probability).toBeCloseTo(0.25);
    expect(calculateColors(cat({}), cat({})).estimated).toBe(true);
    const known = { carriesDilute: 'no', carriesPoint: 'no' } as const;
    expect(calculateColors(cat(known), cat(known)).estimated).toBe(false);
  });
});
