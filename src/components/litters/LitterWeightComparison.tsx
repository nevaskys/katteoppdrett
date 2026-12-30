import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { nb } from 'date-fns/locale';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { useKittenWeightsByLitters } from '@/hooks/useKittens';
import { useLittersGrouped } from '@/hooks/useLittersNew';
import { useWeightContexts } from '@/hooks/useWeightSettings';
import { litterWeightComparison, type LitterWeightSeries } from '@/lib/litterWeightComparison';
import type { Litter } from '@/types/litter';

const COLORS = ['#7c3aed', '#be185d', '#0f766e', '#b45309', '#2563eb', '#dc2626'];

interface Props {
  litter: Litter;
  currentKittens: LitterWeightSeries['kittens'];
  currentBirthTimes: Record<string, string>;
  onClose: () => void;
}

export function LitterWeightComparison({ litter, currentKittens, currentBirthTimes, onClose }: Props) {
  const { data: grouped, isLoading: littersLoading } = useLittersGrouped();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const weights = useKittenWeightsByLitters(selectedIds);
  const contexts = useWeightContexts(selectedIds);

  const previousLitters = useMemo(() => {
    if (!litter.birthDate) return [];
    return (grouped?.all ?? [])
      .filter((other) => other.id !== litter.id && other.birthDate && other.birthDate < litter.birthDate!)
      .sort((a, b) => b.birthDate!.localeCompare(a.birthDate!));
  }, [grouped?.all, litter.id, litter.birthDate]);

  const visibleLitters = previousLitters.filter((other) => other.name.toLowerCase().includes(search.trim().toLowerCase()));
  const selectedLitters = previousLitters.filter((other) => selectedIds.includes(other.id));
  const series: LitterWeightSeries[] = [
    { id: litter.id, name: litter.name, birthDate: litter.birthDate, kittens: currentKittens, birthTimes: currentBirthTimes },
    ...selectedLitters.map((other) => ({
      id: other.id,
      name: other.name,
      birthDate: other.birthDate,
      kittens: weights.data?.[other.id] ?? [],
      birthTimes: contexts.data?.[other.id]?.birthTimes ?? {},
    })),
  ];
  const comparisonData = litterWeightComparison(series);
  const visibleSeries = series.filter((item) => comparisonData.some((row) => typeof row[item.id] === 'number'));
  const loadingSelected = selectedIds.length > 0 && (weights.isLoading || contexts.isLoading);
  const emptySelected = selectedLitters.filter((item) => !loadingSelected && !visibleSeries.some((visible) => visible.id === item.id));

  const toggleLitter = (id: string, checked: boolean) => {
    setSelectedIds((previous) => checked ? [...new Set([...previous, id])] : previous.filter((selected) => selected !== id));
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Sammenlign vektutvikling mellom kull</DialogTitle>
          <DialogDescription>
            Velg tidligere kull. Hver linje viser kullgjennomsnittet i gram, med kattungenes alder i dager etter fødsel.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <h4 className="text-sm font-medium">Velg kull å sammenligne med</h4>
          {littersLoading ? (
            <p className="text-sm text-muted-foreground">Henter tidligere kull…</p>
          ) : !litter.birthDate ? (
            <p className="text-sm text-muted-foreground">Kullet må ha fødselsdato for å kunne sammenlignes.</p>
          ) : previousLitters.length === 0 ? (
            <p className="text-sm text-muted-foreground">Det finnes ingen tidligere kull med fødselsdato.</p>
          ) : (
            <>
              <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Søk etter kull …" aria-label="Søk etter kull" />
              <div className="grid max-h-64 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {visibleLitters.map((other) => (
                <label key={other.id} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm">
                  <Checkbox
                    checked={selectedIds.includes(other.id)}
                    onCheckedChange={(checked) => toggleLitter(other.id, checked === true)}
                    aria-label={`Sammenlign med ${other.name}`}
                  />
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{other.name}</span>
                    <span className="text-xs text-muted-foreground">Født {format(parseISO(other.birthDate!), 'dd.MM.yyyy', { locale: nb })}</span>
                  </span>
                </label>
              ))}
              {visibleLitters.length === 0 && <p className="text-sm text-muted-foreground">Ingen kull matcher søket.</p>}
              </div>
            </>
          )}
        </div>

        {loadingSelected && <p className="text-sm text-muted-foreground">Henter vektdata for valgte kull…</p>}
        {emptySelected.length > 0 && <p className="text-sm text-muted-foreground">{emptySelected.map((item) => item.name).join(', ')} har ingen registrerte veiinger å vise.</p>}
        {comparisonData.length > 0 ? (
          <div className="h-72 w-full" role="img" aria-label="Sammenligning av kullenes gjennomsnittlige vekt">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={comparisonData} margin={{ top: 12, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="age" type="number" domain={['dataMin', 'dataMax']} allowDecimals={false} tickFormatter={(value) => `${value} d`} className="text-xs" />
                <YAxis label={{ value: 'Vekt (g)', angle: -90, position: 'insideLeft' }} className="text-xs" domain={['auto', 'auto']} />
                <Tooltip
                  labelFormatter={(age) => `Dag ${age} etter fødsel`}
                  formatter={(value: number) => [`${value.toLocaleString('nb-NO', { maximumFractionDigits: 1 })} g`, '']}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {visibleSeries.map((item, index) => (
                  <Line
                    key={item.id}
                    type="monotone"
                    dataKey={item.id}
                    name={item.id === litter.id ? `${item.name} (dette kullet)` : item.name}
                    stroke={COLORS[index % COLORS.length]}
                    strokeWidth={2}
                    dot={{ r: 2 }}
                    connectNulls
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Det finnes ingen vektdata å sammenligne ennå.</p>
        )}
        <p className="text-xs text-muted-foreground">
          Gjennomsnittet for hvert kull bruker kattunger med registrert vekt den dagen. Manglende veiinger regnes ikke som null.
        </p>
      </DialogContent>
    </Dialog>
  );
}
