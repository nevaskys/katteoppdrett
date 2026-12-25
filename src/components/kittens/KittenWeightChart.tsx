import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { format, parseISO } from 'date-fns';
import { nb } from 'date-fns/locale';
import { WeightPoint, kittenWeightAge } from '@/lib/kittenWeightSeries';
import { KittenWeighings } from './KittenWeighings';
import type { LoggedWeight } from '@/lib/weightNote';
import { analyseKittenWeighings, formatWeighingInterval, formatWeightChange, type AnalysedWeighing } from '@/lib/kittenWeightAnalysis';
import { isDeadKitten } from '@/lib/kittenCounts';

export function KittenWeightChart({ series, color, birthDate, kitten }: { kitten: { id: string; litter_id: string; name: string | null; birth_weight: number | null; weight_log: LoggedWeight[] | null; complication_type?: string | null }; series: WeightPoint[]; color: string; birthDate?: string | null }) {
  const label = (date: string, previousDate?: string) => {
    const age = kittenWeightAge(date, birthDate, previousDate);
    return `${format(parseISO(date), 'd. MMM', { locale: nb })}${age ? ` (${age})` : ''}`;
  };
  if (series.length === 0) {
    return <div className="space-y-3"><p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">Ingen vekter registrert ennå</p><KittenWeighings kittenId={kitten.id} litterId={kitten.litter_id} name={kitten.name || "Kattunge"} birthDate={birthDate} /></div>;
  }
  const first = series[0];
  const last = series[series.length - 1];
  const readings = analyseKittenWeighings(kitten, birthDate);
  const latest = readings[readings.length - 1];
  const showFlags = !isDeadKitten(kitten);
  const dailyLabel = (w: AnalysedWeighing) => (w.daily?.basis === 'day' ? 'Fra dagen før' : 'Over ca. 24 timer');
  return (
    <div className="space-y-3">
      <KittenWeighings kittenId={kitten.id} litterId={kitten.litter_id} name={kitten.name || "Kattunge"} birthDate={birthDate} />
      <dl className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-md bg-muted/40 p-2">
          <dt className="text-xs text-muted-foreground">Første</dt>
          <dd className="font-semibold">{first.weight} g</dd>
        </div>
        <div className="rounded-md bg-muted/40 p-2">
          <dt className="text-xs text-muted-foreground">Siste ({format(parseISO(last.date), 'd. MMM', { locale: nb })}{last.time ? ` kl. ${last.time}` : ''})<span className="block">{kittenWeightAge(last.date, birthDate)}</span></dt>
          <dd className="font-semibold">{last.weight} g</dd>
        </div>
        <div className="rounded-md bg-muted/40 p-2">
          <dt className="text-xs text-muted-foreground">Økning</dt>
          <dd className="font-semibold">{last.weight - first.weight >= 0 ? '+' : ''}{last.weight - first.weight} g</dd>
        </div>
      </dl>
      {latest?.sincePrevious && (
        <dl className="grid grid-cols-2 gap-2 text-center">
          <div className="rounded-md bg-muted/40 p-2">
            <dt className="text-xs text-muted-foreground">Siden forrige veiing</dt>
            <dd className="font-semibold">{formatWeightChange(latest.sincePrevious)}</dd>
            <dd className="text-xs text-muted-foreground">{formatWeighingInterval(latest.sincePrevious, latest.date)}</dd>
          </div>
          <div className="rounded-md bg-muted/40 p-2">
            <dt className="text-xs text-muted-foreground">{dailyLabel(latest)}</dt>
            <dd className="font-semibold">{latest.daily ? formatWeightChange(latest.daily) : '–'}</dd>
            <dd className="text-xs text-muted-foreground">{latest.daily ? formatWeighingInterval(latest.daily, latest.date) : 'Ingen sammenlignbar veiing dagen før'}</dd>
          </div>
        </dl>
      )}
      {series.length > 1 && (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="date" height={48} tick={({ x, y, payload }) => {
                const date = String(payload.value);
                const age = kittenWeightAge(date, birthDate, series[series.findIndex(point => point.date === date) - 1]?.date);
                return <text x={x} y={y} textAnchor="middle" fill="currentColor"><tspan x={x} dy="16">{format(parseISO(date), 'd. MMM', { locale: nb })}</tspan>{age && <tspan x={x} dy="14">{age}</tspan>}</text>;
              }} className="text-xs" />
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
            <li key={`${reading.date}-${index}`} className="py-2">
              <div className="flex flex-wrap justify-between gap-2">
                <span>
                  <span className="block">{format(parseISO(reading.date), 'd. MMM', { locale: nb })}{reading.time ? ` kl. ${reading.time}` : ''}{reading.birth ? ' · Fødselsvekt' : ''}</span>
                  {kittenWeightAge(reading.date, birthDate, readings[index - 1]?.date) && <span className="block text-xs text-muted-foreground">{kittenWeightAge(reading.date, birthDate, readings[index - 1]?.date)}</span>}
                </span>
                <strong>{reading.weight} g</strong>
              </div>
              {reading.sincePrevious && <p className="text-xs text-muted-foreground">Siden forrige: {formatWeightChange(reading.sincePrevious)} · {formatWeighingInterval(reading.sincePrevious, reading.date)}</p>}
              {reading.daily && <p className="text-xs text-muted-foreground">{dailyLabel(reading)}: {formatWeightChange(reading.daily)} · {formatWeighingInterval(reading.daily, reading.date)}</p>}
              {showFlags && [reading.dropAlert, reading.dailyAlert].map(alert => alert && (
                <p key={alert.kind} className={alert.level === 'red' ? 'text-xs font-medium text-destructive' : 'text-xs font-medium'}>{alert.title}</p>
              ))}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
