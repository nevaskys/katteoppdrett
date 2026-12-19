import { describe, expect, it } from 'vitest';
import { motherWeightDays } from './motherWeightDates';

describe('Dagtelling ved mors veiing', () => {
  it('teller dager etter første parring på veiedatoen', () => {
    expect(motherWeightDays('2026-12-19', '2026-10-16').afterMating).toBe(64);
  });
  it('teller kattungenes alder fra fødselsdatoen', () => {
    expect(motherWeightDays('2026-12-19', '2026-10-01', '2026-12-12').kittenAge).toBe(7);
  });
  it('bruker dag null på parrings- og fødselsdagen', () => {
    expect(motherWeightDays('2026-12-19', '2026-12-19', '2026-12-19')).toEqual({ afterMating: 0, kittenAge: 0 });
  });
  it('viser ikke alder før fødsel eller når dato mangler', () => {
    expect(motherWeightDays('2026-12-10', undefined, '2026-12-12')).toEqual({ afterMating: null, kittenAge: null });
  });
  it('teller kalenderdager over sommertid og årsskifte', () => {
    expect(motherWeightDays('2026-03-30', '2026-03-28').afterMating).toBe(2);
    expect(motherWeightDays('2027-01-02', undefined, '2026-12-31').kittenAge).toBe(2);
  });
});