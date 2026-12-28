import { Link } from 'react-router-dom';
import { Card,CardContent,CardHeader,CardTitle,CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { useWeightPreferences } from '@/hooks/useWeightSettings';
import { DEFAULT_WEIGHT_SETTINGS, type WeightSettings } from '@/lib/weightSettings';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
export function WeightSettingsCard(){
 const preferences=useWeightPreferences();const [draft,setDraft]=useState<WeightSettings|null>(null);const settings=draft??preferences.data??DEFAULT_WEIGHT_SETTINGS;
 return <Card><CardHeader><CardTitle>Vektvarsler for kattunger</CardTitle><CardDescription>Kattungens egne grenser brukes først, deretter kullets grenser og til slutt BreedingBoards aldersstandard.</CardDescription></CardHeader><CardContent className="space-y-3 text-sm">
 <p>Første leveuke: 5 % per døgn. Fra dag 8 til før fire uker: 8 gram per døgn. Fra fire uker vises ukesutvikling; standarden varsler bare ved stopp eller nedgang.</p>
 <p>Åpne Kull → Kattunger → Vektgrenser for kullet, eller velg en kattunge og åpne Vektgrenser for kattungen. Tidligere felles grenser er bevart, men brukes ikke lenger.</p>
 <p className="text-xs text-muted-foreground">Vektnedgang og manglende økning vurderes uavhengig av egne økningsgrenser. Varsler vises bare på Oversikt. Grensene er veiledende og må kvalitetssikres av veterinær før kommersiell lansering.</p>
 <Button asChild variant="outline"><Link to="/litters">Åpne Kull</Link></Button>
 <div className="grid gap-3 sm:grid-cols-2">{([['criticalLossPercent','Kritisk vekttap fra (%)'],['siblingLowerPercent','Lavere snitt enn kullsøsknene (%)'],['reminderHours','Påminnelse etter antall timer uten veiing']] as const).map(([key,label])=><div key={key}><Label htmlFor={`weight-${key}`}>{label}</Label><Input id={`weight-${key}`} type="number" min="0.1" max={key==='reminderHours'?168:100} step="0.1" value={settings[key]} onChange={e=>setDraft({...settings,[key]:Number(e.target.value)})}/></div>)}</div>
 <label className="flex min-h-11 items-center gap-2"><Checkbox checked={settings.reminders} onCheckedChange={v=>setDraft({...settings,reminders:!!v})}/>Vis påminnelse om manglende veiing på Oversikt</label>
 {preferences.isError&&<p>Kunne ikke hente innstillingene. <Button onClick={()=>preferences.refetch()}>Prøv igjen</Button></p>}
 <Button disabled={preferences.isLoading||preferences.isError||preferences.save.isPending||!draft||(['criticalLossPercent','siblingLowerPercent','reminderHours'] as const).some(k=>!Number.isFinite(settings[k])||settings[k]<=0||settings[k]>(k==='reminderHours'?168:100))} onClick={()=>preferences.save.mutate(settings,{onSuccess:()=>setDraft(null)})}>Lagre oppfølgingsvalg</Button>
 </CardContent></Card>;
}
