import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, ArrowRight } from 'lucide-react';
import {
  BASIC_ENTRIES, GUIDE_COLOR_ENTRIES, GUIDE_PATTERN_ENTRIES, INHERITANCE_ENTRIES,
  EMS_ENTRIES, EXAMPLE_ENTRIES, GUIDE_EXAMPLE_ENTRIES, REFERENCE_SOURCES, REFERENCE_TABS,
  ReferenceEntry, SourceId,
} from '@/lib/colorReferenceContent';
import { matchesReference, searchReferenceEntries } from '@/lib/colorReference';

function Sources({ ids }: { ids: SourceId[] }) {
  return <div className="flex flex-wrap gap-x-3 gap-y-1 pt-2 text-xs text-muted-foreground">
    {ids.map(id => <a key={id} href={REFERENCE_SOURCES[id].url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{REFERENCE_SOURCES[id].label}</a>)}
  </div>;
}

function Entries({ entries, search }: { entries: ReferenceEntry[]; search: string }) {
  const visible = searchReferenceEntries(entries, search);
  const [open, setOpen] = useState<string[]>([]);
  if (!visible.length) return <p role="status" className="py-4 text-sm text-muted-foreground">Ingen treff i denne fanen. Prøv et annet søk eller en annen fane.</p>;
  return <Accordion type="multiple" value={search.trim() ? visible.map(e => e.id) : open} onValueChange={setOpen}>
    {visible.map(e => <AccordionItem key={e.id} value={e.id}>
      <AccordionTrigger className="text-left hover:no-underline">
        <span className="flex min-w-0 items-center gap-3 pr-2">
          {e.swatch && <span aria-hidden="true" className="h-8 w-8 shrink-0 rounded-full border shadow-sm" style={{ background: e.swatch }} />}
          {e.code && <Badge variant="outline" className="shrink-0 font-mono">{e.code}</Badge>}
          <span className="text-sm">{e.name}</span>
        </span>
      </AccordionTrigger>
      <AccordionContent className="space-y-2">
        {e.complexity && <Badge variant="outline" className="whitespace-normal text-xs">{e.complexity === 'uncertain' ? 'Kompleks eller delvis uavklart arvegang' : 'Flere gener eller variabelt uttrykk'}</Badge>}
        <p className="text-sm text-muted-foreground">{e.text}</p>
        <Sources ids={e.sources} />
      </AccordionContent>
    </AccordionItem>)}
  </Accordion>;
}

function PunnettExample({ point = false }: { point?: boolean }) {
  const first = point ? ['cˢ', 'cˢ'] : ['D', 'd'];
  const second = point ? ['cᵇ', 'cᵇ'] : ['D', 'd'];
  const combinations = point ? ['cᵇ/cˢ', 'cᵇ/cˢ', 'cᵇ/cˢ', 'cᵇ/cˢ'] : ['D/D', 'D/d', 'D/d', 'd/d'];
  const caption = point ? 'Arveskjema: colourpoint × sepia' : 'Arveskjema: to bærere av fortynning';
  return <figure className="rounded-lg border bg-muted/30 p-4 space-y-3">
    <figcaption className="text-sm font-medium">{caption}</figcaption>
    <p className="text-xs text-muted-foreground">{point ? 'cˢ/cˢ × cᵇ/cᵇ: hver forelder gir én variant ved TYR-genstedet.' : 'D/d × D/d: D = ikke-fortynnet variant, d = fortynningsvariant. Hver forelder gir én variant.'}</p>
    <table aria-label={caption} className="w-full table-fixed border-collapse text-center text-sm">
      <thead><tr><th scope="col" className="p-2 text-xs font-normal text-muted-foreground">Fra foreldrene</th>{first.map((v, i) => <th key={i} scope="col" className="p-2 font-mono">{v}</th>)}</tr></thead>
      <tbody>{second.map((v, row) => <tr key={row}>
        <th scope="row" className="p-2 font-mono">{v}</th>
        {combinations.slice(row * 2, row * 2 + 2).map((combo, col) => <td key={col} className="border bg-background p-2 sm:p-3">
          <span className="font-mono font-medium">{combo}</span>
          <span className="mt-1 block text-xs text-muted-foreground">{point ? 'Mink' : combo === 'd/d' ? 'Fortynnet' : combo === 'D/d' ? 'Bærer, ikke fortynnet' : 'Ikke bærer av d'}</span>
        </td>)}
      </tr>)}</tbody>
    </table>
    <p className="text-xs text-muted-foreground">Hver rute har 25 % sannsynlighet per kattunge. {point ? 'Alle rutene er like, så alle får mink ved dette genstedet.' : 'Til sammen: 25 % D/D, 50 % D/d og 25 % d/d. Et kull får ikke nødvendigvis denne fordelingen.'} Andre gener påvirker resten av fargen.</p>
    <Sources ids={['vgl', 'glossary']} />
  </figure>;
}

const EMS_EXAMPLES = EXAMPLE_ENTRIES.filter(e => ['example-MCO n 22', 'example-BSH a', 'example-NEM n 09', 'example-NEM ns 21', 'example-RAG n 04'].includes(e.id));

export function ColorGeneticsReference() {
  const [params, setParams] = useSearchParams();
  const search = params.get('colourSearch') || '';
  // Old breed-overview links open the general introduction; stored breed preferences stay untouched.
  const tab = REFERENCE_TABS.some(t => t.id === params.get('colourTab')) ? params.get('colourTab')! : 'basics';
  const update = (key: string, value: string) => setParams(previous => {
    const next = new URLSearchParams(previous);
    value ? next.set(key, value) : next.delete(key);
    next.delete('colourBreed');
    return next;
  }, { replace: true });
  return <section aria-label="Fargegenetikk oppslagsverk" className="space-y-4 min-w-0 break-words pr-1">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0"><h3 className="font-semibold">Fargegenetikk hos katt</h3><p className="mt-1 text-sm text-muted-foreground">En enkel guide til farger, mønstre og arv – uavhengig av rase.</p></div>
      <Button asChild variant="outline" className="min-h-11 shrink-0"><Link to="/test-mating/colors">Åpne fargekalkulator <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
    </div>
    <div className="relative"><Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input aria-label="Søk i fargegenetikk" value={search} onChange={e => update('colourSearch', e.target.value)} placeholder="Søk i valgt fane etter farge, kode eller begrep…" className="pl-9 min-h-11" /></div>
    <div className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground space-y-1">
      <p>Start med <strong>Grunnleggende genetikk</strong>, og se arveskjemaene under <strong>Eksempler</strong>. Søket gjelder fanen du har valgt.</p>
      <p><strong>Genetisk mulig er ikke det samme som FIFe-godkjent.</strong> EMS beskriver utseendet, ikke alle genene. Rasestandarden avgjør hvilke kombinasjoner som er godkjent.</p>
      <p>Fargefeltene er skjematiske, ikke eksakte pelsfarger. Komplekse og delvis uavklarte egenskaper er merket i teksten.</p>
    </div>
    <Tabs value={tab} onValueChange={v => update('colourTab', v)}>
      <TabsList aria-label="Fargegenetikk faner" className="grid w-full grid-cols-2 sm:grid-cols-3 h-auto gap-1">{REFERENCE_TABS.map(t => <TabsTrigger key={t.id} value={t.id} className="min-h-11 whitespace-normal text-center text-xs sm:text-sm">{t.label}</TabsTrigger>)}</TabsList>
      <TabsContent value="basics" className="mt-4"><Entries entries={BASIC_ENTRIES} search={search} /></TabsContent>
      <TabsContent value="colors" className="mt-4"><Entries entries={GUIDE_COLOR_ENTRIES} search={search} /></TabsContent>
      <TabsContent value="patterns" className="mt-4"><Entries entries={GUIDE_PATTERN_ENTRIES} search={search} /></TabsContent>
      <TabsContent value="genetics" className="mt-4"><Entries entries={INHERITANCE_ENTRIES} search={search} /></TabsContent>
      <TabsContent value="ems" className="mt-4 space-y-3">
        <div className="rounded-lg bg-muted/30 p-3 space-y-2"><h4 className="text-sm font-medium">Slik leser du EMS-systemet</h4><p className="text-sm text-muted-foreground">EMS betyr Easy Mind System. Først kommer rasekoden, så fargen med eventuelle modifikatorer, og til slutt tall for blant annet hvitt og mønster i stigende rekkefølge. Noen kjennetegn er underforstått i rasen og utelates.</p><p className="text-sm text-muted-foreground"><strong>MCO n 22</strong> = Maine Coon (MCO), sort grunnfarge (n), blotched tabby (22). <strong>NEM n 09</strong> = Neva Masquerade, brun (seal) solid maske med hvitt. Maskekoden 33 utelates fordi rasen allerede har maske.</p><Sources ids={['ems']} /></div>
        <Entries entries={EMS_ENTRIES} search={search} />
      </TabsContent>
      <TabsContent value="examples" className="mt-4 space-y-4">
        <Entries entries={GUIDE_EXAMPLE_ENTRIES} search={search} />
        {(!search || matchesReference(search, 'fortynning blå bærer Punnett arveskjema D/d')) && <PunnettExample />}
        {(!search || matchesReference(search, 'colourpoint sepia mink maske Punnett arveskjema')) && <PunnettExample point />}
        <div><h4 className="text-sm font-medium">Eksempler på EMS-koder</h4><Entries entries={EMS_EXAMPLES} search={search} /></div>
      </TabsContent>
    </Tabs>
    <Accordion type="single" collapsible><AccordionItem value="sources"><AccordionTrigger className="text-left text-sm">Kilder og regelverksversjoner</AccordionTrigger><AccordionContent className="space-y-3">
      <p className="text-xs text-muted-foreground">Kontrolldato: 25.12.2026. Fagstoffet bygger på FIFes EMS-system og UC Davis Veterinary Genetics Laboratory. EMS-nettsiden viser 01.07.2026. Enkelte nedlastbare FIFe-dokumenter viser allerede 01.01.2027; kommende regler brukes ikke som gjeldende 2026-regler. Kontroller datoen i standarden ved registrering eller utstilling. Guiden oppdateres ikke automatisk.</p>
      {Object.values(REFERENCE_SOURCES).map(s => <div key={s.url} className="text-xs"><a href={s.url} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">{s.label}</a><p className="text-muted-foreground">{s.version}</p></div>)}
    </AccordionContent></AccordionItem></Accordion>
  </section>;
}
