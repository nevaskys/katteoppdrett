import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { format, parseISO } from 'date-fns';
import { nb } from 'date-fns/locale';
import { WeightPoint } from '@/lib/kittenWeightSeries';

const label = (date: string) => format(parseISO(date), 'd. MMM', { locale: nb });

export function KittenWeightChart({ series, color }: { series: WeightPoint[]; color: string }) {
  if (series.length === 0) {
    return <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">Ingen vekter registrert ennå</p>;
  }
  const first = series[0];
  const last = series[series.length - 1];
  return (
    <div className="space-y-3">
      <dl className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-md bg-muted/40 p-2">
          <dt className="text-xs text-muted-foreground">Første</dt>
          <dd className="font-semibold">{first.weight} g</dd>
        </div>
        <div className="rounded-md bg-muted/40 p-2">
          <dt className="text-xs text-muted-foreground">Siste ({label(last.date)}{last.time ? ` kl. ${last.time}` : ''})</dt>
          <dd className="font-semibold">{last.weight} g</dd>
        </div>
        <div className="rounded-md bg-muted/40 p-2">
          <dt className="text-xs text-muted-foreground">Økning</dt>
          <dd className="font-semibold">{last.weight - first.weight >= 0 ? '+' : ''}{last.weight - first.weight} g</dd>
        </div>
      </dl>
      {series.length > 1 && (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="date" tickFormatter={label} className="text-xs" />
              <YAxis className="text-xs" domain={['auto', 'auto']} />
              <Tooltip labelFormatter={label} formatter={(value: number) => [`${value} g`, 'Vekt']} />
              <Line type="monotone" dataKey="weight" stroke={color} strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
