import { describe, expect, it } from 'vitest';
import { assignRowLitters } from './noteLitters';

describe('litter for each row of a read note', () => {
  it('puts everything on the opened litter when the note names no litter', () => {
    expect(assignRowLitters([null, null], 'here', ['here', 'other'])).toEqual(['here', 'here']);
  });

  it('spreads rows over the litters the note names', () => {
    expect(assignRowLitters(['a', 'b', 'a'], 'here', ['a', 'b'])).toEqual(['a', 'b', 'a']);
  });

  it('does not guess a litter for unmarked rows when other rows are marked', () => {
    expect(assignRowLitters(['a', null], 'here', ['a'])).toEqual(['a', null]);
  });

  it('leaves unmarked rows without a litter when the note was not opened from a litter', () => {
    expect(assignRowLitters([null, 'a'], null, ['a'])).toEqual([null, 'a']);
    expect(assignRowLitters([null], null, ['a'])).toEqual([null]);
  });

  it('ignores a litter the breeder does not have', () => {
    expect(assignRowLitters(['unknown', 'a'], 'here', ['a'])).toEqual([null, 'a']);
    expect(assignRowLitters(['unknown'], 'here', ['a'])).toEqual(['here']);
  });
});
