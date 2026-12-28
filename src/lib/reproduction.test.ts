import { describe, expect, it } from 'vitest';
import { countsAsBorn, emptyReproduction, followsPregnancy, reproductionLabel, reproductionForBirth, canAdvanceReproduction } from './reproduction';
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

describe('birth resolves awaiting outcomes without erasing history', () => {
  it('changes pending to birth and keeps all pregnancy notes and partial miscarriage', () => {
    const pending = { ...emptyReproduction, confirmed: true, partialMiscarriage: true, deadFetuses: 1, cause: 'Test cause', veterinaryNotes: 'Test notes' };
    expect(reproductionForBirth(pending, '2026-12-28')).toEqual({ ...pending, outcome: 'birth' });
    expect(pending.outcome).toBe('pending');
    expect(reproductionLabel(pending, '2026-12-28')).toContain('Spontanabort – deler av kullet · Fødsel');
    expect(reproductionLabel(pending, '2026-12-28', 'Kull født')).not.toContain('Avventer utfall');
  });
  it('does not create birth information for unborn litters or change explicit outcomes', () => {
    expect(reproductionForBirth(emptyReproduction, null)).toEqual(emptyReproduction);
    expect(reproductionForBirth(null, '2026-12-28')).toBeNull();
    for (const outcome of ['not_pregnant', 'miscarriage_all', 'unknown'] as const) {
      expect(reproductionForBirth({ ...emptyReproduction, outcome }, '2026-12-28')?.outcome).toBe(outcome);
    }
  });
  it('allows an active birth including partial miscarriage to be completed', () => {
    expect(canAdvanceReproduction({ ...emptyReproduction, outcome: 'birth', partialMiscarriage: true }, '2026-12-28')).toBe(true);
    expect(canAdvanceReproduction(emptyReproduction, '2026-12-28')).toBe(true);
    expect(canAdvanceReproduction(null)).toBe(true);
  });
  it('does not reopen historical or closed pregnancy outcomes', () => {
    expect(canAdvanceReproduction({ ...emptyReproduction, historical: true, outcome: 'birth' }, '2026-12-28')).toBe(false);
    for (const outcome of ['not_pregnant', 'miscarriage_all', 'unknown'] as const) {
      expect(canAdvanceReproduction({ ...emptyReproduction, outcome })).toBe(false);
    }
    expect(followsPregnancy({ ...emptyReproduction, outcome: 'birth' })).toBe(false);
  });
});
