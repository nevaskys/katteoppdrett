import { describe, expect, it } from 'vitest';
import { catOrderLabels, catSearchPattern, catSortColumn, catSortOf } from './catBrowsing';
describe('Mine katter browsing', () => {
  it('sorts on the registered birth date, name or sex', () => {
    expect(catSortColumn('birth')).toBe('date_of_birth');
    expect(catSortColumn('name')).toBe('name');
    expect(catSortColumn('gender')).toBe('gender');
  });
  it('offers both chronological directions and both name/sex directions', () => {
    expect(catOrderLabels('birth')).toEqual(['Eldste først','Yngste først']);
    expect(catOrderLabels('name')).toEqual(['A–Å','Å–A']);
    expect(catOrderLabels('gender')).toEqual(['Hunnkatter først','Hannkatter først']);
  });
  it('defaults to the existing sex grouping when no valid sort is chosen', () => {
    expect(catSortOf(null)).toBe('gender');
    expect(catSortOf('unknown')).toBe('gender');
    expect(catSortOf('birth')).toBe('birth');
  });
  it('searches literal names without treating typed wildcards as all cats', () => {
    expect(catSearchPattern(' Venus ')).toBe('%Venus%');
    expect(catSearchPattern('A_10%')).toBe('%A\\_10\\%%');
  });
});
