import { useWeightAlertHistory } from '@/hooks/useWeightAlertHistory';
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogTrigger,DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { WeightAlertList } from './WeightAlertList';
import type { WeightAlert } from '@/lib/kittenWeightAnalysis';
export function WeightAlertHistory({names}:{names:Record<string,string>}) {
 const history=useWeightAlertHistory();
 return <Dialog><DialogTrigger asChild><Button variant="outline" size="sm" className="min-h-11">Historikk for vektvarsler</Button></DialogTrigger><DialogContent className="max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>Historikk for vektvarsler</DialogTitle><DialogDescription>De 50 nyeste varselregistreringene. Historikken oppdateres når Oversikt vurderer vektene; varsler som ikke lenger gjelder, bevares. «Merk som sett» sletter ikke historikken.</DialogDescription></DialogHeader>
 {history.isLoading?<p>Henter historikk …</p>:history.isError?<p>Kunne ikke hente historikken. <Button onClick={()=>history.refetch()}>Prøv igjen</Button></p>:!history.data?.length?<p>Ingen vektvarsler er registrert i historikken ennå.</p>:<ul className="space-y-3">{history.data.map(row=><li key={row.id} className="rounded-md border p-3"><p className="font-medium">{names[row.kitten_id]??'Kattunge'}</p><p className="text-xs text-muted-foreground">{new Date(row.first_seen_at).toLocaleString('nb-NO')} · {row.resolved_at?'Ikke lenger aktivt':'Oppfylte kriteriene ved siste vurdering'}</p><WeightAlertList alerts={row.alerts as unknown as WeightAlert[]}/></li>)}</ul>}
 </DialogContent></Dialog>;
}