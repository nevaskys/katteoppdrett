import { describe, it, expect } from 'vitest';
import { summarizeOffspring, type StudOffspring } from './offspring';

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
