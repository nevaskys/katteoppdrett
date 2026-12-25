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
