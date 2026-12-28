import { useState } from 'react';
import { useWeightContexts, useSaveWeightRules } from '@/hooks/useWeightSettings';
import { DEFAULT_GAIN_RULES, normalizeGainRules, resolvedWeightSettings, type AgeGainRules } from '@/lib/weightSettings';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

export function WeightRulesDialog({scope,id,litterId}:{scope:'litter'|'kitten';id:string;litterId:string}) {
 const [open,setOpen]=useState(false);const [draft,setDraft]=useState<AgeGainRules|null>(null);
 const contexts=useWeightContexts([litterId]);const ctx=contexts.data?.[litterId];const save=useSaveWeightRules();
 const own=scope==='kitten'?ctx?.kittenRules?.[id]:ctx?.litterRules;
 const inherited=scope==='kitten'?ctx?.litterRules:null;
 const rules=draft??own??inherited??DEFAULT_GAIN_RULES;
 const source=scope==='kitten'?resolvedWeightSettings(ctx,id).source:own?'kullet':'aldersstandard';
 const title=scope==='kitten'?'Vektgrenser for kattungen':'Vektgrenser for kullet';
 function store(value:AgeGainRules|null) {
  if(value&&!normalizeGainRules(value)){toast.error('Aktive grenser må være positive: maks 2000 gram og 100 prosent.');return;}
  save.mutate({scope,id,rules:value},{onSuccess:()=>{setDraft(null);setOpen(false);}});
 }
 return <Dialog open={open} onOpenChange={v=>{setOpen(v);setDraft(null);}}><DialogTrigger asChild><Button variant="outline">{title}</Button></DialogTrigger>
 <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl"><DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>Aktive innstillinger: {source==='aldersstandard'?'BreedingBoards aldersstandard':source==='kullet'?'kullets egne grenser':'kattungens egne grenser'}. Vektnedgang og nulløkning varsles også når begge økningsgrenser er slått av.</DialogDescription></DialogHeader>
 {contexts.isLoading?<p>Henter vektgrenser …</p>:contexts.isError?<p>Kunne ikke hente vektgrenser. <Button onClick={()=>contexts.refetch()}>Prøv igjen</Button></p>:<>
 {(['newborn','young','older'] as const).map((band,i)=>{
  const r=rules[band];const prefix=`${scope}-${id}-${band}`;
  const change=(fields:Partial<typeof r>)=>setDraft({...rules,[band]:{...r,...fields}});
  return <fieldset key={band} className="min-w-0 rounded-md border p-3 space-y-2"><legend className="px-1 text-sm font-medium">{['Første syv levedøgn','Fra dag 8 til før fire uker','Fra fire uker (ukentlig økning)'][i]}</legend>
   <div className="grid gap-3 sm:grid-cols-2">
    <div><label className="flex items-center gap-2 min-h-11"><Checkbox checked={r.useGrams} onCheckedChange={v=>change({useGrams:!!v})}/>Bruk gram</label><Label htmlFor={`${prefix}-grams`}>Minste økning i gram {i===2?'per uke':'per døgn'}</Label><Input id={`${prefix}-grams`} type="number" min="0" max="2000" step="0.1" value={r.grams} onChange={e=>change({grams:Number(e.target.value)})}/></div>
    <div><label className="flex items-center gap-2 min-h-11"><Checkbox checked={r.usePercent} onCheckedChange={v=>change({usePercent:!!v})}/>Bruk prosent</label><Label htmlFor={`${prefix}-percent`}>Minste økning i prosent {i===2?'per uke':'per døgn'}</Label><Input id={`${prefix}-percent`} type="number" min="0" max="100" step="0.1" value={r.percent} onChange={e=>change({percent:Number(e.target.value)})}/></div>
   </div>
   {r.useGrams&&r.usePercent&&<div className="space-y-1"><Label htmlFor={`${prefix}-operator`}>Når begge grenser er aktive</Label><Select value={r.operator} onValueChange={v=>change({operator:v as 'and'|'or'})}><SelectTrigger id={`${prefix}-operator`}><SelectValue/></SelectTrigger><SelectContent><SelectItem value="and">OG – under begge grensene</SelectItem><SelectItem value="or">ELLER – under minst én grense</SelectItem></SelectContent></Select></div>}
  </fieldset>;
 })}
 <div className="space-y-2 text-xs text-muted-foreground">
  <p>Velg «Bruk gram» eller «Bruk prosent», og skriv inn den minste vektøkningen du ønsker. De valgte grensene brukes til å varsle om for liten vektøkning på Oversikt.</p>
  <p>Hvis du bruker både gram og prosent, vises et ekstra valg for når varselet skal komme: når økningen er under begge grensene, eller når den er under minst én av dem.</p>
  <p>Fra kattungen er fire uker, sammenlignes vekten med en tidligere veiing omtrent én uke tilbake.</p>
  <p>Grensene er kun veiledende. De er ikke kontrollert og godkjent av veterinær.</p>
 </div>
 <div className="flex flex-wrap gap-2"><Button disabled={save.isPending} onClick={()=>store(rules)}>Lagre vektgrenser</Button><Button variant="outline" disabled={save.isPending} onClick={()=>store(null)}>{scope==='kitten'?'Arv fra kull / standard':'Gjenopprett aldersstandard'}</Button><Button variant="outline" disabled={save.isPending} onClick={()=>setDraft(structuredClone(DEFAULT_GAIN_RULES))}>Bruk standardgrenser</Button></div>
 </>}
 </DialogContent></Dialog>;
}