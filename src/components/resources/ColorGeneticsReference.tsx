import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Search, ChevronsUpDown, Check, ArrowRight, ExternalLink } from 'lucide-react';
import { NevaMasqueradeColours } from './NevaMasqueradeColours';
import { useColorReference } from '@/hooks/useColorReference';
import { REFERENCE_BREEDS, ReferenceBreed } from '@/lib/colorReferenceBreeds';
import { COLOR_ENTRIES, PATTERN_ENTRIES, GENETIC_ENTRIES, EMS_ENTRIES, EXAMPLE_ENTRIES, REFERENCE_SOURCES, REFERENCE_TABS, ReferenceEntry, SourceId } from '@/lib/colorReferenceContent';
import { matchesReference, referenceBreedOf, referenceTraitStatus, searchReferenceEntries } from '@/lib/colorReference';

function Sources({ids}: {ids:SourceId[]}) {
  return <div className="flex flex-wrap gap-x-3 gap-y-1 pt-2 text-xs text-muted-foreground">{ids.map(id=><a key={id} href={REFERENCE_SOURCES[id].url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{REFERENCE_SOURCES[id].label}</a>)}</div>;
}
const STATUS_LABELS={approved:'Godkjent egenskap', 'not-approved':'Ikke godkjent / ikke ordinær kode', preliminary:'Foreløpig godkjent',check:'Se kombinasjonen i standarden'};
function Entries({entries,search,breed,status=false,includeOtherBreeds=false}: {entries:ReferenceEntry[];search:string;breed?:ReferenceBreed;status?:boolean;includeOtherBreeds?:boolean}) {
  const visible=searchReferenceEntries(entries,search,breed,includeOtherBreeds);
  const [open,setOpen]=useState<string[]>([]);
  if(!visible.length)return <p role="status" className="py-4 text-sm text-muted-foreground">Ingen treff i denne fanen. Prøv et annet søk eller velg Alle raser.</p>;
  return <Accordion type="multiple" value={search.trim()?visible.map(e=>e.id):open} onValueChange={setOpen}>
    {visible.map(e=><AccordionItem key={e.id} value={e.id}>
      <AccordionTrigger className="text-left hover:no-underline">
        <span className="flex min-w-0 items-center gap-3 pr-2">
          {e.swatch&&<span aria-hidden="true" className="h-8 w-8 shrink-0 rounded-full border shadow-sm" style={{background:e.swatch}}/>}
          {e.code&&<Badge variant="outline" className="shrink-0 font-mono">{e.code}</Badge>}
          <span className="text-sm">{e.name}</span>
        </span>
      </AccordionTrigger>
      <AccordionContent className="space-y-2">
        {status&&breed&&e.code&&<Badge variant="outline" className="whitespace-normal text-xs">{STATUS_LABELS[referenceTraitStatus(e.code,breed)]}</Badge>}
        <p className="text-sm text-muted-foreground">{e.text}</p>
        <Sources ids={e.sources}/>
      </AccordionContent>
    </AccordionItem>)}
  </Accordion>;
}
function BreedOverview({breed,search}: {breed:ReferenceBreed;search:string}) {
  const sections=[
    ['Farger og godkjenning',`Grunnfarger i rasens standardtabell: ${breed.baseCodes.join(', ')}. Dette betyr ikke at alle kombinasjoner av farge, mønster, hvitt og øyenfarge er godkjent.`,breed.patterns],
    ['Hvite tegninger',breed.white],['Øyenfarger',breed.eyes],['Rasespesifikke genetiske egenskaper',breed.genetics],
    ['Ikke-godkjente fargevarianter',breed.excluded],['Fargeutvikling hos kattunger',breed.kittens],['Fargegrupper på utstilling',breed.groups],['EMS-koder og særregler',breed.ems],
  ];
  const [open,setOpen]=useState<string[]>(['Farger og godkjenning']);
  const visible=sections.filter(s=>matchesReference(search,...s,breed.name,breed.code,...breed.aliases));
  return <div className="space-y-3">
    <div className="rounded-lg bg-muted/50 p-4 space-y-2">
      <h4 className="font-semibold">{breed.name} <span className="font-mono text-sm text-muted-foreground">{breed.code}</span></h4>
      <Badge variant="outline">{breed.preliminary?'Foreløpig FIFe-anerkjent (2023–2027)':`FIFe-anerkjent · kategori ${breed.category}`}</Badge>
      <p className="text-xs text-muted-foreground">Kort fagoversikt. Den fullstendige rasestandarden styrer godkjente kombinasjoner og bedømmelse.</p>
      <a href={breed.standard} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-primary underline underline-offset-2">Åpne FIFes rasestandard <ExternalLink className="h-3 w-3"/></a>
      <p className="text-xs text-muted-foreground">Kildelenken er kontrollert 25.12.2026 og viser publisert utgave datert 01.01.2027. Fremtidige endringer gjelder ikke før ikrafttredelsen; se versjonsmerknaden nederst.</p>
    </div>
    {visible.length===0&&<p role="status" className="text-sm text-muted-foreground">Ingen treff i raseoversikten. Søk også i EMS-koder eller Arvelære.</p>}
    <Accordion type="multiple" value={search.trim()?visible.map(s=>s[0]):open} onValueChange={setOpen}>
      {visible.map(([title,...texts])=><AccordionItem key={title} value={title}><AccordionTrigger className="text-left text-sm">{title}</AccordionTrigger><AccordionContent className="space-y-2">{texts.map(text=><p key={text} className="text-sm text-muted-foreground">{text}</p>)}<Sources ids={['breeds','ems']}/></AccordionContent></AccordionItem>)}
    </Accordion>
    {breed.code==='NEM'&&<NevaMasqueradeColours search={search}/>}
  </div>;
}
function DilutionExample() {
  return <figure className="rounded-lg border bg-muted/30 p-4 space-y-3">
    <figcaption className="text-sm font-medium">Eksempel: to dokumenterte bærere av fortynning (D/d × D/d)</figcaption>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{['D/D','D/d','D/d','d/d'].map((v,i)=><div key={i} className="rounded-md border bg-background p-3 text-center"><span className="font-mono font-medium">{v}</span><p className="mt-1 text-xs text-muted-foreground">{v==='d/d'?'Fortynnet':v==='D/d'?'Bærer, ikke fortynnet':'Ikke bærer'}</p></div>)}</div>
    <p className="text-xs text-muted-foreground">Hver rute er en mulig kombinasjon, med 25 % sannsynlighet per kattunge. Et faktisk kull får ikke nødvendigvis én av hver.</p>
    <Sources ids={['vgl','glossary']}/>
  </figure>;
}
export function ColorGeneticsReference() {
  const [params,setParams]=useSearchParams();
  const {preferences,save}=useColorReference();
  const [menuOpen,setMenuOpen]=useState(false);
  const selected=referenceBreedOf(params.get('colourBreed')||preferences.data?.breed);
  const search=params.get('colourSearch')||'';
  const tab=REFERENCE_TABS.some(t=>t.id===params.get('colourTab'))?params.get('colourTab')!:'breeds';
  const own=preferences.data?.ownBreeds||[];
  const other=REFERENCE_BREEDS.filter(b=>!own.some(o=>o.code===b.code)).sort((a,b)=>a.name.localeCompare(b.name,'nb'));
  const update=(key:string,value:string)=>setParams(previous=>{const next=new URLSearchParams(previous);value?next.set(key,value):next.delete(key);return next;},{replace:true});
  const choose=(code:string)=>{update('colourBreed',code);setMenuOpen(false);save.mutate(code);};
  const breedItem=(b:ReferenceBreed)=><CommandItem key={b.code} value={`${b.name} ${b.code} ${b.aliases.join(' ')}`} onSelect={()=>choose(b.code)} className="min-h-11"><Check className={`mr-2 h-4 w-4 shrink-0 ${selected?.code===b.code?'opacity-100':'opacity-0'}`}/><span>{b.name} <span className="text-muted-foreground">({b.code})</span>{b.preliminary&&<span className="block text-xs text-muted-foreground">Foreløpig anerkjent</span>}</span></CommandItem>;
  return <section aria-label="Fargegenetikk oppslagsverk" className="space-y-4 min-w-0 break-words pr-1">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="flex-1 min-w-0">
        <p className="mb-1 text-xs font-medium text-muted-foreground">Rase</p>
        <Popover open={menuOpen} onOpenChange={setMenuOpen}><PopoverTrigger asChild><Button variant="outline" role="combobox" aria-label="Velg rase i fargegenetikk" aria-expanded={menuOpen} disabled={preferences.isLoading||save.isPending} className="w-full justify-between min-h-11 h-auto whitespace-normal text-left">{selected?`${selected.name} (${selected.code})`:'Alle raser'}<ChevronsUpDown className="ml-2 h-4 w-4 shrink-0"/></Button></PopoverTrigger>
          <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] max-w-[calc(100vw-2rem)] p-0"><Command><CommandInput aria-label="Søk etter rase" placeholder="Søk etter rase eller rasekode…"/><CommandList><CommandEmpty>Ingen raser passer søket.</CommandEmpty><CommandGroup><CommandItem value="Alle raser" onSelect={()=>choose('all')} className="min-h-11"><Check className={`mr-2 h-4 w-4 ${!selected?'opacity-100':'opacity-0'}`}/>Alle raser</CommandItem></CommandGroup>{own.length>0&&<CommandGroup heading="Raser fra Mine katter">{own.map(breedItem)}</CommandGroup>}<CommandGroup heading="Alle FIFe-raser">{other.map(breedItem)}</CommandGroup></CommandList></Command></PopoverContent></Popover>
      </div>
      <Button asChild variant="outline" className="min-h-11"><Link to="/test-mating/colors">Åpne fargekalkulator <ArrowRight className="ml-2 h-4 w-4"/></Link></Button>
    </div>
    {preferences.isError&&<p role="alert" className="text-sm text-destructive">Kunne ikke hente raser fra Mine katter eller sist valgte rase. Oppslagsverket kan fortsatt brukes. <button type="button" className="underline" onClick={()=>preferences.refetch()}>Prøv igjen</button></p>}
    {save.isError&&<p role="alert" className="text-sm text-destructive">Rasen vises, men valget kunne ikke lagres til neste gang. <button type="button" className="underline" onClick={()=>save.mutate(selected?.code||'all')}>Prøv igjen</button></p>}
    <div className="relative"><Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/><Input aria-label="Søk i fargegenetikk" value={search} onChange={e=>update('colourSearch',e.target.value)} placeholder="Søk etter farge, kode, mønster eller rase…" className="pl-9 min-h-11"/></div>
    <div className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground space-y-1"><p><strong>Genetisk mulig er ikke det samme som FIFe-godkjent.</strong> Velg rase for å se hva standarden tillater. En godkjent egenskap betyr ikke at alle kombinasjoner er godkjent.</p><p>Fargefeltene er skjematiske eksempler, ikke eksakte pelsfarger. Ingen AI-avlesning eller endring av registrerte katter skjer her.</p></div>
    <Tabs value={tab} onValueChange={v=>update('colourTab',v)}>
      <TabsList aria-label="Fargegenetikk faner" className="grid w-full grid-cols-2 sm:grid-cols-3 h-auto gap-1">{REFERENCE_TABS.map(t=><TabsTrigger key={t.id} value={t.id} className="min-h-11 whitespace-normal text-center text-xs sm:text-sm">{t.label}</TabsTrigger>)}</TabsList>
      <TabsContent value="breeds" className="mt-4">{selected?<BreedOverview key={selected.code} breed={selected} search={search}/>:<div className="space-y-3"><p className="text-sm text-muted-foreground">48 fullt og 2 foreløpig anerkjente FIFe-raser. Velg rase for farger, mønstre, øyne, kattungeutvikling og standard.</p>{REFERENCE_BREEDS.filter(b=>matchesReference(search,b.name,b.code,...b.aliases,b.patterns,b.genetics,b.excluded)).length===0?<p role="status" className="text-sm text-muted-foreground">Ingen raser passer søket.</p>:<div className="grid gap-2 sm:grid-cols-2">{[...own,...other].filter(b=>matchesReference(search,b.name,b.code,...b.aliases,b.patterns,b.genetics,b.excluded)).map(b=><Button key={b.code} variant="outline" onClick={()=>choose(b.code)} disabled={save.isPending} className="h-auto min-h-14 justify-start whitespace-normal text-left"><span><span className="block">{b.name} <span className="font-mono text-xs text-muted-foreground">{b.code}</span></span><span className="block text-xs text-muted-foreground">{own.some(o=>o.code===b.code)?'Fra Mine katter · ':''}{b.preliminary?'Foreløpig anerkjent':`Kategori ${b.category}`}</span></span></Button>)}</div>}</div>}</TabsContent>
      <TabsContent value="colors" className="mt-4"><Entries entries={COLOR_ENTRIES} search={search} breed={selected} status/></TabsContent>
      <TabsContent value="patterns" className="mt-4"><Entries entries={PATTERN_ENTRIES} search={search} breed={selected} status/></TabsContent>
      <TabsContent value="ems" className="mt-4 space-y-3"><p className="text-sm text-muted-foreground">Rasekode + farge og modifikatorer + numeriske koder i stigende rekkefølge. Rasekjennetegn kan være underforstått og skal da utelates. Dette er et oppslagsverk, ikke kontroll eller omskriving av kattens lagrede EMS-kode.</p><Entries entries={[...(selected?[selected]:REFERENCE_BREEDS).map(b=>({id:'ems-breed-'+b.code,code:b.code,name:b.name,text:b.ems,breeds:[b.code],sources:['ems','breeds'] as SourceId[]})),...EMS_ENTRIES]} search={search} breed={selected} status includeOtherBreeds/></TabsContent>
      <TabsContent value="genetics" className="mt-4 space-y-4"><p className="text-sm text-muted-foreground">Felles arvelære for alle raser. Rasegodkjenning endrer ikke genenes arvegang.</p><Entries entries={GENETIC_ENTRIES} search={search}/>{(!search||matchesReference(search,'fortynning dilusjon bærer dominant recessiv D/d'))&&<DilutionExample/>}</TabsContent>
      <TabsContent value="examples" className="mt-4 space-y-3"><Entries entries={EXAMPLE_ENTRIES} search={search} breed={selected}/><div className="rounded-lg bg-muted/50 p-3"><h4 className="text-sm font-medium">Hvordan lese en EMS-kode</h4><p className="mt-1 text-sm text-muted-foreground">NEM ns 21 = Neva Masquerade, brun (seal) sølv, agouti maske. Rasen har allerede maske, derfor utelates 33.</p><Sources ids={['ems']}/></div></TabsContent>
    </Tabs>
    <Accordion type="single" collapsible><AccordionItem value="sources"><AccordionTrigger className="text-left text-sm">Kilder og regelverksversjoner</AccordionTrigger><AccordionContent className="space-y-3"><p className="text-xs text-muted-foreground">Kontrolldato: 25.12.2026. EMS-nettsiden viser 01.07.2026. FIFes nedlastbare standarder og EMS-PDF er allerede datert 01.01.2027. De nye 2027-endringene brukes ikke som gjeldende regler her. Sjekk dato og endringsoversikt i dokumentet ved registrering eller utstilling; oppslagsverket oppdateres ikke automatisk når FIFe endrer reglene.</p><p className="text-xs text-muted-foreground">Fra 01.01.2027 endres blant annet kravet om registrering av blå og odd-eyed øyne. Det er ikke tatt i bruk som en generell 2026-regel. Ragdolls detaljerte bicolour/mitted-beskrivelser er også endret i 2027-utgaven; oppslagsverket gir derfor ikke nye detaljgrenser for 2026.</p>{Object.values(REFERENCE_SOURCES).map(s=><div key={s.url} className="text-xs"><a href={s.url} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">{s.label}</a><p className="text-muted-foreground">{s.version}</p></div>)}</AccordionContent></AccordionItem></Accordion>
  </section>;
}
