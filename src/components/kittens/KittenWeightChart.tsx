import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { format, parseISO } from 'date-fns';
import { nb } from 'date-fns/locale';
import { WeightPoint, kittenWeightAge } from '@/lib/kittenWeightSeries';
import { weightReadings } from '@/lib/weightNote';

export function KittenWeightChart({ series, color, birthDate }: { series: WeightPoint[]; color: string; birthDate?: string | null }) {
  const label = (date: string, previousDate?: string) => {
    const age = kittenWeightAge(date, birthDate, previousDate);
    return `${format(parseISO(date), 'd. MMM', { locale: nb })}${age ? ` (${age})` : ''}`;
  };
  if (series.length === 0) {
    return <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">Ingen vekter registrert ennå</p>;
  }
  const first = series[0];
  const last = series[series.length - 1];
  const readings = series.flatMap(point => weightReadings(point).map(reading => ({ ...reading, date: point.date })));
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
              <XAxis dataKey="date" tickFormatter={(date: string) => label(date, series[series.findIndex(point => point.date === date) - 1]?.date)} className="text-xs" />
              <YAxis className="text-xs" domain={['auto', 'auto']} />
              <Tooltip labelFormatter={(date) => label(String(date))} formatter={(value: number) => [`${value} g`, 'Vekt']} />
              <Line type="monotone" dataKey="weight" stroke={color} strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <section aria-label="Alle veiinger" className="text-sm">
        <h3 className="mb-2 font-medium">Alle veiinger</h3>
        <p className="mb-2 text-xs text-muted-foreground">Kurven viser dagens siste vekt. Alle registrerte veiinger står nedenfor.</p>
        <ul className="divide-y divide-border">
          {readings.map((reading, index) => (
            <li key={`${reading.date}-${index}`} className="flex flex-wrap justify-between gap-2 py-2">
              <span>{label(reading.date, readings[index - 1]?.date)} · {reading.time ? `kl. ${reading.time}` : 'uten klokkeslett'}</span>
              <strong>{reading.weight} g</strong>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
