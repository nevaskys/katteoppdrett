import { useState } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';

const SEAL = '#3b2a20';
const BLUE = '#7d8a96';
const RED = '#d4652f';
const CREME = '#f0d2b0';

type Block =
  | { type: 'p'; text: string }
  | { type: 'h'; text: string; code?: string; swatch?: string }
  | { type: 'ul'; items: string[] }
  | { type: 'dl'; items: { term: string; text: string }[] }
  | { type: 'table'; head: [string, string]; rows: [string, string][] }
  | { type: 'groups'; rows: { group: number; colours: string; white: boolean }[] };

interface Section {
  id: string;
  title: string;
  blocks: Block[];
}

const sections: Section[] = [
  {
    id: 'maske',
    title: 'Maskefarge – Colourpoint',
    blocks: [
      { type: 'p', text: 'Alle Neva Masquerade har det temperaturfølsomme maskegenet, også kalt colourpoint. Dette gjør at det dannes mer pigment i de kjøligere områdene av kroppen, som ansikt, ører, ben og hale, mens de varmere områdene av kroppen får en lysere farge.' },
      { type: 'p', text: 'Kattungene blir født tilnærmet hvite fordi temperaturen i mors liv er jevn og varm. I løpet av de første dagene og ukene etter fødselen begynner fargene gradvis å komme frem.' },
      { type: 'p', text: 'Fargen utvikler seg videre etter hvert som katten vokser, og mange blir mørkere på kroppen med alderen. Både genetikk, alder og temperatur påvirker hvordan fargen utvikler seg.' },
      { type: 'p', text: 'Alle Neva Masquerade skal ha blå øyne. Ifølge rasestandarden er en intens blå øyenfarge ønskelig.' },
    ],
  },
  {
    id: 'grunnfarger',
    title: 'Grunnfarger',
    blocks: [
      { type: 'h', text: 'Brun – Seal point', code: 'n', swatch: SEAL },
      { type: 'p', text: 'Brun, også kalt seal, er genetisk sett svart. På grunn av maskegenet fremstår fargen som mørkebrun, og kan variere fra varme bruntoner til nesten svart i masken.' },
      { type: 'h', text: 'Blå – Blue point', code: 'a', swatch: BLUE },
      { type: 'p', text: 'Blå er den diluerte (fortynnede) varianten av brun. Fargen fremstår som gråblå og gir ofte katten et mykere fargeuttrykk.' },
      { type: 'h', text: 'Rød – Red point', code: 'd', swatch: RED },
      { type: 'p', text: 'Rød fremstår som en varm, oransje eller rødlig farge. Det er vanligere at hannkatter blir røde enn hunnkatter, ettersom genet for rød farge sitter på X-kromosomet.' },
      { type: 'h', text: 'Creme – Cream point', code: 'e', swatch: CREME },
      { type: 'p', text: 'Creme er den diluerte (fortynnede) varianten av rød. Fargen fremstår som en lys, myk kremfarge.' },
      { type: 'h', text: 'Brunskilpadde – Seal tortie point', code: 'f', swatch: `linear-gradient(90deg, ${SEAL} 50%, ${RED} 50%)` },
      { type: 'p', text: 'En brunskilpaddefarget katt har en kombinasjon av brun og rød. Fordelingen av fargene varierer fra katt til katt, noe som gir hver skilpaddefargede katt et individuelt uttrykk.' },
      { type: 'h', text: 'Blåskilpadde – Blue tortie point', code: 'g', swatch: `linear-gradient(90deg, ${BLUE} 50%, ${CREME} 50%)` },
      { type: 'p', text: 'Blåskilpadde er den diluerte varianten av brunskilpadde. Katten har en kombinasjon av blå og creme.' },
      { type: 'p', text: 'Nesten alle skilpaddefargede katter er hunnkatter. I svært sjeldne tilfeller kan også hannkatter bli skilpaddefargede som følge av genetiske variasjoner, for eksempel et ekstra X-kromosom eller kimerisme.' },
    ],
  },
  {
    id: 'monstre',
    title: 'Mønstre og fargevarianter',
    blocks: [
      { type: 'h', text: 'Solid – Ensfarget maske' },
      { type: 'p', text: 'En solid Neva Masquerade har en maske uten genetisk tabbymønster. Fargen i masken, på bena, ørene og halen fremstår derfor som mer ensartet.' },
      { type: 'p', text: 'Røde og cremefargede katter kan likevel ha synlige striper selv om de genetisk sett er non-agouti (solid).' },
      { type: 'h', text: 'Tabby – Mønstret maske', code: '21' },
      { type: 'p', text: 'En tabbymasket Neva Masquerade har mønster i de fargede områdene. Typiske kjennetegn er:' },
      { type: 'ul', items: [
        'En M-formet tegning i pannen.',
        'Striper i ansiktet.',
        'Lysere områder rundt øynene.',
        'Lysere kanter rundt ørene.',
        'Striper på bena.',
        'Ringer på halen.',
      ] },
      { type: 'p', text: 'Tabbymønster kalles også lynx point i enkelte land og registreringsforbund.' },
      { type: 'p', text: 'Hos Neva Masquerade benyttes EMS-koden 21 for tabbymønster, da det kan være vanskelig å fastslå kattens underliggende tabbymønster på grunn av maskegenet.' },
      { type: 'h', text: 'Sølv – Silver', code: 's' },
      { type: 'p', text: 'Hos en sølvfarget katt er pigmenteringen i deler av hårstråene redusert, noe som gir pelsen et lysere og ofte kjøligere uttrykk.' },
      { type: 'p', text: 'Hos en tabbymasket katt gir dette en lys, sølvaktig bunnfarge i kontrast til de mørkere tegningene.' },
      { type: 'p', text: 'Sølv kan kombineres med flere av rasens grunnfarger.' },
      { type: 'h', text: 'Smoke', code: 's' },
      { type: 'p', text: 'Smoke er sølvvarianten hos en genetisk solid katt. Hårstråene har en lys eller tilnærmet hvit bunn og pigmenterte ytre partier.' },
      { type: 'p', text: 'Fargen kan være vanskelig å identifisere hos Neva Masquerade, ettersom maskegenet i seg selv gir en lysere kroppsfarge.' },
      { type: 'h', text: 'Golden', code: 'y' },
      { type: 'p', text: 'Golden kjennetegnes av en varm, gyllen bunnfarge i pelsen, i kombinasjon med pigmenterte tegninger. Fargen kan variere fra lyse, gylne toner til mer intense, varme nyanser.' },
      { type: 'p', text: 'Golden må ikke forveksles med rød, da dette er genetisk forskjellige fargeegenskaper.' },
      { type: 'h', text: 'Corin', code: 'u' },
      { type: 'p', text: 'Corin er en genetisk betinget fargevariant som påvirker pigmentfordelingen i pelsen og kan gi et lysere og varmere fargeuttrykk.' },
      { type: 'p', text: 'Fra 1. juli 2026 ble corin anerkjent som egen fargevariant i FIFe innenfor godkjente fargekombinasjoner hos Sibirkatt og Neva Masquerade.' },
    ],
  },
  {
    id: 'hvitt',
    title: 'Med eller uten hvitt',
    blocks: [
      { type: 'p', text: 'Neva Masquerade kan ha hvite tegninger i tillegg til maskefargen. Hvitt kan forekomme i ansiktet, på brystet, magen, bena og potene, eller dekke større deler av kroppen.' },
      { type: 'p', text: 'Alle mengder hvitt er tillatt i henhold til rasestandarden.' },
      { type: 'p', text: 'Mengden hvitt registreres med følgende EMS-koder:' },
      { type: 'dl', items: [
        { term: '01 – Van', text: 'Katten er overveiende hvit, med begrensede fargede områder.' },
        { term: '02 – Harlekin', text: 'Katten har mye hvitt, med enkelte større fargede områder.' },
        { term: '03 – Bicolour', text: 'Katten har en kombinasjon av hvite og fargede områder.' },
        { term: '09 – Med hvitt', text: 'Annen mengde hvitt.' },
      ] },
      { type: 'p', text: 'Hvite tegninger skyldes en annen genetisk egenskap enn den lyse kroppsfargen som kommer av maskegenet.' },
    ],
  },
  {
    id: 'arv',
    title: 'Slik arves fargene',
    blocks: [
      { type: 'p', text: 'Kattens farge og mønster bestemmes av en kombinasjon av flere gener som arves fra foreldrene.' },
      { type: 'p', text: 'Noen egenskaper er dominante, andre er recessive, og enkelte er knyttet til kattens kjønnskromosomer.' },
      { type: 'h', text: 'Nedarving av rød og ikke-rød farge' },
      { type: 'p', text: 'Genet som bestemmer om katten utvikler rød eller ikke-rød pigmentering, sitter på X-kromosomet.' },
      { type: 'p', text: 'Hannkatter har normalt ett X-kromosom og ett Y-kromosom (XY), mens hunnkatter har to X-kromosomer (XX).' },
      { type: 'p', text: 'Hannkatter arver X-kromosomet fra moren og Y-kromosomet fra faren. Det er derfor morens genetikk som avgjør om en hannkatt blir rød eller ikke-rød.' },
      { type: 'p', text: 'Hunnkatter arver ett X-kromosom fra hver av foreldrene. Dersom en hunnkatt arver varianten for rød farge fra den ene forelderen og varianten for ikke-rød farge fra den andre, blir hun normalt skilpaddefarget.' },
      { type: 'p', text: 'For at en hunnkatt skal bli rød eller creme, må faren være rød eller creme, mens moren må være rød, creme eller skilpadde.' },
      { type: 'h', text: 'Nedarving av dilusjon' },
      { type: 'p', text: 'Diluterte farger, som blå, creme og blåskilpadde, skyldes en recessiv genetisk egenskap.' },
      { type: 'p', text: 'For at en kattunge skal få en diluert farge, må den arve dilusjonsvarianten fra begge foreldrene.' },
      { type: 'p', text: 'En brun, rød eller brunskilpaddefarget katt kan være bærer av dilusjon uten at dette er synlig på kattens egen farge.' },
      { type: 'p', text: 'Dersom begge foreldrene er bærere av dilusjon, er sannsynligheten for hver enkelt kattunge:' },
      { type: 'ul', items: [
        '25 % sannsynlighet for diluert farge.',
        '50 % sannsynlighet for ikke-diluert farge, men bærer av dilusjon.',
        '25 % sannsynlighet for ikke-diluert farge, uten å være bærer.',
      ] },
      { type: 'h', text: 'Nedarving av tabby og solid' },
      { type: 'p', text: 'Agouti-genet påvirker om kattens tabbymønster kommer til uttrykk.' },
      { type: 'p', text: 'Tabby (agouti) er dominant, mens solid (non-agouti) er recessivt.' },
      { type: 'p', text: 'En tabbyfarget katt kan derfor være bærer av solid. To tabbyfargede foreldre kan få solide kattunger dersom begge er bærere av non-agouti.' },
      { type: 'p', text: 'To genetisk solide foreldre vil få genetisk solide kattunger, selv om røde og cremefargede kattunger fortsatt kan vise synlige striper.' },
    ],
  },
  {
    id: 'ems',
    title: 'EMS-koder hos Neva Masquerade',
    blocks: [
      { type: 'p', text: 'EMS står for Easy Mind System og er et internasjonalt system som benyttes av FIFe for å registrere blant annet kattens rase, farge og mønster.' },
      { type: 'p', text: 'Neva Masquerade har rasekoden NEM.' },
      { type: 'h', text: 'Grunnfarger' },
      { type: 'table', head: ['EMS-kode', 'Farge'], rows: [
        ['NEM n', 'Brunmasket'],
        ['NEM a', 'Blåmasket'],
        ['NEM d', 'Rødmasket'],
        ['NEM e', 'Crememasket'],
        ['NEM f', 'Brunskilpaddemasket'],
        ['NEM g', 'Blåskilpaddemasket'],
      ] },
      { type: 'h', text: 'Tilleggskoder' },
      { type: 'table', head: ['EMS-kode', 'Betydning'], rows: [
        ['s', 'Sølv / smoke'],
        ['y', 'Golden'],
        ['u', 'Corin'],
        ['01', 'Van'],
        ['02', 'Harlekin'],
        ['03', 'Bicolour'],
        ['09', 'Med hvitt'],
        ['21', 'Tabby'],
      ] },
      { type: 'h', text: 'Eksempler på fargekombinasjoner' },
      { type: 'table', head: ['EMS-kode', 'Farge'], rows: [
        ['NEM n 21', 'Bruntabbymasket'],
        ['NEM a 21', 'Blåtabbymasket'],
        ['NEM n 09', 'Brunmasket med hvitt'],
        ['NEM a 09 21', 'Blåtabbymasket med hvitt'],
        ['NEM ns 21', 'Brunsølvtabbymasket'],
        ['NEM as 21', 'Blåsølvtabbymasket'],
        ['NEM ns', 'Brunsmokemasket'],
        ['NEM ny 21', 'Brungoldentabbymasket'],
        ['NEM nu 21', 'Bruncorintabbymasket'],
        ['NEM f 09 21', 'Brunskilpaddetabbymasket med hvitt'],
        ['NEM g 21', 'Blåskilpaddetabbymasket'],
      ] },
      { type: 'p', text: 'Maskefargen er en del av rasens kjennetegn, og derfor benyttes ikke tilleggskoden 33 (colourpoint) ved ordinær registrering av Neva Masquerade.' },
    ],
  },
  {
    id: 'ikke-godkjent',
    title: 'Hvilke farger er ikke godkjent?',
    blocks: [
      { type: 'p', text: 'I henhold til FIFes rasestandard er følgende farger ikke godkjent hos Neva Masquerade:' },
      { type: 'ul', items: ['Chocolate (sjokolade).', 'Lilac (lilla).', 'Cinnamon (kanel).', 'Fawn.'] },
    ],
  },
  {
    id: 'kattunger',
    title: 'Fargeutvikling hos kattunger',
    blocks: [
      { type: 'p', text: 'Det kan være vanskelig å fastslå den endelige fargen på en Neva Masquerade kort tid etter fødselen. Enkelte farger kommer raskere frem enn andre, og spesielt lyse, diluerte farger, sølv, skilpadde og enkelte mønstre kan være utfordrende å identifisere tidlig.' },
      { type: 'p', text: 'Det kan derfor være nødvendig å vente til kattungen blir eldre før man med sikkerhet kan fastslå riktig farge og EMS-kode. I enkelte tilfeller kan også en gentest være til hjelp.' },
      { type: 'p', text: 'En Neva Masquerade vil kunne endre fargeuttrykk gjennom store deler av livet. Dette er en naturlig del av rasens karakteristiske maskefarge.' },
    ],
  },
  {
    id: 'utstilling',
    title: 'Fargegrupper på utstilling',
    blocks: [
      { type: 'p', text: 'Fra 1.1.2025 konkurrerer NEM i 6 fargegrupper. Alle gruppene gjelder med eller uten silver/smoke/golden.' },
      { type: 'groups', rows: [
        { group: 1, colours: 'Sort/brun/blå solid', white: false },
        { group: 2, colours: 'Sort/brun/blå solid', white: true },
        { group: 3, colours: 'Sort/brun/blå agouti', white: false },
        { group: 4, colours: 'Sort/brun/blå agouti', white: true },
        { group: 5, colours: 'Rød/creme/brunskilpadde/blåskilpadde', white: false },
        { group: 6, colours: 'Rød/creme/brunskilpadde/blåskilpadde', white: true },
      ] },
    ],
  },
  {
    id: 'viktigst',
    title: 'Farge er ikke det viktigste',
    blocks: [
      { type: 'p', text: 'Selv om Neva Masquerade finnes i mange vakre fargekombinasjoner, bør ikke farge alene være avgjørende ved valg av kattunge.' },
      { type: 'p', text: 'I et ansvarlig oppdrett bør helse, temperament, genetisk mangfold, rasetype og kattens velferd alltid veie tyngre enn ønsket om en bestemt farge.' },
      { type: 'p', text: 'Hver katt er unik, både i utseende og personlighet.' },
    ],
  },
];

const sources = [
  'Fédération Internationale Féline (FIFe) – Rasestandard for SIB/NEM, gjeldende fra 1. juli 2026.',
  'Fédération Internationale Féline (FIFe) – EMS System.',
  'University of California, Davis – Veterinary Genetics Laboratory, Feline Coat Color Genetics.',
];

function renderBlock(block: Block, index: number) {
  switch (block.type) {
    case 'p':
      return <p key={index} className="text-sm text-muted-foreground">{block.text}</p>;
    case 'h':
      return (
        <div key={index} className="flex items-center gap-2 pt-2">
          {block.swatch && (
            <span
              className="w-6 h-6 rounded-full border shadow-sm flex-shrink-0"
              style={{ background: block.swatch }}
            />
          )}
          <h5 className="font-medium text-sm">{block.text}</h5>
          {block.code && <Badge variant="outline" className="font-mono">{block.code}</Badge>}
        </div>
      );
    case 'ul':
      return (
        <ul key={index} className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
          {block.items.map(item => <li key={item}>{item}</li>)}
        </ul>
      );
    case 'dl':
      return (
        <div key={index} className="grid gap-2">
          {block.items.map(item => (
            <div key={item.term} className="p-3 border rounded-lg">
              <p className="font-medium text-sm">{item.term}</p>
              <p className="text-xs text-muted-foreground">{item.text}</p>
            </div>
          ))}
        </div>
      );
    case 'table':
      return (
        <div key={index} className="border rounded-lg divide-y">
          <div className="flex gap-3 px-3 py-2 text-xs font-medium text-muted-foreground">
            <span className="w-28 flex-shrink-0">{block.head[0]}</span>
            <span>{block.head[1]}</span>
          </div>
          {block.rows.map(([code, meaning]) => (
            <div key={code} className="flex items-center gap-3 px-3 py-2 text-sm">
              <span className="w-28 flex-shrink-0 font-mono">{code}</span>
              <span>{meaning}</span>
            </div>
          ))}
        </div>
      );
    case 'groups':
      return (
        <div key={index} className="grid gap-2">
          {block.rows.map(item => (
            <div key={item.group} className="flex items-center gap-3 p-3 border rounded-lg">
              <Badge variant="outline" className="font-mono flex-shrink-0">Gr. {item.group}</Badge>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{item.colours}</p>
                <p className="text-xs text-muted-foreground">{item.white ? 'Med hvitt' : 'Uten hvitt'}</p>
              </div>
            </div>
          ))}
        </div>
      );
  }
}

export function NevaMasqueradeColours({ search = '' }: { search?: string }) {
  const [open, setOpen] = useState<string[]>(['maske']);
  const term = search.trim().toLowerCase();
  const visible = term
    ? sections.filter(section => JSON.stringify(section).toLowerCase().includes(term))
    : sections;

  return (
    <div className="space-y-4">
      <div className="bg-muted/50 rounded-lg p-4 space-y-2">
        <h4 className="font-medium text-sm">Farger og mønstre hos Neva Masquerade</h4>
        <p className="text-sm text-muted-foreground">
          Neva Masquerade finnes i mange vakre fargekombinasjoner. Det som kjennetegner rasen, er de blå
          øynene og den karakteristiske maskefargen, hvor ansikt, ører, ben og hale har en mørkere farge
          enn resten av kroppen.
        </p>
        <p className="text-sm text-muted-foreground">
          Innenfor rasen finnes det flere grunnfarger, mønstre og fargevarianter, både med og uten hvite
          tegninger.
        </p>
      </div>

      {visible.length === 0 ? (
        <p className="text-sm text-muted-foreground">Ingenting om Neva Masquerade passer søket.</p>
      ) : (
        <Accordion
          type="multiple"
          value={term ? visible.map(section => section.id) : open}
          onValueChange={value => { if (!term) setOpen(value); }}
        >
          {visible.map(section => (
            <AccordionItem key={section.id} value={section.id}>
              <AccordionTrigger className="text-left text-sm">{section.title}</AccordionTrigger>
              <AccordionContent className="space-y-2">
                {section.blocks.map(renderBlock)}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}

      <div className="text-xs text-muted-foreground space-y-1 pt-2">
        <p className="font-medium">Kilder</p>
        <ul className="list-disc pl-5 space-y-0.5">
          {sources.map(source => <li key={source}>{source}</li>)}
        </ul>
        <p>Sist faglig oppdatert: desember 2026.</p>
        <p>Tekst: NO*NevaSky’s – Neva Masquerade-oppdrett siden 2016.</p>
      </div>
    </div>
  );
}
