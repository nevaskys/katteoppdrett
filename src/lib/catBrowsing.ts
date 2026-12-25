export const CAT_PAGE_SIZE = 24;
export const CAT_SORTS = { birth: 'Fødselsdato', name: 'Navn', gender: 'Kjønn' } as const;
export type CatSort = keyof typeof CAT_SORTS;
export const catSortOf = (value: string | null): CatSort => value && value in CAT_SORTS ? value as CatSort : 'gender';
export const catSortColumn = (sort: CatSort) => ({ birth: 'date_of_birth', name: 'name', gender: 'gender' })[sort];
/** User search is literal: typing % or _ must not make every cat match. */
export const catSearchPattern = (value: string) => `%${value.trim().replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_')}%`;
export const catOrderLabels = (sort: CatSort) => sort === 'birth'
  ? ['Eldste først', 'Yngste først']
  : sort === 'name' ? ['A–Å', 'Å–A'] : ['Hunnkatter først', 'Hannkatter først'];

/** Sort only the supplied section, leaving the source and all other sections untouched. */
export function sortCatSection<T extends { id: string; name: string; birthDate: string; gender: string }>(cats: T[], sort: CatSort, descending: boolean): T[] {
  return [...cats].sort((a,b)=>{
    const av=sort==='birth'?a.birthDate:sort==='gender'?a.gender:a.name;
    const bv=sort==='birth'?b.birthDate:sort==='gender'?b.gender:b.name;
    if(sort==='birth' && (!av||!bv)) return av ? -1 : bv ? 1 : a.name.localeCompare(b.name,'nb') || a.id.localeCompare(b.id);
    return av.localeCompare(bv,'nb')*(descending?-1:1) || a.name.localeCompare(b.name,'nb') || a.id.localeCompare(b.id);
  });
}
