import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Plus } from 'lucide-react';
import { EconomyCatIcon } from '@/components/CategoryCatIcons';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useCostEntries, type CostEntry, formatKr } from '@/hooks/useCostEntries';
import { useLittersGrouped } from '@/hooks/useLittersNew';
import { useCats } from '@/hooks/useCats';
import { useKittenNamesByLitters } from '@/hooks/useKittens';
import { CostEntryDialog } from '@/components/economy/CostEntryDialog';
import { EconomyFilters } from '@/components/economy/EconomyFilters';
import { EconomyEntryList, type EntryNames } from '@/components/economy/EconomyEntryList';
import { Drill, SumCard, SumRows, type SumRow } from '@/components/economy/EconomySums';
import {
  capitalize, drillUrl, economyUrl, filterEntries, groupEntries, periodLabel, periodRows,
  readEconomyFilter, sumEntries, type EconomyFilter, type EconomyTotals,
} from '@/lib/economy';

export default function EconomyPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const showList = params.get('view') === 'poster';
  const filter = useMemo(() => readEconomyFilter(params), [params]);

  const { data: entries = [], isLoading, isError, refetch } = useCostEntries();
  const { data: grouped } = useLittersGrouped();
  const { data: cats = [] } = useCats();
  const { data: kittensByLitter = {} } = useKittenNamesByLitters(entries.flatMap((e) => (e.kittenId && e.litterId ? [e.litterId] : [])));
  const [editing, setEditing] = useState<CostEntry | undefined>();
  const [open, setOpen] = useState(false);

  const names: EntryNames = useMemo(() => {
    const cat = new Map(cats.map((c) => [c.id, c.name]));
    const litter = new Map((grouped?.all ?? []).map((l) => [l.id, l.name]));
    const kitten = new Map(Object.values(kittensByLitter).flatMap((list) => list.map((k, i) => [k.id, k.name || `Kattunge ${i + 1}`] as const)));
    return {
      cat: (id) => cat.get(id) || 'Katt',
      litter: (id) => litter.get(id) || 'Kull',
      kitten: (id) => kitten.get(id) || 'Kattunge',
    };
  }, [cats, grouped, kittensByLitter]);

  const years = useMemo(() => Array.from(new Set(entries.flatMap((e) => (e.date ? [e.date.slice(0, 4)] : [])))).sort().reverse(), [entries]);
  const filtered = useMemo(() => filterEntries(entries, filter), [entries, filter]);
  const totals = useMemo(() => sumEntries(filtered), [filtered]);

  useEffect(() => { if (showList) window.scrollTo(0, 0); }, [showList]);

  // Changing a filter replaces the address, so «Tilbake» still leads to where the user came from.
  const change = (next: Partial<EconomyFilter>) => navigate(economyUrl({ ...filter, ...next }, showList), { replace: true, state: location.state });
  const back = () => {
    if ((location.state as { fromOverview?: boolean } | null)?.fromOverview) navigate(-1);
    else navigate(economyUrl({ ...readEconomyFilter(new URLSearchParams()), year: filter.year, month: filter.month }, false));
  };
  const edit = (entry: CostEntry) => { setEditing(entry); setOpen(true); };

  const filters = <EconomyFilters filter={filter} years={years} hasUndated={entries.some((e) => !e.date)} onChange={change} />;
  const list = <EconomyEntryList key={economyUrl(filter, showList)} entries={filtered} names={names} isLoading={isLoading} onEdit={edit} />;
  const dialog = open && <CostEntryDialog entry={editing} onClose={() => setOpen(false)} />;
  const failed = isError && (
    <div role="alert" className="text-sm text-destructive flex items-center gap-3">
      Kunne ikke hente økonomipostene.
      <Button variant="outline" size="sm" onClick={() => refetch()}>Prøv igjen</Button>
    </div>
  );

  if (showList) {
    const title = [
      filter.unpaid && (filter.direction === 'income' ? 'Å få inn' : filter.direction === 'expense' ? 'Å betale' : 'Utestående'),
      filter.category !== 'all' && capitalize(filter.category),
      filter.kitten && names.kitten(filter.kitten),
      filter.cat && names.cat(filter.cat),
      filter.litter && names.litter(filter.litter),
      !filter.unpaid && filter.category === 'all' && filter.direction !== 'all' && (filter.direction === 'income' ? 'Inntekter' : 'Utgifter'),
    ].filter(Boolean).join(' · ') || 'Alle poster';

    return (
      <div className="space-y-4">
        <Button variant="ghost" className="min-h-11 -ml-3" onClick={back}><ArrowLeft className="h-4 w-4 mr-2" /> Tilbake til økonomioversikten</Button>
        <div>
          <h1 className="page-title break-words">{title}</h1>
          <p className="text-sm text-muted-foreground">{capitalize(periodLabel(filter))}</p>
        </div>
        {filters}
        {failed}
        {!isLoading && <ListTotal filter={filter} totals={totals} />}
        {(filter.cat || filter.litter) && (
          <p className="flex flex-wrap gap-4 text-sm">
            {filter.cat && <Link className="underline" to={`/cats/${filter.cat}`}>Åpne katten</Link>}
            {filter.litter && <Link className="underline" to={`/litters/${filter.litter}`}>Åpne kullet</Link>}
          </p>
        )}
        {list}
        {dialog}
      </div>
    );
  }

  const byCategory = groupEntries(filtered.filter((e) => e.direction === 'expense'), (e) => e.category)
    .filter((c) => c.ut > 0).sort((a, b) => b.ut - a.ut);
  const maxCat = byCategory[0]?.ut || 1;

  const row = (key: string, label: string, sums: EconomyTotals, clicked: Partial<EconomyFilter>): SumRow => ({
    key, label, ut: sums.ut, inn: sums.inn,
    all: drillUrl(filter, clicked),
    expense: drillUrl(filter, { ...clicked, direction: 'expense' }),
    income: drillUrl(filter, { ...clicked, direction: 'income' }),
  });
  const periods = periodRows(filtered, filter.year).map((g) => row(g.key, capitalize(g.label), g, g.filter));
  const byLitter = groupEntries(filtered, (e) => e.litterId).sort((a, b) => b.ut - a.ut)
    .map((g) => row(g.key, names.litter(g.key), g, { litter: g.key }));
  const byCat = groupEntries(filtered, (e) => e.catId).sort((a, b) => b.ut - a.ut)
    .map((g) => row(g.key, names.cat(g.key), g, { cat: g.key }));
  const byKitten = groupEntries(filtered, (e) => e.kittenId).sort((a, b) => b.ut - a.ut)
    .map((g) => {
      const litterId = filtered.find((e) => e.kittenId === g.key)?.litterId;
      return row(g.key, `${names.kitten(g.key)}${litterId ? ` (${names.litter(litterId)})` : ''}`, g, { kitten: g.key });
    });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="page-title flex items-center gap-2">
          <EconomyCatIcon className="h-14 w-14" />
          {t('nav.economy')}
        </h1>
        <Button size="sm" onClick={() => { setEditing(undefined); setOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" /> Ny
        </Button>
      </div>

      {dialog}
      {filters}
      {failed}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
        <SumCard title="Utgifter" amount={totals.ut} tone="out" to={drillUrl(filter, { direction: 'expense' })} />
        <SumCard title="Inntekter" amount={totals.inn} tone="in" to={drillUrl(filter, { direction: 'income' })} />
        <SumCard title="Til overs" className="col-span-2 sm:col-span-1" amount={totals.diff} tone={totals.diff >= 0 ? 'in' : 'out'} to={drillUrl(filter, {})} />
      </div>

      <section aria-label="Utestående betalinger" className="space-y-2">
        <h2 className="text-base font-semibold">Utestående betalinger</h2>
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          <SumCard title="Å få inn" amount={totals.unpaidIn} tone="in" to={drillUrl(filter, { unpaid: true, direction: 'income' })} />
          <SumCard title="Å betale" amount={totals.unpaidOut} tone="out" to={drillUrl(filter, { unpaid: true, direction: 'expense' })} />
        </div>
        <p className="text-xs text-muted-foreground">Poster merket «Ikke betalt ennå» står her, og teller først i summene over når de er betalt.</p>
      </section>

      {byCategory.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Fordeling av utgiftene</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {byCategory.map((c) => (
              <Drill key={c.key} to={drillUrl(filter, { category: c.key, direction: 'expense' })} label={`Vis poster i ${c.key}: ${formatKr(c.ut)}`} className="block space-y-1 py-1.5 px-1 -mx-1">
                <span className="flex justify-between gap-3 text-sm">
                  <span>{c.key}</span>
                  <span className="tabular-nums text-muted-foreground">{formatKr(c.ut)}</span>
                </span>
                <span className="block h-2 rounded-full bg-muted">
                  <span className="block h-2 rounded-full bg-primary/70" style={{ width: `${Math.max(2, (c.ut / maxCat) * 100)}%` }} />
                </span>
              </Drill>
            ))}
          </CardContent>
        </Card>
      )}

      <SumRows title={/^\d{4}$/.test(filter.year) ? `Per måned i ${filter.year}` : 'Per år'} rows={periods} />
      <SumRows title="Per kull" rows={byLitter} />
      <SumRows title="Per katt" rows={byCat} />
      <SumRows title="Per kattunge" rows={byKitten} />

      {list}
    </div>
  );
}

/** The total for the chosen category and period, above the entries it adds up. */
function ListTotal({ filter, totals }: { filter: EconomyFilter; totals: EconomyTotals }) {
  const expense = filter.unpaid ? totals.unpaidOut : totals.ut;
  const income = filter.unpaid ? totals.unpaidIn : totals.inn;
  const sides: [string, number][] = filter.direction === 'expense' ? [[filter.unpaid ? 'Sum å betale' : 'Sum utgifter', expense]]
    : filter.direction === 'income' ? [[filter.unpaid ? 'Sum å få inn' : 'Sum inntekter', income]]
      : filter.unpaid ? [['Å betale', expense], ['Å få inn', income]]
        : [['Utgifter', expense], ['Inntekter', income], ['Netto', totals.diff]];
  const unpaid = filter.unpaid ? [] : ([['å betale', totals.unpaidOut], ['å få inn', totals.unpaidIn]] as const).filter(([, amount]) => amount);
  return (
    <Card>
      <CardContent className="p-4 space-y-2">
        <dl aria-label="Totalsum" className="flex flex-wrap gap-x-8 gap-y-2">
          {sides.map(([label, amount]) => (
            <div key={label}>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-xl font-semibold tabular-nums">{formatKr(amount)}</dd>
            </div>
          ))}
        </dl>
        {unpaid.length > 0 && (
          <p className="text-xs text-muted-foreground">
            Ikke betalt, teller ikke med: {unpaid.map(([label, amount]) => `${label} ${formatKr(amount)}`).join(' · ')}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
