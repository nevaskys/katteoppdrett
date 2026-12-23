import { describe, expect, it } from 'vitest';
import { matchCatName } from './catNameMatch';

describe('diploma cat matching', () => {
  const venus = { id: 'original', name: 'NO*NevaSky’s Venus' };
  it('reuses Venus despite apostrophe, case and whitespace differences', () => {
    expect(matchCatName([venus], "  no*nevasky's   VENUS ")).toBe(venus);
    expect(matchCatName([venus], 'NO*NevaSkyʼs Venus')).toBe(venus);
  });
  it('recognizes titles without changing the saved name', () => {
    expect(matchCatName([venus], "IC NO*NevaSky's Venus JW DVM")).toBe(venus);
    expect(matchCatName([venus], "KCH NO*NevaSky's Venus")).toBe(venus);
    expect(matchCatName([venus], "JCH KCH NO*NevaSky's Venus DSW NW")).toBe(venus);
  });
  it('ignores every title before the cattery prefix, even an unknown title', () => {
    expect(matchCatName([venus], "HELTNYTITTEL NO*NevaSky's Venus")).toBe(venus);
    expect(matchCatName([venus], "NO*NevaSky's Venus HELTNYTITTEL")).toBe(venus);
    expect(matchCatName([venus], "WCH KCH NO*NevaSky's Venus")).toBe(venus);
    expect(matchCatName([{ name: 'SC (N) Endless James Joyce DVM' }], 'WCH (N) Endless James Joyce')).toEqual({ name: 'SC (N) Endless James Joyce DVM' });
  });
  it('handles titles with multiword names and a cattery suffix', () => {
    const fillipha = { name: 'IC NO*ANJAS BELOVED FILLIPHA JW DVM' };
    expect(matchCatName([fillipha], 'JCH KCH NO*Anjas Beloved Fillipha DSW')).toBe(fillipha);
    const cristal = { name: 'SC Cristal Gracia Felina*KZ' };
    expect(matchCatName([cristal], 'WCH Cristal Gracia Felina*KZ')).toBe(cristal);
  });
  it('never selects a different cat from a partial name', () => {
    expect(matchCatName([venus], 'Venus')).toBeUndefined();
    expect(matchCatName([venus], "NO*NevaSky's Venus Junior")).toBeUndefined();
    expect(matchCatName([venus], "NO*NevaSky's VENUS JUNIOR")).toBeUndefined();
    expect(matchCatName([venus], '  ')).toBeUndefined();
  });
  it('requires a manual selection when several cats match', () => {
    expect(() => matchCatName([venus, { name: "NO*NevaSky's Venus" }], "NO*NevaSky's Venus")).toThrow('Velg riktig katt');
  });
  it('prefers an exact match over one with different titles', () => {
    expect(matchCatName([venus, { name: 'IC NO*NevaSky’s Venus' }], "NO*NevaSky's Venus")).toBe(venus);
  });
});