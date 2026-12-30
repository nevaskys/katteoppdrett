/** Filters for the one transaction overview in Økonomi. They live in the address, so a clicked sum opens the same entries it counted. */
export interface EconomyFilter {
  year: string; // 'all', 'none' (no date) or 'yyyy'
  month: string; // 'all' or '01'–'12', only used together with a year
  direction: 'all' | 'expense' | 'income';
  category: string;
  cat: string;
  kitten: string;
  litter: string;
}

export interface EconomyEntry {
  date: string | null;
  amount: number;
  direction: 'expense' | 'income';
  category: string;
  catId: string | null;
  kittenId: string | null;
  litterId: string | null;
}

export const MONTHS = ['januar', 'februar', 'mars', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'desember'];

export function readEconomyFilter(params: URLSearchParams): EconomyFilter {
  const year = params.get('year') ?? 'all';
  const direction = params.get('direction');
  return {
    year,
    month: /^\d{4}$/.test(year) ? params.get('month') ?? 'all' : 'all',
    direction: direction === 'expense' || direction === 'income' ? direction : 'all',
    category: params.get('category') ?? 'all',
    cat: params.get('cat') ?? '',
    kitten: params.get('kitten') ?? '',
    litter: params.get('litter') ?? '',
  };
}

export function economyUrl(filter: EconomyFilter, list: boolean): string {
  const params = new URLSearchParams();
  if (list) params.set('view', 'poster');
  if (filter.year !== 'all') params.set('year', filter.year);
  if (/^\d{4}$/.test(filter.year) && filter.month !== 'all') params.set('month', filter.month);
  if (filter.direction !== 'all') params.set('direction', filter.direction);
  if (filter.category !== 'all') params.set('category', filter.category);
  if (filter.cat) params.set('cat', filter.cat);
  if (filter.kitten) params.set('kitten', filter.kitten);
  if (filter.litter) params.set('litter', filter.litter);
  const query = params.toString();
  return query ? `/economy?${query}` : '/economy';
}

/**
 * The address of the entries behind a number on screen: every active filter plus what was clicked.
 * Null when the click would contradict the chosen type, because the list would not match the number.
 */
export function drillUrl(filter: EconomyFilter, clicked: Partial<EconomyFilter>): string | null {
  if (clicked.direction && filter.direction !== 'all' && clicked.direction !== filter.direction) return null;
  return economyUrl({ ...filter, ...clicked }, true);
}

export function filterEntries<T extends EconomyEntry>(entries: T[], filter: EconomyFilter): T[] {
  return entries.filter((e) => {
    if (filter.year === 'none') {
      if (e.date) return false;
    } else if (filter.year !== 'all') {
      if (!e.date || e.date.slice(0, 4) !== filter.year) return false;
      if (filter.month !== 'all' && e.date.slice(5, 7) !== filter.month) return false;
    }
    if (filter.direction !== 'all' && e.direction !== filter.direction) return false;
    if (filter.category !== 'all' && e.category !== filter.category) return false;
    if (filter.cat && e.catId !== filter.cat) return false;
    if (filter.kitten && e.kittenId !== filter.kitten) return false;
    if (filter.litter && e.litterId !== filter.litter) return false;
    return true;
  });
}

export interface EconomyTotals {
  ut: number;
  inn: number;
  diff: number;
}

// Summed in øre, so many decimal amounts do not drift.
export function sumEntries(entries: EconomyEntry[]): EconomyTotals {
  let ut = 0, inn = 0;
  for (const e of entries) {
    const ore = Math.round(e.amount * 100);
    if (e.direction === 'expense') ut += ore;
    else inn += ore;
  }
  return { ut: ut / 100, inn: inn / 100, diff: (inn - ut) / 100 };
}

export function groupEntries<T extends EconomyEntry>(entries: T[], keyOf: (e: T) => string | null) {
  const groups = new Map<string, T[]>();
  for (const e of entries) {
    const key = keyOf(e);
    if (!key) continue;
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  return Array.from(groups, ([key, list]) => ({ key, ...sumEntries(list) }));
}

/** Statistics rows: one per year, or one per month once a year is chosen. Entries without a date get their own row. */
export function periodRows(entries: EconomyEntry[], year: string) {
  if (/^\d{4}$/.test(year)) {
    return groupEntries(entries, (e) => e.date?.slice(5, 7) ?? null)
      .sort((a, b) => b.key.localeCompare(a.key))
      .map((g) => ({ ...g, label: MONTHS[Number(g.key) - 1], filter: { month: g.key } as Partial<EconomyFilter> }));
  }
  return groupEntries(entries, (e) => e.date?.slice(0, 4) ?? 'none')
    .sort((a, b) => (a.key === 'none' ? 1 : b.key === 'none' ? -1 : b.key.localeCompare(a.key)))
    .map((g) => ({ ...g, label: g.key === 'none' ? 'Uten dato' : g.key, filter: { year: g.key, month: 'all' } as Partial<EconomyFilter> }));
}

/** Newest date first; items without a date come last, then by name. */
export function newestFirst<T>(items: T[], dateOf: (item: T) => string | null | undefined, nameOf: (item: T) => string): T[] {
  return [...items].sort((a, b) =>
    (dateOf(b) || '').localeCompare(dateOf(a) || '') || nameOf(a).localeCompare(nameOf(b), 'nb', { numeric: true }));
}

/** The date a litter is placed by in chronological lists: born, else expected, else mated. */
export const litterDate = (litter: { birthDate?: string | null; expectedDate?: string | null; matingDateFrom?: string | null; matingDate?: string | null }) =>
  litter.birthDate || litter.expectedDate || litter.matingDateFrom || litter.matingDate || null;

export function periodLabel({ year, month }: Pick<EconomyFilter, 'year' | 'month'>): string {
  if (year === 'all') return 'Alle år';
  if (year === 'none') return 'Uten dato';
  return month === 'all' ? year : `${MONTHS[Number(month) - 1] ?? month} ${year}`;
}

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const norwegianDate = (iso: string) => iso.slice(0, 10).split('-').reverse().join('.');
