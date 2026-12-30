import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { nb } from 'date-fns/locale';
import { GitCompareArrows, Scale, TrendingUp } from 'lucide-react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useKittensByLitter } from '@/hooks/useKittens';
import { useWeightContexts } from '@/hooks/useWeightSettings';
import { kittenColors } from '@/lib/kittenColor';
import { kittenWeightAge } from '@/lib/kittenWeightSeries';
import { litterWeightGraph } from '@/lib/litterWeightGraph';
import type { Litter } from '@/types/litter';
import { LitterWeightComparison } from './LitterWeightComparison';

export function LitterWeightOverview({ litter }: { litter: Litter }) {
  const { data: kittens = [], isLoading } = useKittensByLitter(litter.id);
  const contexts = useWeightContexts([litter.id]);
  const [graphMode, setGraphMode] = useState<'weight' | 'grams' | 'percent'>('weight');
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [showAverage, setShowAverage] = useState(true);
  const [compareOpen, setCompareOpen] = useState(false);

  const colors = useMemo(() => kittenColors(kittens), [kittens]);
  const birthTimes = contexts.data?.[litter.id]?.birthTimes ?? {};
  const chartData = useMemo(
    () => litterWeightGraph(kittens.filter((kitten) => !hidden.has(kitten.id)), litter.birthDate, graphMode, birthTimes),
    [kittens, hidden, litter.birthDate, graphMode, birthTimes],
  );
  const allDates = useMemo(() => chartData.map((row) => String((row as Record<string, unknown>)['date'] ?? '')), [chartData]);

  if ((litter.status !== 'active' && litter.status !== 'completed') || (!isLoading && kittens.length === 0)) {
    return null;
  }

  const getKittenLabel = (kitten: (typeof kittens)[number], index: number) => kitten.name || `Kattunge ${index + 1}`;
  const formatDateLabel = (dateStr: string) => {
    try {
      const age = kittenWeightAge(dateStr, litter.birthDate);
      return `${format(parseISO(dateStr), 'dd.MM.yyyy', { locale: nb })}${age ? ` (${age})` : ''}`;
    } catch {
      return dateStr;
    }
  };

  return (
    <section className="bg-card border rounded-lg p-4 min-w-0 space-y-3" aria-label="Vektutvikling på kullet">
      <h3 className="text-lg font-semibold flex items-center gap-2">
        <TrendingUp className="h-5 w-5 text-muted-foreground" />
        Vektutvikling på kullet
      </h3>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Henter vektutvikling…</p>
      ) : chartData.length === 0 ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
          <Scale className="h-4 w-4 shrink-0" />
          <span>Ingen vektdata registrert ennå.</span>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2" aria-label="Velg kullgraf">
            {([['weight', 'Vektkurve'], ['grams', 'Daglig økning i gram'], ['percent', 'Daglig økning i prosent']] as const).map(([mode, text]) => (
              <Button key={mode} type="button" size="sm" variant={graphMode === mode ? 'default' : 'outline'} onClick={() => setGraphMode(mode)}>
                {text}
              </Button>
            ))}
            <Button type="button" size="sm" variant="outline" onClick={() => setCompareOpen(true)}>
              <GitCompareArrows className="mr-1 h-4 w-4" />
              Sammenlign kull
            </Button>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {kittens.map((k, i) => (
              <label key={k.id} className="flex min-h-9 items-center gap-2 cursor-pointer" style={{ color: colors[i] }}>
                <Checkbox
                  checked={!hidden.has(k.id)}
                  onCheckedChange={(checked) => setHidden((prev) => {
                    const next = new Set(prev);
                    checked ? next.delete(k.id) : next.add(k.id);
                    return next;
                  })}
                />
                {getKittenLabel(k, i)}
              </label>
            ))}
            <label className="flex min-h-9 items-center gap-2 cursor-pointer">
              <Checkbox checked={showAverage} onCheckedChange={(v) => setShowAverage(!!v)} />
              Kullgjennomsnitt
            </label>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 12, right: 16, left: 0, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis
                  dataKey="date"
                  tick={({ x, y, payload }) => {
                    const date = String(payload.value);
                    const index = allDates.indexOf(date);
                    const age = kittenWeightAge(date, litter.birthDate, allDates[index - 1]);
                    return (
                      <text x={x} y={y} textAnchor="middle" fill="currentColor">
                        <tspan x={x} dy="14">{format(parseISO(date), 'dd.MM.yyyy')}</tspan>
                        {age && <tspan x={x} dy="13">{age}</tspan>}
                      </text>
                    );
                  }}
                  height={44}
                  className="text-xs"
                />
                <YAxis
                  label={{ value: graphMode === 'percent' ? 'Økning (%)' : graphMode === 'grams' ? 'Økning (g)' : 'Vekt (g)', angle: -90, position: 'insideLeft' }}
                  className="text-xs"
                />
                <Tooltip
                  labelFormatter={(date) => formatDateLabel(String(date))}
                  formatter={(value: number) => [`${value.toLocaleString('nb-NO', { maximumFractionDigits: 1 })}${graphMode === 'percent' ? ' %' : ' g'}`, '']}
                />
                <Legend />
                {kittens.map((kitten, index) => !hidden.has(kitten.id) && (
                  <Line
                    key={kitten.id}
                    type="monotone"
                    dataKey={kitten.id}
                    name={getKittenLabel(kitten, index)}
                    stroke={colors[index]}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    connectNulls={false}
                  />
                ))}
                {showAverage && (
                  <Line dataKey="average" name="Kullgjennomsnitt" stroke="hsl(var(--foreground))" strokeDasharray="6 4" dot={false} connectNulls={false} />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-muted-foreground">
            Gjennomsnittet gjelder valgte kattunger med registrert verdi den dagen. Vektvarsler vises på Oversikt.
          </p>
          {compareOpen && (
            <LitterWeightComparison
              litter={litter}
              currentKittens={kittens}
              currentBirthTimes={birthTimes}
              onClose={() => setCompareOpen(false)}
            />
          )}
        </>
      )}
    </section>
  );
}