import { describe, expect, it } from 'vitest';
import { behaviourFormError, behaviourPayload, daysSincePreviousHeat, heatDays, BehaviourForm } from './catBehaviour';

const form: BehaviourForm = { kind: 'heat', start: '2026-12-10', end: '2026-12-15', time: '', signs: ['Markering'], notes: ' ' };
const entry = (id: string, kind: string, start: string) => ({ id, kind, start_date: start, end_date: null, observed_time: null, signs: [], notes: null });

describe('Løpetid og adferd', () => {
  it('regner dager siden forrige løpetid, uten å telle adferdsnotater', () => {
    const rows = [entry('c', 'heat', '2026-12-10'), entry('x', 'behaviour', '2026-12-01'), entry('b', 'heat', '2026-11-19'), entry('a', 'heat', '2026-10-01')];
    expect(daysSincePreviousHeat(rows)).toEqual({ b: 49, c: 21 });
  });

  it('teller første og siste dag i løpetidens lengde', () => {
    expect(heatDays({ start_date: '2026-12-10', end_date: '2026-12-15' })).toBe(6);
    expect(heatDays({ start_date: '2026-12-10', end_date: null })).toBeNull();
  });

  it('avviser til-dato før fra-dato og tom adferdsregistrering', () => {
    expect(behaviourFormError({ ...form, end: '2026-12-09' })).toBe('Til-dato kan ikke være før fra-dato.');
    expect(behaviourFormError({ ...form, kind: 'behaviour', signs: [], notes: '' })).toBe('Velg minst én observasjon eller skriv et notat.');
    expect(behaviourFormError(form)).toBeNull();
  });

  it('hannkatt lagres alltid som adferd uten til-dato', () => {
    expect(behaviourPayload(form, true)).toEqual({ kind: 'behaviour', start_date: '2026-12-10', end_date: null, observed_time: null, signs: ['Markering'], notes: null });
    expect(behaviourPayload({ ...form, time: '21:30' }, false)).toMatchObject({ kind: 'heat', end_date: '2026-12-15', observed_time: '21:30' });
  });
});
