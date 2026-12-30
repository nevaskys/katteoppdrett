import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { COST_CATEGORIES, LEGACY_TRAVEL_CATEGORY } from '@/hooks/useCostEntries';
import { MONTHS, capitalize, type EconomyFilter } from '@/lib/economy';

export function EconomyFilters({ filter, years, hasUndated, hasLegacyTravel, onChange }: {
  filter: EconomyFilter;
  years: string[];
  hasUndated: boolean;
  hasLegacyTravel: boolean;
  onChange: (change: Partial<EconomyFilter>) => void;
}) {
  const hasYear = /^\d{4}$/.test(filter.year);
  // A filter from a link must stay visible even before any entry carries it.
  const shownYears = hasYear && !years.includes(filter.year) ? [filter.year, ...years] : years;
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <Select value={filter.year} onValueChange={(year) => { if (year) onChange({ year, month: 'all' }); }}>
        <SelectTrigger aria-label="År"><SelectValue placeholder="År" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Alle år</SelectItem>
          {shownYears.map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}
          {(hasUndated || filter.year === 'none') && <SelectItem value="none">Uten dato</SelectItem>}
        </SelectContent>
      </Select>
      <Select value={filter.month} disabled={!hasYear} onValueChange={(month) => { if (month) onChange({ month }); }}>
        <SelectTrigger aria-label="Måned"><SelectValue placeholder="Måned" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Alle måneder</SelectItem>
          {MONTHS.map((name, i) => <SelectItem key={name} value={String(i + 1).padStart(2, '0')}>{capitalize(name)}</SelectItem>)}
        </SelectContent>
      </Select>
      <Select value={filter.direction} onValueChange={(direction) => { if (direction) onChange({ direction: direction as EconomyFilter['direction'] }); }}>
        <SelectTrigger aria-label="Type"><SelectValue placeholder="Type" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Ut og inn</SelectItem>
          <SelectItem value="expense">Utgifter</SelectItem>
          <SelectItem value="income">Inntekter</SelectItem>
        </SelectContent>
      </Select>
      <Select value={filter.category} onValueChange={(category) => { if (category) onChange({ category }); }}>
        <SelectTrigger aria-label="Kategori"><SelectValue placeholder="Kategori" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Alle kategorier</SelectItem>
          {COST_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          {(hasLegacyTravel || filter.category === LEGACY_TRAVEL_CATEGORY) && <SelectItem value={LEGACY_TRAVEL_CATEGORY}>{LEGACY_TRAVEL_CATEGORY} (eldre)</SelectItem>}
        </SelectContent>
      </Select>
    </div>
  );
}
