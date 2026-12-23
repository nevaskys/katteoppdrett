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
  });
  it('never selects a different cat from a partial name', () => {
    expect(matchCatName([venus], 'Venus')).toBeUndefined();
    expect(matchCatName([venus], "NO*NevaSky's Venus Junior")).toBeUndefined();
    expect(matchCatName([venus], '  ')).toBeUndefined();
  });
  it('requires a manual selection when several cats match', () => {
    expect(() => matchCatName([venus, { name: "NO*NevaSky's Venus" }], "NO*NevaSky's Venus")).toThrow('Velg riktig katt');
  });
  it('prefers an exact match over one with different titles', () => {
    expect(matchCatName([venus, { name: 'IC NO*NevaSky’s Venus' }], "NO*NevaSky's Venus")).toBe(venus);
  });
});