import { describe, expect, it } from 'vitest';
import { litterWeightComparison } from './litterWeightComparison';

describe('litterWeightComparison', () => {
  it('sammenligner kullgjennomsnitt etter alder, ikke kalenderdato', () => {
    const rows = litterWeightComparison([
      {
        id: 'current', name: 'Nåværende', birthDate: '2026-12-20',
        kittens: [{ id: 'a', birth_weight: null, weight_log: [{ date: '2026-12-20', weight: 200 }, { date: '2026-12-21', weight: 220 }] }],
      },
      {
        id: 'previous', name: 'Tidligere', birthDate: '2026-12-10',
        kittens: [{ id: 'b', birth_weight: null, weight_log: [{ date: '2026-12-10', weight: 100 }, { date: '2026-12-11', weight: 110 }] }],
      },
    ]);
    expect(rows).toEqual([
      { age: 0, current: 200, previous: 100 },
      { age: 1, current: 220, previous: 110 },
    ]);
  });

  it('hopper over kull uten fødselsdato og dager uten gjennomsnitt', () => {
    expect(litterWeightComparison([
      { id: 'missing', name: 'Uten dato', birthDate: null, kittens: [{ id: 'a', birth_weight: null, weight_log: [{ date: '2026-12-20', weight: 100 }] }] },
    ])).toEqual([]);
  });
});
