import { countsAsBorn, parseReproduction } from '@/lib/reproduction';
import { parseBirthLog } from '@/lib/birthLog';
import { kittenWeightMilestones } from '@/lib/kittenWeightMetrics';
import type { LoggedWeight } from '@/lib/weightNote';
import { isDeadKitten, kittenCounts } from '@/lib/kittenCounts';
import { KittenCountLabel } from '@/components/litters/KittenCountLabel';
import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { COMPLICATION_CONFIG } from '@/components/litters/KittenComplicationTag';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const days = (a: string, b: string) =>
  Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
const avg = (n: number[]) => (n.length ? n.reduce((s, x) => s + x, 0) / n.length : null);
const fmt = (n: number | null, d = 1) => (n == null ? '–' : n.toFixed(d).replace('.', ','));

export default function LitterStats() {
  const [complicationScope, setComplicationScope] = useState<string | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ['litter-stats'],
    queryFn: async () => {
      const [l, k, c] = await Promise.all([
        supabase.from('litters').select('id,name,notes,mother_id,birth_date,mating_date,mating_date_from,mating_date_to,kitten_count,birth_log,reproduction'),
        (async () => {
          const rows = []; let offset=0;
          for (;;) {
            const result=await supabase.from('kittens').select('id,name,litter_id,gender,complication_type,complication_notes,birth_weight,weight_log',{count:'exact'}).order('id').range(offset,offset+199);
            if(result.error)return {...result,data:rows};
            rows.push(...result.data);offset+=result.data.length;
            if(!result.data.length || (result.count!==null && offset>=result.count)) return {...result,data:rows};
          }
        })(),
        supabase.from('cats').select('id,name'),
      ]);
      if (l.error) throw l.error;
      if (k.error) throw k.error;
      if (c.error) throw c.error;
      return { litters: l.data, kittens: k.data, cats: c.data };
    },
  });

  if (isLoading || !data) {
    return <div className="flex justify-center h-64 items-center"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  }

  const born = data.litters.filter(l => countsAsBorn(l.reproduction, l.birth_date, l.kitten_count, data.kittens.filter(k => k.litter_id === l.id).length, true));
  const histories = data.litters.filter(l => parseReproduction(l.reproduction));
  const kittensOf = (id: string) => data.kittens.filter(k => k.litter_id === id);
  const countsOf = (l: typeof born[number]) => kittenCounts(kittensOf(l.id).length || l.kitten_count || 0, kittensOf(l.id).filter(isDeadKitten).length);
  const sizeOf = (l: typeof born[number]) => countsOf(l).living;
  const gestation = (l: typeof born[number]) => {
    const m = l.mating_date || l.mating_date_from;
    return m && l.birth_date ? days(m, l.birth_date) : null;
  };
  const isComp = (t: string | null) => !!t && t !== 'none';

  const sizes = born.map(sizeOf);
  const gests = born.map(gestation).filter((n): n is number => n != null && n > 50 && n < 75);
  const allKittens = born.flatMap(l => kittensOf(l.id));
  const livingKittens = allKittens.filter(k => !isDeadKitten(k));
  const deadCount = allKittens.filter(isDeadKitten).length;
  const livingCount = sizes.reduce((sum, n) => sum + n, 0);
  const comps = allKittens.filter(k => isComp(k.complication_type));
  const weights = allKittens.map(k => k.birth_weight).filter((n): n is number => !!n);

  const gestHist = Object.entries(gests.reduce<Record<number, number>>((a, d) => ({ ...a, [d]: (a[d] || 0) + 1 }), {}))
    .map(([d, n]) => ({ dag: `${d}`, kull: n }));
  const byYear = Object.entries(born.filter(l => l.birth_date).reduce<Record<string, number[]>>((a, l) => {
    const y = l.birth_date!.slice(0, 4); (a[y] ||= []).push(sizeOf(l)); return a;
  }, {})).sort().map(([y, s]) => ({ år: y, snitt: +(avg(s) ?? 0).toFixed(1) }));

  const motherName = (l: typeof born[number]) => {
    const cat = data.cats.find(c => c.id === l.mother_id);
    if (cat) return cat.name;
    const m = l.notes?.match(/Foreldre:\s*([^+]+)\+/);
    return m ? m[1].trim() : null;
  };
  const groups = born.reduce<Record<string, typeof born>>((a, l) => {
    const n = motherName(l); if (n) (a[n] ||= []).push(l); return a;
  }, {});
  const mothers = Object.entries(groups).map(([name, ls]) => {
    const ks = ls.flatMap(l => kittensOf(l.id));
    const g = ls.map(gestation).filter((n): n is number => n != null && n > 50 && n < 75);
    return {
      name, kull: ls.length,
      catId: ls.find(l => data.cats.some(c => c.id === l.mother_id))?.mother_id,
      litters: ls,
      snitt: avg(ls.map(sizeOf)),
      living: ls.reduce((sum, l) => sum + sizeOf(l), 0),
      dead: ks.filter(isDeadKitten).length,
      dag: g.length ? `${Math.min(...g)}–${Math.max(...g)}` : '–',
      komp: ks.filter(k => isComp(k.complication_type)).length, total: ks.length,
    };
  }).sort((a, b) => b.kull - a.kull);
  const scopedComplications = complicationScope === 'all' ? comps : comps.filter(k =>
    groups[complicationScope ?? '']?.some(l => l.id === k.litter_id));

  const Stat = ({ label, value }: { label: string; value: ReactNode }) => (
    <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="text-2xl font-semibold">{value}</p></CardContent></Card>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild><Link to="/litters"><ArrowLeft className="h-4 w-4" /></Link></Button>
        <h1 className="page-title">Kullstatistikk</h1>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="Fødte kull" value={`${born.length}`} />
        <Stat label="Kattunger" value={<KittenCountLabel total={livingCount + deadCount} dead={deadCount} />} />
        <Stat label="Snitt kattunger/kull" value={`${fmt(avg(sizes))}${deadCount ? ` (${fmt(deadCount / born.length)} døde/kull)` : ''}`} />
        <Stat label="Snitt drektighet (dager)" value={fmt(avg(gests))} />
        <button type="button" onClick={() => setComplicationScope('all')} className="text-left rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Vis alle komplikasjoner">
          <Stat label="Kattunger døde/komplikasjoner" value={allKittens.length ? `${Math.round(comps.length / allKittens.length * 100)} %` : '–'} />
        </button>
        <Stat label="Hanner / hunner" value={`${livingKittens.filter(k => k.gender === 'male').length} / ${livingKittens.filter(k => k.gender === 'female').length}`} />
        <Stat label="Snitt fødselsvekt" value={weights.length ? `${Math.round(avg(weights)!)} g` : '–'} />
      </div>
      <Card><CardHeader><CardTitle className="text-base">Paringer og drektigheter</CardTitle></CardHeader><CardContent>
        <p className="text-sm text-muted-foreground mb-3">Registrerte utfall fra kullskjemaet, også historiske. Kull uten fødte kattunger teller ikke under Fødte kull.</p>
        <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">{[
          ['Registrerte drektighetsforløp', histories.length],
          ['Drektighet bekreftet', histories.filter(l => parseReproduction(l.reproduction)?.confirmed).length],
          ['Ikke drektig', histories.filter(l => parseReproduction(l.reproduction)?.outcome === 'not_pregnant').length],
          ['Spontanabort – hele kullet', histories.filter(l => parseReproduction(l.reproduction)?.outcome === 'miscarriage_all').length],
          ['Spontanabort – deler av kullet', histories.filter(l => parseReproduction(l.reproduction)?.partialMiscarriage).length],
          ['Ukjent utfall', histories.filter(l => parseReproduction(l.reproduction)?.outcome === 'unknown').length],
        ].map(([label,value]) => <div key={label}><dt className="text-muted-foreground">{label}</dt><dd className="font-semibold">{value}</dd></div>)}</dl>
      </CardContent></Card>
      <Card><CardHeader><CardTitle className="text-base">Vektmilepæler</CardTitle></CardHeader><CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">Dato og alder ved første registrerte veiing som nådde hver milepæl. Manglende veiedager fylles ikke inn.</p>
        {born.map(l=>{const milestones=kittensOf(l.id).flatMap(k=>kittenWeightMilestones({...k,weight_log:k.weight_log as unknown as LoggedWeight[]},l.birth_date,parseBirthLog(l.birth_log).kittens.find(e=>e.kittenId===k.id)?.bornAt).map(m=>({k,m})));return milestones.length>0?<div key={l.id}><Link to={`/litters/${l.id}/kittens`} className="font-medium text-primary underline">Kull {l.name}</Link><ul className="mt-1 space-y-1 text-sm">{milestones.map(({k,m})=><li key={`${k.id}-${m.label}`}><Link to={`/litters/${l.id}/kittens?kitten=${k.id}`} className="text-primary underline">{k.name||'Kattunge'}</Link> · {m.label} · {m.weighing.date.split('-').reverse().join('.')}{m.ageDays===null?'':` · ${m.ageDays} døgn`}</li>)}</ul></div>:null;})}
        {!born.some(l=>kittensOf(l.id).some(k=>kittenWeightMilestones({...k,weight_log:k.weight_log as unknown as LoggedWeight[]},l.birth_date,parseBirthLog(l.birth_log).kittens.find(e=>e.kittenId===k.id)?.bornAt).length>0))&&<p className="text-sm text-muted-foreground">Ingen vektmilepæler registrert ennå.</p>}
      </CardContent></Card>
      {gestHist.length > 0 && (
        <Card><CardHeader><CardTitle className="text-base">Fødselsdag i drektigheten</CardTitle></CardHeader>
          <CardContent className="h-56"><ResponsiveContainer><BarChart data={gestHist}><XAxis dataKey="dag" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="kull" fill="hsl(var(--primary))" radius={4} /></BarChart></ResponsiveContainer></CardContent></Card>
      )}
      {byYear.length > 0 && (
        <Card><CardHeader><CardTitle className="text-base">Snitt kullstørrelse per år</CardTitle></CardHeader>
          <CardContent className="h-56"><ResponsiveContainer><BarChart data={byYear}><XAxis dataKey="år" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="snitt" fill="hsl(var(--accent))" radius={4} /></BarChart></ResponsiveContainer></CardContent></Card>
      )}
      <Card><CardHeader><CardTitle className="text-base">Per mor</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {mothers.length === 0 && <p className="text-sm text-muted-foreground">Ingen fødte kull med registrert mor ennå.</p>}
          {mothers.map(m => (
            <div key={m.name} className="overflow-hidden rounded-lg border border-border text-sm">
              <div className="bg-muted/40 px-4 py-3">
                <p className="mb-1 text-xs text-muted-foreground">Mor</p>
                <h3 className="break-words text-lg font-semibold leading-snug">
                  {m.catId ? (
                    <Link to={`/cats/${m.catId}`} className="text-primary underline underline-offset-4 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{m.name}</Link>
                  ) : m.name}
                </h3>
              </div>
              <div className="space-y-3 p-4">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
                  <div><dt className="text-xs text-muted-foreground">Fødte kull</dt><dd className="font-medium">{m.kull}</dd></div>
                  <div><dt className="text-xs text-muted-foreground">Kattunger</dt><dd className="font-medium"><KittenCountLabel total={m.living + m.dead} dead={m.dead} /></dd></div>
                  <div><dt className="text-xs text-muted-foreground">Snitt kattunger/kull</dt><dd className="font-medium">{fmt(m.snitt)}</dd></div>
                  <div><dt className="text-xs text-muted-foreground">Drektighet (dager)</dt><dd className="font-medium">{m.dag}</dd></div>
                </dl>
                <button type="button" onClick={() => setComplicationScope(m.name)} className="min-h-11 text-primary underline underline-offset-4 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={`Vis komplikasjoner etter ${m.name}`}>
                  {m.komp}/{m.total} komplikasjoner
                </button>
              <ul className="grid gap-1 border-t border-border pt-2" aria-label={`Kull etter ${m.name}`}>
                {m.litters.map(l => (
                  <li key={l.id}>
                    <Link to={`/litters/${l.id}`} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      Kull {l.name || 'uten navn'} · <KittenCountLabel total={countsOf(l).living + countsOf(l).dead} dead={countsOf(l).dead} noun="kattunger" />
                    </Link>
                  </li>
                ))}
              </ul>
              </div>
            </div>
          ))}
        </CardContent></Card>
      <Dialog open={complicationScope !== null} onOpenChange={open => { if (!open) setComplicationScope(null); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Komplikasjoner</DialogTitle>
            <DialogDescription>{complicationScope === 'all' ? 'Alle fødte kull' : complicationScope}. Trykk på kattungen eller kullet for å åpne det.</DialogDescription>
          </DialogHeader>
          {scopedComplications.length === 0 && <p className="text-sm text-muted-foreground">Ingen komplikasjoner registrert.</p>}
          <ul className="space-y-3" aria-label="Kattunger med komplikasjoner">
            {scopedComplications.map(k => {
              const litter = born.find(l => l.id === k.litter_id);
              return (
                <li key={k.id} className="rounded-lg border border-border p-3 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/litters/${k.litter_id}/kittens?kitten=${k.id}`} className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4">{k.name || 'Navnløs kattunge'}</Link>
                    <Badge variant="secondary">{COMPLICATION_CONFIG[k.complication_type]?.label || (k.complication_type === 'died' ? 'Død' : 'Komplikasjoner')}</Badge>
                  </div>
                  <Link to={`/litters/${k.litter_id}`} className="inline-flex min-h-11 items-center text-sm text-primary underline underline-offset-4">Kull {litter?.name || 'uten navn'}</Link>
                  <p className="text-sm whitespace-pre-wrap break-words">{k.complication_notes || 'Ingen beskrivelse registrert.'}</p>
                </li>
              );
            })}
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  );
}
