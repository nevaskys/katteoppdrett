import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { comparisonRows, motherWeightComparison } from '@/lib/motherWeightCurve';

interface Props {
  motherId: string;
  litter: { id: string; name: string; matingDate: string | null; birthDate: string | null };
  /** The mother's weighings in grams. */
  weights: { date: string; weight: number }[];
}

/** The mother's weight curve for this litter, with one of her earlier litters on the same days for comparison. */
export function MotherWeightCurve({ motherId, litter, weights }: Props) {
  const [chosen, setChosen] = useState<string | null>(null);
  const { data: saved = [] } = useQuery({
    queryKey: ['litters', 'mother-dates', motherId],
    queryFn: async () => {
      const { data, error } = await supabase.from('litters').select('id, name, mating_date_from, mating_date, birth_date').eq('mother_id', motherId).order('id');
      if (error) throw error;
      return (data ?? []).map((l) => ({ id: l.id, name: l.name, matingDate: l.mating_date_from || l.mating_date, birthDate: l.birth_date }));
    },
  });
  const litters = [...saved.filter((l) => l.id !== litter.id), litter];
  const { axis, current, previous, skipped } = motherWeightComparison(weights, litters, litter.id);
  if (!axis || !current) return null;
  const compare = previous.find((p) => p.litterId === chosen) ?? previous[0];
  const rows = comparisonRows(current.points, compare?.points ?? []);
  if (rows.length < 2) return skipped > 0 ? <p className="my-3 text-xs text-muted-foreground">Tidligere kull uten {axis === 'mating' ? 'parringsdato' : 'fødselsdato'} kan ikke sammenliknes.</p> : null;
  const axisLabel = axis === 'mating' ? 'Dager etter første parring' : 'Dager fra fødsel';

  return (
    <div className="my-4 space-y-2" data-testid="mother-weight-curve">
      <h3 className="text-sm font-semibold">Vektkurve</h3>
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
