import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ChevronRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { overviewWeightWarnings, type WeightWarningKitten } from '@/lib/kittenOverviewWeight';
import { cn } from '@/lib/utils';
import { WeightAlertList } from '@/components/kittens/WeightAlertList';
import { useAuth } from '@/hooks/useAuth';
import { useWeightContexts } from '@/hooks/useWeightSettings';
import { Button } from '@/components/ui/button';
import { useSeenWeightAlerts } from '@/hooks/useSeenWeightAlerts';
import { unseenWeightWarnings, weightAlertSignature } from '@/lib/weightAlertAcknowledgement';
import { useRecordWeightAlertHistory } from '@/hooks/useWeightAlertHistory';
import { WeightAlertHistory } from '@/components/kittens/WeightAlertHistory';

interface Props { litters: { id: string; name: string; birthDate?: string | null }[] }

/** On the overview: kittens in active litters with a weight warning; each line opens that kitten. */
export function WeightWarningNotice({ litters }: Props) {
  const {user}=useAuth();
  const ids = litters.map((l) => l.id).sort();
  const kittenQuery = useQuery({
    queryKey: ['kittens', 'weight-warnings', user?.id, ids],
    enabled: !!user && ids.length > 0,
    queryFn: async () => {
      const rows: WeightWarningKitten[]=[];let offset=0;
      for (;;) {
        const {data,error,count}=await supabase.from('kittens')
          .select('id, user_id, litter_id, name, color_code, birth_weight, weight_log, complication_type',{count:'exact'})
          .in('litter_id',ids).order('created_at').order('id').range(offset,offset+199);
        if(error)throw error;
        rows.push(...data as unknown as WeightWarningKitten[]);offset+=data.length;
        if(!data.length || (count!==null && offset>=count))return rows;
      }
    },
  });
  const kittens=kittenQuery.data??[];
  const contexts = useWeightContexts(ids);
  const warnings = overviewWeightWarnings(kittens, litters, new Date(), contexts.data);
  const seen = useSeenWeightAlerts(warnings.map(w => w.kittenId));
  const visible = unseenWeightWarnings(warnings, seen.data ?? []);
  const historyError=useRecordWeightAlertHistory(kittens.filter(k=>(k as WeightWarningKitten&{user_id:string}).user_id===user?.id).map(k=>({kittenId:k.id,alerts:warnings.find(w=>w.kittenId===k.id)?.alerts??[]})),!!kittenQuery.data&&!kittenQuery.isFetching&&!!contexts.data&&!contexts.isFetching&&!contexts.isError);
  const history=<div className="space-y-2"><WeightAlertHistory names={Object.fromEntries(kittens.map(k=>[k.id,k.name??'Kattunge']))}/>{historyError&&<p className="text-sm text-destructive">Varselet vises, men kunne ikke lagres i historikken. Last Oversikt på nytt for å prøve igjen.</p>}</div>;
  if (warnings.length === 0 || (!seen.isLoading && !seen.isError && visible.length === 0)) return history;
  const acknowledge = (rows: typeof warnings) => seen.markSeen.mutate(rows.map(w => ({ kitten_id: w.kittenId, signature: weightAlertSignature(w.alerts) })));

  return (
    <section className="rounded-lg border border-destructive/40 bg-destructive/5 p-4" aria-label="Vektvarsel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold"><AlertTriangle className="h-5 w-5 text-destructive" />Vektvarsel</h2>
        <Button variant="outline" size="sm" className="min-h-11" disabled={seen.isLoading || seen.isError || contexts.isLoading || contexts.isError || seen.markSeen.isPending} onClick={() => acknowledge(visible)}>Merk alle vektvarsler som sett</Button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">«Merk som sett» skjuler disse varslene her. Vektdata og historikk beholdes. Nye veiinger kan gi nye varsler.</p>
      {contexts.isError && <p className="text-sm text-destructive">Kunne ikke hente vektgrensene. <Button variant="link" onClick={() => contexts.refetch()}>Prøv igjen</Button></p>}
      {history}
      {seen.isError && <p className="text-sm text-destructive">Kunne ikke hente sette varsler. <Button variant="link" onClick={() => seen.refetch()}>Prøv igjen</Button></p>}
      <ul className="mt-2 divide-y divide-border">
        {visible.map((w) => (
          <li key={w.kittenId}>
            <Link to={w.link} className="flex min-h-12 items-center gap-2 py-2 hover:underline">
              <span className="min-w-0 flex-1 text-sm">
                <span className={cn('block break-words font-semibold', w.level === 'red' && 'text-destructive')}>{w.name} (kull {w.litterName})</span>
                <span className="block text-xs text-muted-foreground">Aktive grenser: {w.settingsSource==='aldersstandard'?'BreedingBoards aldersstandard':w.settingsSource==='kullet'?'arvet fra kullet':'individuelle for kattungen'}</span>
                <WeightAlertList alerts={w.alerts} />
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Link>
            <Button variant="outline" size="sm" className="mb-2 min-h-11" aria-label={`Merk vektvarsler for ${w.name} som sett`} disabled={seen.isLoading || seen.isError || contexts.isLoading || contexts.isError || seen.markSeen.isPending} onClick={() => acknowledge([w])}>Merk som sett</Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
