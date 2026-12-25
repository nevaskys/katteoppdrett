import { describe, expect, it } from 'vitest';
import { catOrderLabels, catSearchPattern, catSortColumn, catSortOf, sortCatSection } from './catBrowsing';
describe('Mine katter browsing', () => {
  const cats=[{id:'a',name:'Alfa',birthDate:'2026-02-01',gender:'female'},{id:'b',name:'Beta',birthDate:'2026-01-01',gender:'male'},{id:'c',name:'Charlie',birthDate:'',gender:'female'}];
  it('sorts a section independently without modifying any original list',()=>{
    const borrowed=[...cats];
    const retired=[...cats];
    expect(sortCatSection(cats,'name',true).map(c=>c.id)).toEqual(['c','b','a']);
    expect(cats.map(c=>c.id)).toEqual(['a','b','c']);
    expect(borrowed.map(c=>c.id)).toEqual(['a','b','c']);
    expect(retired.map(c=>c.id)).toEqual(['a','b','c']);
  });
  it('sorts birth dates in either direction with missing dates last',()=>{
    expect(sortCatSection(cats,'birth',false).map(c=>c.id)).toEqual(['b','a','c']);
    expect(sortCatSection(cats,'birth',true).map(c=>c.id)).toEqual(['a','b','c']);
  });
  it('sorts sex within a section without dropping cats',()=>{
    expect(sortCatSection(cats,'gender',false).map(c=>c.id)).toEqual(['a','c','b']);
    expect(sortCatSection(cats,'gender',true).map(c=>c.id)).toEqual(['b','a','c']);
  });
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
