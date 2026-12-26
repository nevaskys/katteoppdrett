import { useState } from 'react';
import { useWeightPreferences } from '@/hooks/useWeightSettings';
import { DEFAULT_WEIGHT_SETTINGS, type WeightSettings } from '@/lib/weightSettings';
import { Card,CardContent,CardHeader,CardTitle,CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
const fields: [Exclude<keyof WeightSettings,'reminders'>,string][]=[['normalPercent','0–7 døgn: normal økning fra (%)'],['followPercent','0–7 døgn: følg med fra (%)'],['normalGrams','8–28 døgn: normal økning fra (g)'],['followGrams','8–28 døgn: følg med fra (g)'],['criticalLossPercent','Kritisk vekttap fra (%)'],['siblingLowerPercent','Lavere snitt enn kullsøsknene (%)'],['reminderHours','Påminnelse etter antall timer uten veiing']];
export function WeightSettingsCard(){
 const preferences=useWeightPreferences();const [draft,setDraft]=useState<WeightSettings|null>(null);const settings=draft??preferences.data??DEFAULT_WEIGHT_SETTINGS;
 function save(){
  if(settings.followPercent>=settings.normalPercent||settings.followGrams>=settings.normalGrams||fields.some(([key])=>!Number.isFinite(settings[key])||settings[key]<=0||settings[key]>(key==='reminderHours'?168:100))){toast.error('Bruk positive grenser. «Følg med» må være lavere enn «normal».');return;}
  preferences.save.mutate(settings,{onSuccess:()=>setDraft(null)});
 }
 return <Card><CardHeader><CardTitle>Vektvarsler for kattunger</CardTitle><CardDescription>Felles for alle dine kull. Veiledende grenser fra bestillingen din – ikke kvalitetssikret av veterinær.</CardDescription></CardHeader><CardContent className="space-y-4">
 {preferences.isError?<p>Kunne ikke hente vektgrensene. <Button type="button" variant="link" onClick={()=>preferences.refetch()}>Prøv igjen</Button></p>:<>
 <div className="grid gap-3 sm:grid-cols-2">{fields.map(([key,label])=><div key={key} className="space-y-1"><Label htmlFor={`weight-${key}`}>{label}</Label><Input id={`weight-${key}`} type="number" min="0.1" max={key==='reminderHours'?168:100} step="0.1" value={settings[key]} onChange={e=>setDraft({...settings,[key]:Number(e.target.value)})}/></div>)}</div>
 <label className="flex min-h-11 items-center gap-2"><Checkbox checked={settings.reminders} onCheckedChange={v=>setDraft({...settings,reminders:!!v})}/>Vis påminnelse om manglende veiing på Oversikt</label>
 <p className="text-xs text-muted-foreground">Positiv økning under «følg med» gir oransje status. Uendret vekt eller vektnedgang gir rødt; kritisk vekttap gir eget varsel. Første levedøgn vurderes særskilt når faktisk fødselstid er registrert. Etter 28 døgn beholdes de tidligere vektvarslene. Pushvarsler er ikke tilkoblet ennå.</p>
 <div className="flex flex-wrap gap-2"><Button type="button" disabled={preferences.isLoading||preferences.save.isPending} onClick={save}>Lagre vektgrenser</Button><Button type="button" variant="outline" disabled={preferences.save.isPending} onClick={()=>setDraft({...DEFAULT_WEIGHT_SETTINGS})}>Bruk standardgrenser</Button></div></>}
 </CardContent></Card>;
}
