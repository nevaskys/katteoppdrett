import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { comparisonRows, motherWeightComparison, motherWeightTimeline } from '@/lib/motherWeightCurve';

interface Props {
  motherId: string;
  litter: { id: string; name: string; matingDate: string | null; birthDate: string | null };
  /** The mother's weighings in grams. */
  weights: { date: string; weight: number; sourceLitterId?: string }[];
}

/** The mother's weight curve for this litter, with one of her earlier litters on the same days for comparison. */
export function MotherWeightCurve({ motherId, litter, weights }: Props) {
  const [chosen, setChosen] = useState<string | null>(null);
  const { data: saved = [], isLoading, isError } = useQuery({
    queryKey: ['litters', 'mother-dates', motherId],
    queryFn: async () => {
      const result: Props['litter'][] = [];
      for (let offset = 0; ; ) {
        const { data, error } = await supabase.from('litters').select('id, name, mating_date_from, mating_date, birth_date').eq('mother_id', motherId).order('id').range(offset, offset + 499);
        if (error) throw error;
        if (!data?.length) break;
        result.push(...data.map((l) => ({ id: l.id, name: l.name, matingDate: l.mating_date_from || l.mating_date, birthDate: l.birth_date })));
        offset += data.length;
      }
      return result;
    },
  });
  const litters = [...saved.filter((l) => l.id !== litter.id), litter];
  const timeline = motherWeightTimeline(weights, isError ? [] : litters);
  return <>
    {timeline.length > 0 && <section className="my-4 space-y-2" aria-label="Vekt over tid" data-testid="mother-weight-timeline">
      <h3 className="text-sm font-semibold">Vekt over tid</h3>
      <p className="text-xs text-muted-foreground">Alle veiinger etter veiedato. Kullnavn i parentes følger lagret kulltilknytning eller kullperioden når datoene er kjent.</p>
      {isLoading && <p className="text-xs text-muted-foreground">Henter kullnavn…</p>}
      {isError && <p className="text-xs text-destructive">Kunne ikke hente kullnavn. Alle veiingene vises uten kulltilknytning.</p>}
      <div className="h-60 w-full" role="img" aria-label="Sammenhengende vektkurve etter veiedato">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={timeline} margin={{ top: 8, right: 12, left: -4, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="timestamp" type="number" domain={['dataMin', 'dataMax']} tickFormatter={(value) => format(new Date(value), 'dd.MM.yy')} className="text-xs" />
            <YAxis className="text-xs" domain={['auto', 'auto']} />
            <Tooltip content={({ active, payload }) => {
              const point = payload?.[0]?.payload;
              return active && point ? <div className="rounded-md border bg-popover p-2 text-sm text-popover-foreground shadow-md"><p>{format(new Date(point.timestamp), 'dd.MM.yyyy')}</p><p>{point.weight.toLocaleString('nb-NO')} g{point.litterName ? ` (${point.litterName})` : ''}</p></div> : null;
            }} />
            <Line type="linear" dataKey="weight" name="Vekt (g)" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer py-2">Vis veiinger med kullnavn</summary>
        <ul className="max-h-60 space-y-1 overflow-y-auto py-2">{timeline.map((point, index) => <li key={`${point.date}-${index}`}>{format(new Date(point.timestamp), 'dd.MM.yyyy')} · {point.weight.toLocaleString('nb-NO')} g{point.litterName ? ` (${point.litterName})` : ''}</li>)}</ul>
      </details>
    </section>}
    {!isLoading && !isError && <MotherWeightComparison litter={litter} weights={weights} litters={litters} chosen={chosen} setChosen={setChosen} />}
  </>;
}

function MotherWeightComparison({ litter, weights, litters, chosen, setChosen }: Pick<Props, 'litter' | 'weights'> & { litters: Props['litter'][]; chosen: string | null; setChosen: (value: string) => void }) {
  const { axis, current, previous, skipped } = motherWeightComparison(weights, litters, litter.id);
  if (!axis || !current) return null;
  const compare = previous.find((p) => p.litterId === chosen) ?? previous[0];
  const rows = comparisonRows(current.points, compare?.points ?? []);
  if (rows.length < 2) return skipped > 0 ? <p className="my-3 text-xs text-muted-foreground">Tidligere kull uten {axis === 'mating' ? 'parringsdato' : 'fødselsdato'} kan ikke sammenliknes.</p> : null;
  const axisLabel = axis === 'mating' ? 'Dager etter første parring' : 'Dager fra fødsel';

  return (
    <div className="my-4 space-y-2" data-testid="mother-weight-curve">
      <h3 className="text-sm font-semibold">Sammenlikning mellom kull</h3>
      {previous.length > 1 && (
        <div className="max-w-xs space-y-1">
          <Label htmlFor="mother-weight-compare" className="text-xs">Sammenlikn med</Label>
          <Select value={compare.litterId} onValueChange={setChosen}>
            <SelectTrigger id="mother-weight-compare"><SelectValue /></SelectTrigger>
            <SelectContent>{previous.map((p) => <SelectItem key={p.litterId} value={p.litterId}>{p.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      )}
      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 12, left: -4, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="day" type="number" domain={['dataMin', 'dataMax']} className="text-xs" />
            <YAxis className="text-xs" domain={['auto', 'auto']} />
            <Tooltip labelFormatter={(d) => `Dag ${d}`} formatter={(value: number, name) => [`${value.toLocaleString('nb-NO')} g`, name]} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Line type="monotone" dataKey="current" name={`Dette kullet (${litter.name})`} stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} connectNulls isAnimationActive={false} />
            {compare && <Line type="monotone" dataKey="previous" name={`Tidligere: ${compare.name}`} stroke="hsl(var(--muted-foreground))" strokeWidth={2} strokeDasharray="5 4" dot={{ r: 2 }} connectNulls isAnimationActive={false} />}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-muted-foreground">
        {axisLabel}. {compare ? 'Den stiplede linjen viser samme dager i det tidligere kullet.' : 'Når hun har et tidligere kull med veiinger, vises det her til sammenlikning.'}
        {skipped > 0 && ` Tidligere kull uten ${axis === 'mating' ? 'parringsdato' : 'fødselsdato'} kan ikke sammenliknes.`}
      </p>
    </div>
  );
}
