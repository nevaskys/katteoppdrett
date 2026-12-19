import { describe, it, expect } from 'vitest';
import { summarizeBornLitters, summarizeOffspring, type StudOffspring } from './offspring';

const o = (inBreeding: boolean): StudOffspring => ({ id: Math.random().toString(), name: 'x', inBreeding });

describe('summarizeOffspring', () => {
  it('counts offspring from other catteries and own litters, and those in breeding', () => {
    const s = summarizeOffspring(
      [{ kitten_count: 6, offspring: [o(true), o(false), o(false), o(false), o(false), o(false)] }, { kitten_count: 1, offspring: [o(true)] }],
      [{ in_breeding: true }, { in_breeding: false }],
    );
    expect(s).toEqual({ total: 9, inBreeding: 3 });
  });

  it('uses the kitten count when not every offspring is listed', () => {
    expect(summarizeOffspring([{ kitten_count: 4, offspring: [o(false)] }], []).total).toBe(4);
  });
});

describe('summarizeBornLitters', () => {
  it('counts all born own and external litters and their kittens', () => {
    const ownLitters = [
      { id: '2N', birth_date: '2024-06-06', kitten_count: 4 },
      { id: '2O', birth_date: '2024-11-10', kitten_count: 4 },
      { id: '2S', birth_date: '2025-02-08', kitten_count: 3 },
    ];
    const ownKittens = ownLitters.flatMap((litter) =>
      Array.from({ length: litter.kitten_count }, () => ({ litter_id: litter.id })),
    );
    const studCounts = [6, 4, 4, 3, 1, 5, 4];
    const studLitters = studCounts.map((kitten_count) => ({
      birth_date: '2025-01-01',
      kitten_count,
      offspring: Array.from({ length: kitten_count }, () => ({})),
    }));

    expect(summarizeBornLitters(ownLitters, ownKittens, studLitters)).toEqual({ litters: 10, kittens: 38 });
  });

  it('does not count litters without a birth date', () => {
    expect(summarizeBornLitters(
      [{ id: 'planned', birth_date: null, kitten_count: 5 }],
      [],
      [{ birth_date: null, kitten_count: 4, offspring: [{}, {}, {}, {}] }],
    )).toEqual({ litters: 0, kittens: 0 });
  });
});

it('holder døde og dødfødte egne kattunger utenfor kattens antall, men beholder kullet', () => {
  expect(summarizeBornLitters(
    [{ id: 'l1', birth_date: '2026-12-01', kitten_count: 3 }],
    [
      { litter_id: 'l1', complication_type: 'deceased' },
      { litter_id: 'l1', complication_type: 'stillborn' },
      { litter_id: 'l1', complication_type: 'complications' },
    ], [],
  )).toEqual({ litters: 1, kittens: 1 });
});
