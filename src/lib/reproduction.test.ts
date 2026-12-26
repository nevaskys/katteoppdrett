import { describe, expect, it } from 'vitest';
import { countsAsBorn, emptyReproduction, followsPregnancy, reproductionLabel } from './reproduction';
describe('historical reproductive outcomes', () => {
  it('keeps partial miscarriage and birth on the same litter', () => {
    const r = { ...emptyReproduction, confirmed: true, partialMiscarriage: true, outcome: 'birth', deadFetuses: 2 };
    expect(reproductionLabel(r)).toContain('Spontanabort – deler av kullet · Fødsel');
    expect(countsAsBorn(r, '2026-10-01', 3)).toBe(true);
  });
  it.each(['not_pregnant', 'miscarriage_all', 'unknown', 'pending'])('does not count %s without born kittens', outcome => {
    expect(countsAsBorn({ ...emptyReproduction, outcome }, null, null)).toBe(false);
    expect(countsAsBorn({ ...emptyReproduction, outcome }, '2026-10-01', 0)).toBe(false);
  });
  it('historical confirmed pregnancy never gets active pregnancy follow-up', () => {
    expect(followsPregnancy({ ...emptyReproduction, historical: true, confirmed: true })).toBe(false);
    expect(followsPregnancy({ ...emptyReproduction, confirmed: true })).toBe(true);
  });
  it('preserves existing caller scopes for old records', () => {
    expect(countsAsBorn(null, null, 3, 0, true)).toBe(true);
    expect(countsAsBorn(null, null, 3)).toBe(false);
    expect(countsAsBorn(null, '2026-10-01', null)).toBe(true);
  });
});