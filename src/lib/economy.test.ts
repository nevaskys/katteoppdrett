import { describe, expect, it } from 'vitest';
import { drillUrl, filterEntries, litterDate, newestFirst, periodRows, readEconomyFilter, sumEntries, type EconomyEntry } from './economy';

const entry = (over: Partial<EconomyEntry>): EconomyEntry => ({
  date: '2026-03-10', amount: 100, direction: 'expense', category: 'veterinær',
  catId: null, kittenId: null, litterId: null, ...over,
});

const entries = [
  entry({ amount: 0.1, litterId: 'l1', kittenId: 'k1' }),
  entry({ amount: 0.2, date: '2026-04-01', catId: 'c1' }),
  entry({ amount: 50, date: '2025-03-10' }),
  entry({ amount: 70, date: null }),
  entry({ amount: 30, category: 'utstyr' }),
  entry({ amount: 900, direction: 'income', category: 'inntekt', litterId: 'l1' }),
];

const open = (url: string) => filterEntries(entries, readEconomyFilter(new URLSearchParams(url.split('?')[1] ?? '')));
const overview = (query: string) => readEconomyFilter(new URLSearchParams(query));

describe('klikkbare summer i økonomien', () => {
  it('beholder datofilteret, og listen summerer til det samme som kategorien', () => {
    const url = drillUrl(overview('year=2026'), { category: 'veterinær', direction: 'expense' })!;
    expect(url).toContain('year=2026');
    expect(sumEntries(open(url)).ut).toBe(0.3);
  });

  it('åpner bare postene for valgt måned, katt, kattunge eller kull', () => {
    expect(open(drillUrl(overview('year=2026'), { month: '04' })!).map((e) => e.amount)).toEqual([0.2]);
    expect(open(drillUrl(overview(''), { cat: 'c1' })!).map((e) => e.amount)).toEqual([0.2]);
    expect(open(drillUrl(overview(''), { kitten: 'k1' })!).map((e) => e.amount)).toEqual([0.1]);
    expect(open(drillUrl(overview(''), { litter: 'l1' })!).map((e) => e.amount)).toEqual([0.1, 900]);
  });

  it('teller alle registrerte poster som ut eller inn', () => {
    expect(sumEntries(entries)).toEqual({ ut: 150.3, inn: 900, diff: 749.7 });
  });

  it('lager ikke en lenke som ville vist andre poster enn tallet', () => {
    expect(drillUrl(overview('direction=income'), { direction: 'expense' })).toBeNull();
  });

  it('viser år, måneder og poster uten dato i statistikken', () => {
    expect(periodRows(entries, 'all').map((r) => r.label)).toEqual(['2026', '2025', 'Uten dato']);
    expect(periodRows(filterEntries(entries, overview('year=2026')), '2026').map((r) => r.label)).toEqual(['april', 'mars']);
    expect(open('/economy?year=none').map((e) => e.amount)).toEqual([70]);
  });

  it('ordner kull kronologisk med nyeste først og udaterte sist', () => {
    const litters = [
      { name: '2L', birthDate: '2023-09-24' },
      { name: 'Planlagt' },
      { name: '2O', birthDate: '2024-11-10' },
      { name: '3A', expectedDate: '2026-12-01' },
    ];
    expect(newestFirst(litters, (l) => litterDate(l), (l) => l.name).map((l) => l.name)).toEqual(['3A', '2O', '2L', 'Planlagt']);
  });
});
