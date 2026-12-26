import { useState, useSyncExternalStore } from 'react';
import { currentRetention, finishRetention, subscribeRetention, type RetentionCat, type RetentionSource } from '@/lib/retainedKittenDecision';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
const fields = [['name','Navn'],['birthDate','Fødselsdato'],['gender','Kjønn'],['color','Farge'],['emsCode','EMS-kode']] as const;
function catSource(c: RetentionCat): RetentionSource { return { name:c.name, birthDate:c.date_of_birth, gender:c.gender, color:c.color, emsCode:c.ems_code }; }
const display = (key: string, value: string | null) => !value ? 'Ikke registrert' : key === 'gender' ? value === 'female' ? 'Hunn' : 'Hann' : key === 'birthDate' ? value.split('-').reverse().join('.') : value;
function Decision({ source, cats }: { source: RetentionSource; cats: RetentionCat[] }) {
  const [catId, setCatId] = useState(cats[0].id);
  const [choices, setChoices] = useState<Record<string,string>>({});
  const selected = cats.find(c=>c.id===catId)!;
  const existing = catSource(selected);
  const conflicts = fields.filter(([key])=> source[key] !== existing[key] && !!source[key] && !!existing[key]);
  return <>
    {cats.length > 1 && <div className="space-y-2"><Label htmlFor="retention-cat">Mulig eksisterende katt</Label><Select value={catId} onValueChange={id=>{setCatId(id);setChoices({});}}><SelectTrigger id="retention-cat"><SelectValue /></SelectTrigger><SelectContent>{cats.map(c=><SelectItem value={c.id} key={c.id}>{c.name} · {display('birthDate',c.date_of_birth)}</SelectItem>)}</SelectContent></Select></div>}
    <div className="grid grid-cols-2 gap-3 text-sm">
      {[['Kattungen',source],['Eksisterende katt',existing]].map(([title,record])=><section key={title as string} className="rounded-lg border p-3 min-w-0"><h3 className="font-semibold mb-3">{title as string}</h3><dl className="space-y-2">{fields.map(([key,label])=><div key={key}><dt className="text-muted-foreground">{label}</dt><dd className="break-words font-medium">{display(key,(record as RetentionSource)[key])}</dd></div>)}</dl></section>)}
    </div>
    {conflicts.length > 0 && <fieldset className="space-y-3"><legend className="font-medium mb-2">Avklar ulike opplysninger</legend>{conflicts.map(([key,label])=><div key={key} className="space-y-1"><Label htmlFor={`retention-${key}`}>{label} som skal vises på katten</Label><Select value={choices[key] ?? ''} onValueChange={v=>setChoices({...choices,[key]:v})}><SelectTrigger id={`retention-${key}`}><SelectValue placeholder="Velg opplysning" /></SelectTrigger><SelectContent><SelectItem value="existing">Eksisterende: {display(key,existing[key])}</SelectItem><SelectItem value="kitten">Kattungen: {display(key,source[key])}</SelectItem></SelectContent></Select></div>)}</fieldset>}
    <p className="text-sm text-muted-foreground">Vekter, bilder, helsedokumenter, økonomi og stamtavle beholdes der de er registrert. Kattungehistorikken blir tilgjengelig fra katten. Ingen registrering slettes. Manglende opplysninger på katten kan fylles fra kattungen.</p>
    <DialogFooter className="flex-wrap gap-2">
      <Button variant="outline" onClick={()=>finishRetention(null)}>Avbryt</Button>
      <Button variant="outline" onClick={()=>finishRetention({action:'new'})}>Opprett som ny katt</Button>
      <Button disabled={conflicts.some(([key])=>!choices[key])} onClick={()=>finishRetention({action:'link',catId,updatedAt:selected.updated_at,useKitten:Object.fromEntries(fields.map(([key])=>[key, choices[key]==='kitten' || (!existing[key] && !!source[key])]))})}>Koble til eksisterende katt</Button>
    </DialogFooter>
  </>;
}
export function RetainedKittenDialog() {
  const request = useSyncExternalStore(subscribeRetention,currentRetention,currentRetention);
  return <Dialog open={!!request} onOpenChange={open=>{if(!open)finishRetention(null);}}><DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>Mulig duplikat under Mine katter</DialogTitle><DialogDescription>Denne katten ser ut til å være registrert under Mine katter fra før. Ønsker du å koble sammen registreringene?</DialogDescription></DialogHeader>{request && <Decision key={request.source.name+request.cats.map(c=>c.id).join()} source={request.source} cats={request.cats} />}</DialogContent></Dialog>;
}