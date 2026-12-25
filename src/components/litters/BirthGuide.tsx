import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Baby, 
  Calendar, 
  CheckSquare, 
  AlertTriangle, 
  Heart, 
  Thermometer,
  Phone,
  Printer,
  FileText,
  ChevronDown,
  ChevronUp,
  Scale,
  Clock,
  Stethoscope
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useProfile } from '@/hooks/useProfile';

interface BirthGuideProps {
  notes?: string;
  onNotesChange?: (notes: string) => void;
  checklist?: Record<string, boolean>;
  onChecklistChange?: (checklist: Record<string, boolean>) => void;
  vetPhone?: string;
  onVetPhoneChange?: (phone: string) => void;
  /** Where this litter's kitten weights are registered; without it the guide links to the litter list. */
  weightHref?: string;
}

const birthPhases = [
  {
    title: 'Fase 1 – Åpningsfasen',
    text: 'Livmorhalsen åpner seg. Hunnkatten kan være urolig, pese, grave og vaske seg hyppig. Det er normalt ikke synlige pressveer.',
    duration: 'Ofte 6–24 timer, men varigheten varierer.',
  },
  {
    title: 'Fase 2 – Utdrivningsfasen',
    text: 'Synlige pressveer og fødsel av kattungene. Både hodepresentasjon og bakpartspresentasjon med bakbeina strukket bakover kan være normalt.',
    duration: 'Ofte 10–60 minutter mellom kattungene.',
  },
  {
    title: 'Fase 3 – Etterbyrdsfasen',
    text: 'Morkakene støtes ut. Fase 2 og 3 gjentas gjennom fødselen. Morkakene kommer ikke nødvendigvis i samme rekkefølge som kattungene.',
    duration: 'Tell morkakene: til slutt skal antallet stemme med antall kattunger.',
  },
];

const phaseVetSigns = [
  'Kraftige pressveer i 20–30 minutter uten at en kattunge fødes',
  'Mer enn to timer mellom kattungene når flere fostre forventes',
  'Sterk lukt / grønn utflod før første kattunge',
  'Mor virker sløv eller har sterke smerter',
];

const normalPause = [
  'Mor er avslappet',
  'Steller kattungene',
  'Lar kattungene die',
  'Spiser og drikker',
  'Ingen aktive pressveer',
  'Ingen unormal utflod',
];

const possibleComplication = [
  'Mor virker utmattet',
  'Ignorerer kattungene',
  'Virker smertepåvirket',
  'Vedvarende uro',
  'Svake, ineffektive rier',
  'Unormal utflod eller blødning',
];

const pauseText =
  'Hunnkatter kan ha naturlige avbrudd i fødselen. Det kan imidlertid være vanskelig å skille en normal pause fra sekundær risvekkelse. Ved mer enn to timer mellom kattungene, når flere fostre forventes, bør veterinær kontaktes for individuell vurdering.';

const inertiaTypes = [
  {
    title: 'Primær risvekkelse',
    text: 'Livmoren utvikler ikke tilstrekkelige sammentrekninger til å starte en effektiv fødsel.',
  },
  {
    title: 'Sekundær risvekkelse',
    text: 'Riene svekkes eller opphører etter at fødselen har startet, eksempelvis på grunn av utmattelse eller en hindring i fødselskanalen.',
  },
];

const inertiaWarning = 'Oksytocin og kalsium skal ikke gis på eget initiativ.';

const presentations = [
  { position: 'Hode først', note: 'Mest normalt' },
  { position: 'Bakbeina først', note: 'Kan være normalt' },
  { position: 'Setefødsel', note: 'Mulig fødselshindring' },
  { position: 'Tverrleie', note: 'Mulig fødselshindring' },
];

const birthComplications = [
  {
    title: 'For store fostre',
    text: 'Særlig i små kull kan en kattunge bli for stor til å passere. Kraftige rier uten fremgang er grunn til å kontakte veterinær.',
  },
  {
    title: 'Trang fødselskanal',
    text: 'Et trangt bekken, for eksempel etter en tidligere skade, kan hindre fødselen. Tegnene er de samme: rier uten at kattungen kommer videre.',
  },
  {
    title: 'Kattunge som sitter fast',
    text: 'Ser du en kattunge i fødselsåpningen som ikke kommer videre selv om mor presser, ring veterinær med en gang.',
  },
  {
    title: 'For tidlig løsning av morkaken',
    text: 'Grønn eller mørk utflod før første kattunge er født kan bety at en morkake har løsnet. Da haster det – ring veterinær med en gang.',
  },
  {
    title: 'Dødfødte kattunger',
    text: 'Kan forekomme også i fødsler som ellers går normalt. Kontakt veterinær ved flere dødfødte, eller dersom mor virker syk. Merk kattungen som dødfødt i kullet.',
  },
  {
    title: 'Når keisersnitt kan være nødvendig',
    text: 'Ved fødselshindring, ved risvekkelse som ikke lar seg behandle, eller når mor eller fostrene er i fare. Det er veterinæren som avgjør dette.',
  },
  {
    title: 'Oppfølging etter keisersnitt',
    text: 'Mor kan være sløv etter narkosen. Hold kattungene varme, og legg dem til patten under tilsyn til hun er våken og tar seg av dem selv. Se til operasjonssåret daglig, følg veterinærens råd om smertelindring, og vei kattungene hver dag.',
  },
];

const complicationWarning =
  'Oppdretter skal ikke trekke i navlestrengen, bruke makt eller forsøke å korrigere fosterstilling uten veterinærveiledning.';

const newbornSteps = [
  'Åpne fosterhinnen umiddelbart rundt hodet.',
  'Fjern synlig slim fra munn og nese.',
  'Tørk og stimuler kattungen med et rent håndkle.',
  'Kontroller pust, bevegelse og slimhinnefarge.',
  'Sørg for at navlestrengen ikke blør.',
  'Hold kattungen varm.',
  'Registrer fødselsvekt når kattungen er stabil og tørr.',
  'Hjelp kattungen til patten ved behov.',
];

const newbornWarning = 'Kattungen skal ikke ristes eller slynges for å fjerne væske fra luftveiene.';

const cordText =
  'Mor biter vanligvis over navlestrengen selv. Må du gjøre det: bruk rene hender og ren, desinfisert saks, klipp ca. 2–3 cm fra magen, og bind eventuelt av med ren tråd først hvis det blør.';

const motherAfterKitten = [
  'Skal vaske, slikke og la kattungen die',
  'Sørg for ro og trygghet',
  'Tilby vann og litt lett mat',
];

const resuscitation = [
  {
    title: 'Ring veterinær',
    text: 'Ring med en gang, og ha telefonen på høyttaler mens du hjelper kattungen.',
  },
  {
    title: 'Frie luftveier',
    text: 'Fjern hinner fra hodet og tørk bort slim fra nese og munn. Hold hodet litt lavere enn kroppen. Kattungen skal ikke ristes eller slynges.',
  },
  {
    title: 'Stimulering',
    text: 'Gni kattungen bestemt, men forsiktig, over rygg og brystkasse med et tørt og varmt håndkle.',
  },
  {
    title: 'Manglende eller svak pust',
    text: 'Se etter bevegelse i brystkassen. Gisper kattungen eller puster svakt, fortsetter du å stimulere og holder den varm.',
  },
  {
    title: 'Slimhinnefarge',
    text: 'Rosa tannkjøtt og tunge er et godt tegn. Blek, grå eller blålig farge tyder på for lite oksygen.',
  },
  {
    title: 'Hjerteaktivitet',
    text: 'Kjenn forsiktig med to fingre på brystkassen, rett bak albuene. Fortell veterinæren om du kjenner hjerteslag.',
  },
  {
    title: 'Ventilasjon',
    text: 'Puster ikke kattungen selv om luftveiene er frie og du stimulerer, kan veterinæren veilede deg i å gi svært små, forsiktige pust over nese og munn. Lungene er bitte små – brystkassen skal bare så vidt heve seg.',
  },
  {
    title: 'Temperatur',
    text: 'Hold kattungen varm hele tiden. En nedkjølt kattunge varmes opp gradvis og skal ikke mates før den er varm.',
  },
];

const nestTemperatures = [
  { age: 'Første 4 døgn', temp: '29–32 °C' },
  { age: 'Dag 7–10', temp: 'Ca. 27 °C' },
  { age: 'Uke 2–4', temp: 'Gradvis reduksjon' },
  { age: 'Ved 4 ukers alder', temp: 'Ca. 22–24 °C' },
];

const temperatureIntro = 'Nyfødte kattunger har begrenset evne til å regulere kroppstemperaturen.';

const temperatureText =
  'Temperaturen må tilpasses kullstørrelse, mors tilstedeværelse og kattungenes atferd. Det må alltid finnes et område der mor og kattunger kan komme bort fra varmekilden.';

const temperatureSigns = [
  {
    title: 'Tegn på nedkjøling',
    text: 'Svak sugerefleks, slapphet, kalde ekstremiteter, redusert bevegelse og manglende vektøkning.',
  },
  {
    title: 'Tegn på overoppheting',
    text: 'Uro, spredning i fødekassen og unormal pust.',
  },
];

const temperatureWarning =
  'En nedkjølt kattunge skal varmes gradvis opp før den får melk. Kontakt veterinær ved uttalt nedkjøling eller slapphet.';

const colostrumText =
  'Råmelken (kolostrum) inneholder antistoffer som er avgjørende for kattungens tidlige immunforsvar. Opptaket av antistoffer gjennom tarmen er særlig viktig de første timene etter fødselen og avtar raskt gjennom det første døgnet.';

const isoerythrolysis = [
  'Dersom en hunnkatt med blodtype B får kattunger med blodtype A eller AB, kan antistoffer i råmelken bryte ned kattungenes røde blodceller.',
  'Mulige symptomer er mørk urin, gulsott, svakhet, manglende vektøkning og plutselig død.',
];

const isoerythrolysisWarning =
  'Ved kjent blodtypeuforlikelighet må det foreligge en plan med veterinær før fødselen.';

const weightTexts = [
  'En kattunges fødselsvekt må vurderes ut fra blant annet rase, kullstørrelse, drektighetslengde og individuell utvikling. Lav fødselsvekt alene er ikke nødvendigvis ensbetydende med sykdom.',
  'En praktisk tommelfingerregel er en daglig vektøkning på omtrent 5–10 % av kroppsvekten, men utviklingen over tid og kattungens allmenntilstand er viktigere enn ett enkelt tall.',
  'Kattungene bør veies morgen og kveld den første uken, spesielt ved lav fødselsvekt eller usikker diegivning.',
];

const weightBreedNote = 'Det finnes ikke én normal fødselsvekt som passer alle katteraser. Vurder kattungen individuelt og avklar relevante grenser med veterinær.';

const weightWarning = 'Vekttap eller manglende vektøkning etter første levedøgn krever rask oppfølging.';

const supportFeeding = [
  {
    title: 'Når støttefôring er nødvendig',
    text: 'Når en kattunge går ned i vekt eller ikke legger på seg, ikke får tak i patten, eller mor har for lite melk eller ikke kan gi die. En nedkjølt kattunge skal ikke mates før den er varmet opp.',
  },
  {
    title: 'Valg av morsmelkerstatning',
    text: 'Bruk en morsmelkerstatning som er laget for kattunger. Kumelk dekker ikke behovet.',
  },
  {
    title: 'Tilberedning og oppbevaring',
    text: 'Bland nøyaktig etter anvisningen på pakken. Lag helst fersk blanding, oppbevar ferdig blanding i kjøleskap så lenge produsenten oppgir, og kast rester som har vært varmet opp.',
  },
  {
    title: 'Melkens temperatur',
    text: 'Melken skal være kroppsvarm, omtrent 37–38 °C. Kjenn på innsiden av håndleddet før du gir den.',
  },
  {
    title: 'Mengde',
    text: 'Beregn mengden ut fra kattungens vekt og produktets anvisning, og fordel den på mange små måltider. Vei kattungen for å se at den legger på seg.',
  },
  {
    title: 'Fôringshyppighet',
    text: 'Nyfødte trenger mat omtrent hver 2.–3. time, også om natten. Mellomrommene økes gradvis etter hvert som kattungen vokser.',
  },
  {
    title: 'Rengjøring av utstyr',
    text: 'Vask og skyll flaske, tåte og sprøyte etter hvert måltid, og kok eller steriliser utstyret jevnlig.',
  },
  {
    title: 'Risiko for aspirasjon og overfôring',
    text: 'Mat kattungen liggende på magen med hodet litt hevet, aldri på ryggen, og la den suge selv. Bruk helst tåteflaske – med sprøyte kan melk havne i luftveiene. Kommer det melk ut av nesen, stopper du og kontakter veterinær. Oppblåst mage, gulping eller diaré kan bety for store måltider.',
  },
  {
    title: 'Stimulering av urinering og avføring',
    text: 'Gjør ikke mor det selv, masserer du mage og bakpart forsiktig med fuktig, lunken bomull etter hvert måltid, til kattungen har tisset og gjort fra seg.',
  },
];

const feedingPositions = [
  { title: 'Riktig stilling', text: 'Kattungen ligger på magen i naturlig diestilling.', good: true },
  { title: 'Feil stilling', text: 'Unngå mating på ryggen på grunn av aspirasjonsfare.', good: false },
];

const feedingWarning =
  'Melk skal aldri presses inn i munnen på en kattunge som ikke svelger normalt. Sondefôring krever praktisk opplæring fra veterinær.';

const kittenComplications = [
  { name: 'Hypotermi', signs: 'Nedkjøling, svak sugerefleks' },
  { name: 'Hypoglykemi', signs: 'Svakhet, skjelvinger, slapphet' },
  { name: 'Dehydrering', signs: 'Dårlig allmenntilstand, manglende vektøkning' },
  { name: 'Fading Kitten Syndrome', signs: 'Gradvis svekkelse, manglende diegivning' },
  { name: 'Neonatal isoerytrolyse', signs: 'Mørk urin, gulsott, svakhet' },
  { name: 'Ganespalte', signs: 'Melk fra nesen, problemer med å die' },
  { name: 'Navleinfeksjon', signs: 'Rødhet, hevelse, puss' },
  { name: 'Aspirasjon', signs: 'Melk fra nesen, pustevansker' },
  { name: 'Sepsis', signs: 'Slapphet, temperaturforstyrrelser, rask forverring' },
  { name: 'Medfødte misdannelser', signs: 'Varierende symptomer' },
  { name: 'Forstoppelse', signs: 'Manglende avføring, oppblåst buk' },
  { name: 'Diaré', signs: 'Løs avføring, risiko for dehydrering' },
];

const fadingKittenNote =
  'Fading Kitten Syndrome er en samlebetegnelse for svekkelse hos nyfødte, ikke én bestemt sykdom.';

const kittenComplicationAdvice =
  'Ser du slike tegn hos en kattunge, hold den varm og kontakt veterinær. Nyfødte kan bli raskt dårligere.';

const motherComplications = [
  { name: 'Mastitt (jurbetennelse)', signs: 'Varme, harde, røde eller smertefulle jur' },
  { name: 'Metritt (livmorbetennelse)', signs: 'Feber, illeluktende utflod, slapphet' },
  { name: 'Tilbakeholdt foster', signs: 'Uro, vedvarende rier, sykdomstegn' },
  { name: 'Tilbakeholdt morkake', signs: 'Kan gi unormal utflod og infeksjon' },
  { name: 'Eklampsi (kalsiummangel)', signs: 'Uro, pesing, skjelvinger, kramper' },
  { name: 'Agalakti', signs: 'Manglende melkeproduksjon' },
  { name: 'Hypogalakti', signs: 'Utilstrekkelig melkeproduksjon' },
  { name: 'Livmorprolaps', signs: 'Vev som kommer ut av fødselsåpningen' },
  { name: 'Blødning', signs: 'Kraftig eller vedvarende frisk blødning' },
  { name: 'Avvisning av kattungene', signs: 'Manglende stell eller diegivning' },
];

const motherDischargeNote =
  'Mørkerød eller brunlig, luktfri utflod kan være normalt etter fødselen. Illeluktende utflod, betydelig blødning eller redusert allmenntilstand skal vurderes av veterinær.';

const acuteSigns = [
  'Mor har kraftige pressveer i 20–30 minutter uten at en kattunge fødes.',
  'En synlig kattunge sitter fast uten fremgang.',
  'Det kommer mørkegrønn utflod før første kattunge.',
  'Mor har kraftig eller vedvarende frisk blødning.',
  'Mor kollapser, får kramper eller har sterke smerter.',
  'Mor har feber og redusert allmenntilstand.',
  'En kattunge ikke puster eller har pustevansker.',
  'En kattunge er svært slapp, kald eller ikke klarer å die.',
];

const acuteNote =
  'Grensene er satt forsiktig: de sier når du skal ringe veterinær, ikke hvor lenge det er trygt å vente.';

/** Sources shown at the bottom of a section; a section without an entry shows none. */
const sectionSources: Record<string, { label: string; url: string }[]> = {
  pregnancy: [
    { label: 'VCA Animal Hospitals: Pregnancy and Labor in Cats', url: 'https://vcahospitals.com/know-your-pet/pregnancy-and-parturition-in-cats' },
  ],
  colostrum: [
    { label: 'VCA Animal Hospitals: Raising Kittens', url: 'https://vcahospitals.com/know-your-pet/kitten-raising-kittens' },
  ],
};

const lastReviewed = '20. desember 2026';
const reviewStatus =
  'Guiden er ikke kvalitetssikret av veterinær ennå. Den er et hjelpemiddel og erstatter ikke råd fra veterinær.';

const printSources = (key: string) =>
  sectionSources[key]?.length
    ? `<p class="sources"><strong>Kilder:</strong> ${sectionSources[key].map(source => `${source.label} (${source.url})`).join('; ')}</p>`
    : '';

function SectionSources({ sectionKey }: { sectionKey: string }) {
  const sources = sectionSources[sectionKey];
  if (!sources?.length) return null;
  return (
    <div className="border-t pt-3 text-xs text-muted-foreground">
      <p className="font-medium mb-1">Kilder</p>
      <ul className="space-y-1">
        {sources.map(source => (
          <li key={source.url}>
            <a href={source.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 break-words">
              {source.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

const li = (items: string[]) => items.map(item => `<li>${item.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</li>`).join('');

export function BirthGuide({ 
  notes = '', 
  onNotesChange,
  checklist = {},
  onChecklistChange,
  vetPhone: initialVetPhone = '',
  onVetPhoneChange,
  weightHref = '/litters',
}: BirthGuideProps) {
  const weightLinkLabel = weightHref === '/litters'
    ? 'Gå til kullene for å registrere vekt'
    : 'Åpne vektregistreringen for kullet';
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    emergencyTop: true,
    pregnancy: false,
    preparation: false,
    signs: false,
    phases: false,
    pause: false,
    presentation: false,
    resuscitation: false,
    temperature: false,
    colostrum: false,
    feeding: false,
    kittenComplications: false,
    motherComplications: false,
    afterBirth: false,
    postBirth: false,
    weight: false,
    challenges: false,
    emergency: false,
    notes: false,
  });
  const printRef = useRef<HTMLDivElement>(null);
  const { profile, loading: profileLoading, updateProfile } = useProfile();
  const [vetPhone, setVetPhone] = useState(initialVetPhone);
  const savedVetPhone = profile?.vet_phone ?? null;

  // The number is saved on the breeder's profile, so it is the same in every litter.
  useEffect(() => {
    if (savedVetPhone !== null) setVetPhone(savedVetPhone);
  }, [savedVetPhone]);

  const changeVetPhone = (value: string) => {
    setVetPhone(value);
    onVetPhoneChange?.(value);
  };

  const saveVetPhone = async () => {
    const value = vetPhone.trim() || null;
    if (profileLoading || value === savedVetPhone) return;
    const { error } = await updateProfile({ vet_phone: value });
    if (error) toast.error('Kunne ikke lagre telefonnummeret. Prøv igjen.');
    else toast.success(value ? 'Telefonnummeret er lagret' : 'Telefonnummeret er fjernet');
  };

  const vetPhoneHref = `tel:${vetPhone.replace(/[^\d+]/g, '')}`;
  const resuscitationRef = useRef<HTMLDivElement>(null);

  const openResuscitation = () => {
    setOpenSections(prev => ({ ...prev, resuscitation: true }));
    requestAnimationFrame(() => resuscitationRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleChecklistToggle = (key: string) => {
    if (onChecklistChange) {
      onChecklistChange({ ...checklist, [key]: !checklist[key] });
    }
  };

  const handlePrint = () => {
    const printContent = printRef.current;
    if (!printContent) return;

    const printWindow = window.open('', '', 'height=800,width=800');
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Fødselsguide - Katt</title>
          <style>
            body { 
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; 
              padding: 20px; 
              max-width: 800px; 
              margin: 0 auto;
              line-height: 1.6;
            }
            h1 { font-size: 24px; margin-bottom: 20px; border-bottom: 2px solid #000; padding-bottom: 10px; }
            h2 { font-size: 18px; margin-top: 24px; margin-bottom: 12px; color: #333; }
            h3 { font-size: 14px; margin-top: 16px; margin-bottom: 8px; }
            ul { padding-left: 20px; margin: 8px 0; }
            li { margin: 4px 0; }
            table { border-collapse: collapse; width: 100%; margin: 8px 0; }
            th, td { border: 1px solid #ccc; padding: 6px 8px; text-align: left; vertical-align: top; font-size: 13px; }
            th { white-space: nowrap; }
            .section { margin-bottom: 20px; page-break-inside: avoid; }
            .alert { background: #fff3cd; padding: 12px; border-radius: 4px; margin: 12px 0; border-left: 4px solid #ffc107; }
            .emergency { background: #f8d7da; padding: 12px; border-radius: 4px; margin: 12px 0; border-left: 4px solid #dc3545; }
            .sources { font-size: 11px; color: #555; }
            ol { padding-left: 20px; margin: 8px 0; }
            .notes-section { background: #f8f9fa; padding: 16px; border-radius: 4px; margin-top: 20px; }
            .checklist-item { display: flex; align-items: center; gap: 8px; margin: 4px 0; }
            .checkbox { width: 14px; height: 14px; border: 1px solid #000; display: inline-block; }
            .checkbox.checked::after { content: '✓'; }
            @media print {
              body { padding: 0; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <h1>🐾 Fødselsguide – Katt</h1>

          <div class="section emergency">
            <h2>Når må veterinær kontaktes?</h2>
            <h3>Akutte faresignaler – kontakt veterinær umiddelbart dersom:</h3>
            <ul>${li(acuteSigns)}</ul>
            <p><strong>Veterinærvakt:</strong> ${vetPhone || '________________'}</p>
            <p><em>${acuteNote}</em></p>
          </div>
          
          <div class="section">
            <h2>1. Drektighet og tidslinje</h2>
            <p>Gjennomsnittlig drektighet er ca. 65 dager. Beregnet termin er veiledende, særlig ved paring over flere dager.</p>
            <table>
              <tr><th>Uke 1–2</th><td>Befruktning og tidlig embryoutvikling.</td></tr>
              <tr><th>Uke 3</th><td>Pattene kan bli større og rosa. Drektighet kan undersøkes med ultralyd.</td></tr>
              <tr><th>Uke 4–5</th><td>Økende bukomfang og endret appetitt.</td></tr>
              <tr><th>Uke 6</th><td>Økende ernæringsbehov.</td></tr>
              <tr><th>Uke 7</th><td>Fødekasse og fødselsutstyr klargjøres.</td></tr>
              <tr><th>Uke 8</th><td>Fosterbevegelser kan være synlige. Røntgen kan vurderes for å fastslå antall fostre.</td></tr>
              <tr><th>Fra dag 60</th><td>Tettere oppfølging av hunnkatten.</td></tr>
              <tr><th>Dag 65–66</th><td>Omtrentlig forventet termin.</td></tr>
              <tr><th>Over dag 70</th><td>Kontakt veterinær for vurdering.</td></tr>
            </table>
            <h3>Fôring under drektighet og diegivning</h3>
            <p>Behovet for næring øker gradvis utover i drektigheten og er størst mens hun gir die. Gi et fullverdig fôr som er beregnet for reproduksjon og vekst (ofte merket for kattunger), og la henne spise etter appetitt.</p>
            <h3>Ikke ekstra kalsium uten veterinærens anbefaling</h3>
            <p>Et fullverdig fôr dekker behovet. Ekstra kalsium kan forstyrre kroppens egen regulering og gi problemer rundt fødsel og diegivning.</p>
            <h3>Ultralyd og røntgen</h3>
            <p>Ultralyd kan bekrefte drektighet tidlig og vise om fostrene lever, men er lite egnet til å telle dem. Røntgen brukes sent i drektigheten, når skjelettene er synlige, for å fastslå antall fostre.</p>
            <h3>Tegn på abort, fosterresorpsjon og komplikasjoner</h3>
            <p>Kontakt veterinær ved blodig eller illeluktende utflod, feber, sløvhet, dårlig matlyst, eller dersom buken blir mindre. Tidlig tap av fostre kan også skje uten synlige tegn.</p>
            <h3>Blodtype hos foreldredyrene</h3>
            <p>Får en hunnkatt med blodtype B kattunger med type A eller AB, kan råmelken hennes bryte ned kattungenes røde blodceller (neonatal isoerytrolyse). Blodtypen til begge foreldredyrene bør derfor være kjent før paring. Rådfør deg med veterinær ved risikokombinasjoner.</p>
          </div>

          <div class="section">${printSources('pregnancy')}</div>

          <div class="section">
            <h2>2. Før fødsel (forberedelser)</h2>
            <h3>🧺 Fødekasse</h3>
            <ul>
              <li>Rolig, lunt, trekkfritt sted</li>
              <li>Romtemperatur ca. 23 °C</li>
              <li>Kattungenes liggeområde må være varmere enn rommet – nyfødte klarer ikke å holde varmen selv</li>
              <li>Høye nok kanter slik at mor føler seg trygg</li>
              <li>Flere lag engangsunderlag/håndklær/fleece</li>
            </ul>
            
            <h3>🧰 Utstyr (sjekkliste)</h3>
            <ul>
              <li>☐ Engangsunderlag</li>
              <li>☐ Rene håndklær</li>
              <li>☐ Saks (renset)</li>
              <li>☐ Ren tråd til avbinding av navlestreng</li>
              <li>☐ Bomull / papir</li>
              <li>☐ Kjøkkenvekt (gram)</li>
              <li>☐ Desinfeksjon (mild)</li>
              <li>☐ Termometer</li>
              <li>☐ Notatark / logg</li>
              <li>☐ Morsmelkerstatning + tåteflaske for kattunger (evt. 1 ml sprøyte)</li>
              <li>☐ Veterinærens telefonnummer</li>
            </ul>
          </div>
          
          <div class="section">
            <h2>3. Tegn på at fødselen nærmer seg</h2>
            <h3>Tidlige tegn</h3>
            <ul>
              <li>Økt kontaktbehov</li>
              <li>Trekker seg unna</li>
              <li>Graving og redebygging</li>
              <li>Endret appetitt</li>
              <li>Hyppig vasking bak</li>
              <li>Melk i jurene</li>
              <li>Uro og pesing</li>
            </ul>
            <p><em>👉 Dette kan vare fra timer til 1–2 døgn. Fall i kroppstemperatur kan forekomme (ofte < 37,8 °C), men er ikke et pålitelig tegn hos alle hunnkatter.</em></p>
            <h3>Tegn på at fødselen er i gang</h3>
            <ul>
              <li>Regelmessige sammentrekninger</li>
              <li>Synlige pressveer</li>
              <li>Fostervann eller fosterblære</li>
              <li>Økende intensitet i riene</li>
              <li>Kattunge synlig i fødselsåpningen</li>
              <li>Aktiv pressing</li>
            </ul>
            <p>Ikke alle hunnkatter viser tydelige tegn før fødselen. Enkelte spiser og oppfører seg normalt helt frem til de første riene.</p>
          </div>
          
          <div class="section">
            <h2>4. Fødselens faser</h2>
            ${birthPhases.map(phase => `<h3>🔹 ${phase.title}</h3><p>${phase.text}<br><em>${phase.duration}</em></p>`).join('')}
            <div class="emergency">
              <strong>⚠️ Kontakt veterinær hvis:</strong>
              <ul>${li(phaseVetSigns)}</ul>
            </div>
          </div>

          <div class="section">
            <h2>5. Normal fødselspause eller risvekkelse?</h2>
            <table>
              <tr><th>Normal fødselspause</th><th>Mulig fødselskomplikasjon</th></tr>
              ${normalPause.map((item, i) => `<tr><td>${item}</td><td>${possibleComplication[i] ?? ''}</td></tr>`).join('')}
            </table>
            <p>${pauseText}</p>
            ${inertiaTypes.map(type => `<p><strong>${type.title}:</strong> ${type.text}</p>`).join('')}
            <div class="emergency"><strong>⚠️ ${inertiaWarning}</strong></div>
          </div>

          <div class="section">
            <h2>6. Fosterstilling og fødselskomplikasjoner</h2>
            <table>
              ${presentations.map(row => `<tr><th>${row.position}</th><td>${row.note}</td></tr>`).join('')}
            </table>
            ${birthComplications.map(item => `<p><strong>${item.title}:</strong> ${item.text}</p>`).join('')}
            <div class="emergency"><strong>⚠️ ${complicationWarning}</strong></div>
          </div>

          <div class="section">
            <h2>7. Mottak av nyfødt kattunge</h2>
            <p>Dersom mor ikke selv tar hånd om kattungen:</p>
            <ol>${li(newbornSteps)}</ol>
            <div class="emergency"><strong>⚠️ ${newbornWarning}</strong></div>
            <h3>Navlestreng</h3>
            <p>${cordText}</p>
            <h3>🐈‍⬛ Mor</h3>
            <ul>${li(motherAfterKitten)}</ul>
          </div>

          <div class="section emergency">
            <h2>8. Gjenoppliving av nyfødt kattunge</h2>
            ${resuscitation.map(item => `<p><strong>${item.title}:</strong> ${item.text}</p>`).join('')}
          </div>

          <div class="section">
            <h2>9. Temperatur hos nyfødte kattunger</h2>
            <p>${temperatureIntro}</p>
            <table>
              <tr><th>Alder</th><th>Veiledende temperatur i oppvarmet liggeområde</th></tr>
              ${nestTemperatures.map(row => `<tr><td>${row.age}</td><td>${row.temp}</td></tr>`).join('')}
            </table>
            <p>${temperatureText}</p>
            ${temperatureSigns.map(item => `<p><strong>${item.title}:</strong> ${item.text}</p>`).join('')}
            <div class="emergency"><strong>⚠️ ${temperatureWarning}</strong></div>
          </div>

          <div class="section">
            <h2>10. Råmelk, diegivning og blodtype</h2>
            <p>${colostrumText}</p>
            <h3>Neonatal isoerytrolyse (NI)</h3>
            ${isoerythrolysis.map(text => `<p>${text}</p>`).join('')}
            <div class="emergency"><strong>⚠️ ${isoerythrolysisWarning}</strong></div>
            ${printSources('colostrum')}
          </div>

          <div class="section">
            <h2>11. Fødselsvekt og vektutvikling</h2>
            ${weightTexts.map(text => `<p>${text}</p>`).join('')}
            <p>${weightBreedNote}</p>
            <div class="alert"><strong>${weightWarning}</strong></div>
          </div>

          <div class="section">
            <h2>12. Støttefôring</h2>
            ${supportFeeding.map(item => `<p><strong>${item.title}:</strong> ${item.text}</p>`).join('')}
            ${feedingPositions.map(item => `<p><strong>${item.title}:</strong> ${item.text}</p>`).join('')}
            <div class="emergency"><strong>⚠️ ${feedingWarning}</strong></div>
          </div>

          <div class="section">
            <h2>13. Komplikasjoner hos kattungene</h2>
            <table>
              <tr><th>Tilstand</th><th>Typiske tegn</th></tr>
              ${kittenComplications.map(row => `<tr><td>${row.name}</td><td>${row.signs}</td></tr>`).join('')}
            </table>
            <p>${fadingKittenNote}</p>
            <p><strong>${kittenComplicationAdvice}</strong></p>
          </div>

          <div class="section">
            <h2>14. Komplikasjoner hos mor etter fødsel</h2>
            <table>
              <tr><th>Tilstand</th><th>Tegn man bør være oppmerksom på</th></tr>
              ${motherComplications.map(row => `<tr><td>${row.name}</td><td>${row.signs}</td></tr>`).join('')}
            </table>
            <p>${motherDischargeNote}</p>
          </div>

          <div class="section emergency">
            <h2>15. Når må veterinær kontaktes?</h2>
            <h3>Akutte faresignaler – kontakt veterinær umiddelbart dersom:</h3>
            <ul>${li(acuteSigns)}</ul>
            <p><strong>Veterinærvakt:</strong> ${vetPhone || '________________'}</p>
            <p><em>${acuteNote}</em></p>
            <h3>Kattunge puster ikke</h3>
            <ul>
              <li>Ring veterinær med en gang og følg «8. Gjenoppliving av nyfødt kattunge»</li>
            </ul>
            <h3>Kattunge er kald</h3>
            <ul>
              <li>Varm den opp gradvis – mot huden din eller med en varmekilde pakket inn i håndkle</li>
              <li>Ikke gi mat før den er varm igjen</li>
              <li>Ring veterinær hvis den ikke kvikner til</li>
            </ul>
          </div>

          <div class="section">
            <h2>16. Rett etter fødsel</h2>
            <h3>Sjekk at alle kattunger:</h3>
            <ul>
              <li>☐ Suger</li>
              <li>☐ Er varme</li>
              <li>☐ Har økende vekt</li>
            </ul>
            
            <h3>Sjekk mor:</h3>
            <ul>
              <li>☐ Spiser</li>
              <li>☐ Er rolig</li>
              <li>☐ Ikke har illeluktende utflod</li>
            </ul>
            
            <p><strong>📌 Vei kattungene morgen og kveld den første uken – deretter daglig til samme tidspunkt</strong></p>
          </div>
          
          <div class="section">
            <h2>17. Vanlige utfordringer</h2>
            <ul>
              <li>Kattunge finner ikke patten</li>
              <li>En henger etter i vekt</li>
              <li>Mor har lite melk</li>
              <li>Urolig mor</li>
              <li>Store kull / små kattunger</li>
            </ul>
            <p><strong>👉 Tiltak:</strong> ekstra oppfølging, bytte på patter og eventuelt støttefôring (se del 12)</p>
          </div>
          
          
          ${notes ? `<div class="notes-section"><h2>📝 Mine notater</h2><p>${notes.replace(/\n/g, '<br>')}</p></div>` : ''}
          
          <div class="section">
            <h2>Faglig kvalitetssikring</h2>
            <p>Sist faglig oppdatert: ${lastReviewed}</p>
            <p>${reviewStatus}</p>
          </div>

          <div class="section" style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <p><em><strong>Viktig påminnelse:</strong> De fleste katter klarer fødselen helt selv. Din viktigste jobb er å være forberedt, observere, og gripe inn kun når nødvendig.</em></p>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  const pregnancyTimeline = [
    { when: 'Uke 1–2', what: 'Befruktning og tidlig embryoutvikling.' },
    { when: 'Uke 3', what: 'Pattene kan bli større og rosa. Drektighet kan undersøkes med ultralyd.' },
    { when: 'Uke 4–5', what: 'Økende bukomfang og endret appetitt.' },
    { when: 'Uke 6', what: 'Økende ernæringsbehov.' },
    { when: 'Uke 7', what: 'Fødekasse og fødselsutstyr klargjøres.' },
    { when: 'Uke 8', what: 'Fosterbevegelser kan være synlige. Røntgen kan vurderes for å fastslå antall fostre.' },
    { when: 'Fra dag 60', what: 'Tettere oppfølging av hunnkatten.' },
    { when: 'Dag 65–66', what: 'Omtrentlig forventet termin.' },
    { when: 'Over dag 70', what: 'Kontakt veterinær for vurdering.' },
  ];

  const pregnancyTopics = [
    { title: 'Fôring under drektighet og diegivning', text: 'Behovet for næring øker gradvis utover i drektigheten og er størst mens hun gir die. Gi et fullverdig fôr som er beregnet for reproduksjon og vekst (ofte merket for kattunger), og la henne spise etter appetitt.' },
    { title: 'Ikke ekstra kalsium uten veterinærens anbefaling', text: 'Et fullverdig fôr dekker behovet. Ekstra kalsium kan forstyrre kroppens egen regulering og gi problemer rundt fødsel og diegivning.' },
    { title: 'Ultralyd og røntgen', text: 'Ultralyd kan bekrefte drektighet tidlig og vise om fostrene lever, men er lite egnet til å telle dem. Røntgen brukes sent i drektigheten, når skjelettene er synlige, for å fastslå antall fostre.' },
    { title: 'Tegn på abort, fosterresorpsjon og komplikasjoner', text: 'Kontakt veterinær ved blodig eller illeluktende utflod, feber, sløvhet, dårlig matlyst, eller dersom buken blir mindre. Tidlig tap av fostre kan også skje uten synlige tegn.' },
    { title: 'Blodtype hos foreldredyrene', text: 'Får en hunnkatt med blodtype B kattunger med type A eller AB, kan råmelken hennes bryte ned kattungenes røde blodceller (neonatal isoerytrolyse). Blodtypen til begge foreldredyrene bør derfor være kjent før paring. Rådfør deg med veterinær ved risikokombinasjoner.' },
  ];

  const equipmentChecklist = [
    { key: 'pads', label: 'Engangsunderlag' },
    { key: 'towels', label: 'Rene håndklær' },
    { key: 'scissors', label: 'Saks (renset)' },
    { key: 'thread', label: 'Ren tråd til avbinding av navlestreng' },
    { key: 'cotton', label: 'Bomull / papir' },
    { key: 'scale', label: 'Kjøkkenvekt (gram)' },
    { key: 'disinfectant', label: 'Desinfeksjon (mild)' },
    { key: 'thermometer', label: 'Termometer' },
    { key: 'notepad', label: 'Notatark / logg' },
    { key: 'formula', label: 'Morsmelkerstatning + tåteflaske for kattunger (evt. 1 ml sprøyte)' },
    { key: 'vetphone', label: 'Veterinærens telefonnummer' },
  ];

  const SectionHeader = ({ 
    icon: Icon, 
    title, 
    sectionKey,
    variant = 'default'
  }: { 
    icon: React.ElementType; 
    title: string; 
    sectionKey: string;
    variant?: 'default' | 'warning' | 'emergency';
  }) => (
    <CollapsibleTrigger asChild>
      <button
        onClick={() => toggleSection(sectionKey)}
        className={cn(
          "w-full flex items-center justify-between p-4 rounded-lg text-left transition-colors",
          variant === 'emergency' && "bg-destructive/10 hover:bg-destructive/20",
          variant === 'warning' && "bg-yellow-500/10 hover:bg-yellow-500/20",
          variant === 'default' && "bg-accent/50 hover:bg-accent"
        )}
      >
        <div className="flex items-center gap-3">
          <Icon className={cn(
            "h-5 w-5",
            variant === 'emergency' && "text-destructive",
            variant === 'warning' && "text-yellow-600",
            variant === 'default' && "text-primary"
          )} />
          <span className="font-semibold">{title}</span>
        </div>
        {openSections[sectionKey] ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        )}
      </button>
    </CollapsibleTrigger>
  );

  const emergencyContent = (
    <div className="space-y-3">
      <div className="bg-destructive/10 border border-destructive/20 p-4 rounded-lg">
        <h4 className="font-medium mb-2">Akutte faresignaler – kontakt veterinær umiddelbart dersom:</h4>
        <ul className="space-y-2 text-sm">
          {acuteSigns.map(sign => (
            <li key={sign} className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
              <span>{sign}</span>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h4 className="font-medium mb-2">Veterinærvakt</h4>
        {vetPhone.trim() ? (
          <Button asChild variant="destructive" className="min-h-11 h-auto whitespace-normal py-2">
            <a href={vetPhoneHref}>
              <Phone className="h-4 w-4 mr-2 shrink-0" />
              Ring veterinær: {vetPhone}
            </a>
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">
            Du har ikke lagret noe nummer ennå. Legg det inn under «2. Før fødsel (forberedelser)».
          </p>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{acuteNote}</p>
    </div>
  );

  return (
    <div ref={printRef} className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Baby className="h-6 w-6 text-primary" />
          <h2 className="text-xl font-bold">Fødselsguide</h2>
        </div>
        <Button onClick={handlePrint} variant="outline" size="sm">
          <Printer className="h-4 w-4 mr-2" />
          Skriv ut PDF
        </Button>
      </div>

      <p className="text-sm text-muted-foreground">
        Komplett guide for drektighet og fødsel. Klikk på seksjonene for å utvide.
      </p>

      {/* Emergency summary, also repeated as section 15 */}
      <Collapsible open={openSections.emergencyTop}>
        <SectionHeader icon={Stethoscope} title="Når må veterinær kontaktes?" sectionKey="emergencyTop" variant="emergency" />
        <CollapsibleContent className="px-4 pb-4 mt-4">
          {emergencyContent}
        </CollapsibleContent>
      </Collapsible>

      <Button onClick={openResuscitation} variant="destructive" className="w-full min-h-11 whitespace-normal h-auto py-2">
        <AlertTriangle className="h-4 w-4 mr-2 shrink-0" />
        Akutt: kattunge puster ikke
      </Button>

      {/* Section 1: Pregnancy and timeline */}
      <Collapsible open={openSections.pregnancy}>
        <SectionHeader icon={Calendar} title="1. Drektighet og tidslinje" sectionKey="pregnancy" />
        <CollapsibleContent className="px-4 pb-4 space-y-4">
          <p className="text-sm text-muted-foreground mt-4">
            Gjennomsnittlig drektighet er ca. 65 dager. Beregnet termin er veiledende, særlig ved paring over flere dager.
          </p>
          <dl className="divide-y rounded-lg border text-sm">
            {pregnancyTimeline.map(row => (
              <div key={row.when} className="grid grid-cols-[6.5rem_1fr] gap-3 p-3">
                <dt className="font-medium">{row.when}</dt>
                <dd className="text-muted-foreground">{row.what}</dd>
              </div>
            ))}
          </dl>
          {pregnancyTopics.map(topic => (
            <div key={topic.title}>
              <h4 className="font-medium mb-1">{topic.title}</h4>
              <p className="text-sm text-muted-foreground">{topic.text}</p>
            </div>
          ))}
          <SectionSources sectionKey="pregnancy" />
        </CollapsibleContent>
      </Collapsible>

      {/* Section 2: Preparation */}
      <Collapsible open={openSections.preparation}>
        <SectionHeader icon={Calendar} title="2. Før fødsel (forberedelser)" sectionKey="preparation" />
        <CollapsibleContent className="px-4 pb-4 space-y-4">
          <div className="mt-4">
            <h4 className="font-medium flex items-center gap-2 mb-2">
              🧺 Fødekasse
            </h4>
            <ul className="space-y-1 text-sm text-muted-foreground ml-6">
              <li>• Rolig, lunt, trekkfritt sted</li>
              <li>• Romtemperatur ca. 23 °C</li>
              <li>• Kattungenes liggeområde må være varmere enn rommet – nyfødte klarer ikke å holde varmen selv</li>
              <li>• Høye nok kanter slik at mor føler seg trygg</li>
              <li>• Flere lag engangsunderlag/håndklær/fleece, men ikke altfor mykt</li>
            </ul>
          </div>

          <div>
            <h4 className="font-medium flex items-center gap-2 mb-3">
              <CheckSquare className="h-4 w-4" /> Utstyr (sjekkliste)
            </h4>
            <div className="space-y-2 ml-6">
              {equipmentChecklist.map(item => (
                <div key={item.key} className="flex items-center gap-3">
                  <Checkbox 
                    id={item.key}
                    checked={checklist[item.key] || false}
                    onCheckedChange={() => handleChecklistToggle(item.key)}
                  />
                  <label 
                    htmlFor={item.key} 
                    className={cn(
                      "text-sm cursor-pointer",
                      checklist[item.key] && "line-through text-muted-foreground"
                    )}
                  >
                    {item.label}
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-medium flex items-center gap-2 mb-2">
              <Phone className="h-4 w-4" /> Veterinærens telefonnummer
            </h4>
            <input
              type="tel"
              value={vetPhone}
              onChange={(e) => changeVetPhone(e.target.value)}
              onBlur={saveVetPhone}
              aria-label="Veterinærens telefonnummer"
              placeholder="Legg inn telefonnummer..."
              className="w-full max-w-xs min-h-11 px-3 py-2 text-sm border rounded-md bg-background"
            />
            <p className="text-xs text-muted-foreground mt-1">Lagres på profilen din og vises under «Når må veterinær kontaktes?».</p>
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Section 3: Signs of birth */}
      <Collapsible open={openSections.signs}>
        <SectionHeader icon={Thermometer} title="3. Tegn på at fødselen nærmer seg" sectionKey="signs" />
        <CollapsibleContent className="px-4 pb-4">
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="bg-accent/30 p-3 rounded-lg">
              <h4 className="font-medium mb-2">Tidlige tegn</h4>
              <ul className="space-y-1 text-sm text-muted-foreground ml-4">
                <li>• Økt kontaktbehov</li>
                <li>• Trekker seg unna</li>
                <li>• Graving og redebygging</li>
                <li>• Endret appetitt</li>
                <li>• Hyppig vasking bak</li>
                <li>• Melk i jurene</li>
                <li>• Uro og pesing</li>
              </ul>
            </div>
            <div className="bg-blue-500/10 p-3 rounded-lg">
              <h4 className="font-medium mb-2">Tegn på at fødselen er i gang</h4>
              <ul className="space-y-1 text-sm text-muted-foreground ml-4">
                <li>• Regelmessige sammentrekninger</li>
                <li>• Synlige pressveer</li>
                <li>• Fostervann eller fosterblære</li>
                <li>• Økende intensitet i riene</li>
                <li>• Kattunge synlig i fødselsåpningen</li>
                <li>• Aktiv pressing</li>
              </ul>
            </div>
          </div>
          <p className="text-sm text-muted-foreground mt-3 italic">
            👉 De tidlige tegnene kan vare fra timer til 1–2 døgn. Fall i kroppstemperatur kan forekomme (ofte &lt; 37,8 °C), men er ikke et pålitelig tegn hos alle hunnkatter.
          </p>
          <p className="text-sm font-medium bg-accent/50 p-3 rounded-lg mt-3">
            Ikke alle hunnkatter viser tydelige tegn før fødselen. Enkelte spiser og oppfører seg normalt helt frem til de første riene.
          </p>
        </CollapsibleContent>
      </Collapsible>

      {/* Section 4: Birth phases */}
      <Collapsible open={openSections.phases}>
        <SectionHeader icon={Clock} title="4. Fødselens faser" sectionKey="phases" />
        <CollapsibleContent className="px-4 pb-4 space-y-4 mt-4">
          {birthPhases.map(phase => (
            <div key={phase.title} className="bg-blue-500/10 p-3 rounded-lg">
              <h4 className="font-medium mb-2">🔹 {phase.title}</h4>
              <p className="text-sm text-muted-foreground">{phase.text}</p>
              <p className="text-sm font-medium mt-2">{phase.duration}</p>
            </div>
          ))}

          <div className="bg-destructive/10 border border-destructive/20 p-3 rounded-lg">
            <h4 className="font-medium text-destructive mb-2 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" /> Kontakt veterinær hvis:
            </h4>
            <ul className="space-y-1 text-sm ml-4">
              {phaseVetSigns.map(sign => <li key={sign}>• {sign}</li>)}
            </ul>
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Section 5: Pause or uterine inertia */}
      <Collapsible open={openSections.pause}>
        <SectionHeader icon={Clock} title="5. Normal fødselspause eller risvekkelse?" sectionKey="pause" variant="warning" />
        <CollapsibleContent className="px-4 pb-4 space-y-4 mt-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="bg-accent/30 p-3 rounded-lg">
              <h4 className="font-medium mb-2">Normal fødselspause</h4>
              <ul className="space-y-1 text-sm text-muted-foreground ml-4">
                {normalPause.map(item => <li key={item}>• {item}</li>)}
              </ul>
            </div>
            <div className="bg-yellow-500/10 p-3 rounded-lg">
              <h4 className="font-medium mb-2">Mulig fødselskomplikasjon</h4>
              <ul className="space-y-1 text-sm text-muted-foreground ml-4">
                {possibleComplication.map(item => <li key={item}>• {item}</li>)}
              </ul>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">{pauseText}</p>
          {inertiaTypes.map(type => (
            <div key={type.title}>
              <h4 className="font-medium mb-1">{type.title}</h4>
              <p className="text-sm text-muted-foreground">{type.text}</p>
            </div>
          ))}
          <p className="text-sm font-medium bg-destructive/10 border border-destructive/20 p-3 rounded-lg flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
            <span>{inertiaWarning}</span>
          </p>
        </CollapsibleContent>
      </Collapsible>

      {/* Section 6: Presentation and complications */}
      <Collapsible open={openSections.presentation}>
        <SectionHeader icon={AlertTriangle} title="6. Fosterstilling og fødselskomplikasjoner" sectionKey="presentation" variant="warning" />
        <CollapsibleContent className="px-4 pb-4 space-y-4 mt-4">
          <dl className="divide-y rounded-lg border text-sm">
            {presentations.map(row => (
              <div key={row.position} className="grid grid-cols-[7.5rem_1fr] gap-3 p-3">
                <dt className="font-medium">{row.position}</dt>
                <dd className="text-muted-foreground">{row.note}</dd>
              </div>
            ))}
          </dl>
          {birthComplications.map(item => (
            <div key={item.title}>
              <h4 className="font-medium mb-1">{item.title}</h4>
              <p className="text-sm text-muted-foreground">{item.text}</p>
            </div>
          ))}
          <p className="text-sm font-medium bg-destructive/10 border border-destructive/20 p-3 rounded-lg flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
            <span>{complicationWarning}</span>
          </p>
        </CollapsibleContent>
      </Collapsible>

      {/* Section 7: Receiving the newborn kitten */}
      <Collapsible open={openSections.afterBirth}>
        <SectionHeader icon={Baby} title="7. Mottak av nyfødt kattunge" sectionKey="afterBirth" />
        <CollapsibleContent className="px-4 pb-4 space-y-4 mt-4">
          <div>
            <h4 className="font-medium mb-2">Dersom mor ikke selv tar hånd om kattungen:</h4>
            <ol className="space-y-1 text-sm text-muted-foreground ml-6 list-decimal">
              {newbornSteps.map(step => <li key={step}>{step}</li>)}
            </ol>
          </div>
          <p className="text-sm font-medium bg-destructive/10 border border-destructive/20 p-3 rounded-lg flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
            <span>{newbornWarning}</span>
          </p>
          <div>
            <h4 className="font-medium mb-1">Navlestreng</h4>
            <p className="text-sm text-muted-foreground">{cordText}</p>
          </div>
          <div>
            <h4 className="font-medium mb-2">🐈‍⬛ Mor</h4>
            <ul className="space-y-1 text-sm text-muted-foreground ml-6">
              {motherAfterKitten.map(item => <li key={item}>• {item}</li>)}
            </ul>
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Section 8: Resuscitation */}
      <div ref={resuscitationRef} className="scroll-mt-20">
        <Collapsible open={openSections.resuscitation}>
          <SectionHeader icon={Heart} title="8. Gjenoppliving av nyfødt kattunge" sectionKey="resuscitation" variant="emergency" />
          <CollapsibleContent className="px-4 pb-4 space-y-3 mt-4">
            {resuscitation.map((item, index) => (
              <div key={item.title} className="bg-destructive/10 border border-destructive/20 p-3 rounded-lg">
                <h4 className="font-medium mb-1">{index + 1}. {item.title}</h4>
                <p className="text-sm">{item.text}</p>
              </div>
            ))}
            {vetPhone && (
              <a href={vetPhoneHref} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-destructive underline underline-offset-4">
                <Phone className="h-4 w-4" /> Ring veterinær: {vetPhone}
              </a>
            )}
          </CollapsibleContent>
        </Collapsible>
      </div>

      {/* Section 9: Temperature */}
      <Collapsible open={openSections.temperature}>
        <SectionHeader icon={Thermometer} title="9. Temperatur hos nyfødte kattunger" sectionKey="temperature" />
        <CollapsibleContent className="px-4 pb-4 space-y-4 mt-4">
          <p className="text-sm text-muted-foreground">{temperatureIntro}</p>
          <div>
            <h4 className="font-medium mb-2">Veiledende temperatur i oppvarmet liggeområde</h4>
            <dl className="divide-y rounded-lg border text-sm">
              {nestTemperatures.map(row => (
                <div key={row.age} className="grid grid-cols-2 gap-3 p-3">
                  <dt className="font-medium">{row.age}</dt>
                  <dd className="text-muted-foreground">{row.temp}</dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="text-sm text-muted-foreground">{temperatureText}</p>
          {temperatureSigns.map(item => (
            <div key={item.title}>
              <h4 className="font-medium mb-1">{item.title}</h4>
              <p className="text-sm text-muted-foreground">{item.text}</p>
            </div>
          ))}
          <p className="text-sm font-medium bg-destructive/10 border border-destructive/20 p-3 rounded-lg flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
            <span>{temperatureWarning}</span>
          </p>
        </CollapsibleContent>
      </Collapsible>

      {/* Section 10: Colostrum and blood type */}
      <Collapsible open={openSections.colostrum}>
        <SectionHeader icon={Heart} title="10. Råmelk, diegivning og blodtype" sectionKey="colostrum" />
        <CollapsibleContent className="px-4 pb-4 space-y-4 mt-4">
          <p className="text-sm text-muted-foreground">{colostrumText}</p>
          <div>
            <h4 className="font-medium mb-1">Neonatal isoerytrolyse (NI)</h4>
            {isoerythrolysis.map(text => (
              <p key={text} className="text-sm text-muted-foreground mb-2">{text}</p>
            ))}
          </div>
          <p className="text-sm font-medium bg-destructive/10 border border-destructive/20 p-3 rounded-lg flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
            <span>{isoerythrolysisWarning}</span>
          </p>
          <SectionSources sectionKey="colostrum" />
        </CollapsibleContent>
      </Collapsible>

      {/* Section 11: Weight */}
      <Collapsible open={openSections.weight}>
        <SectionHeader icon={Scale} title="11. Fødselsvekt og vektutvikling" sectionKey="weight" />
        <CollapsibleContent className="px-4 pb-4 space-y-4 mt-4">
          {weightTexts.map(text => (
            <p key={text} className="text-sm text-muted-foreground">{text}</p>
          ))}
          <p className="text-sm bg-accent/30 p-3 rounded-lg">{weightBreedNote}</p>
          <p className="text-sm font-medium bg-yellow-500/10 p-3 rounded-lg flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-yellow-600 mt-0.5 shrink-0" />
            <span>{weightWarning}</span>
          </p>
          <Button asChild variant="outline" className="min-h-11 h-auto whitespace-normal py-2">
            <Link to={weightHref}>
              <Scale className="h-4 w-4 mr-2 shrink-0" />
              {weightLinkLabel}
            </Link>
          </Button>
        </CollapsibleContent>
      </Collapsible>

      {/* Section 12: Support feeding */}
      <Collapsible open={openSections.feeding}>
        <SectionHeader icon={Baby} title="12. Støttefôring" sectionKey="feeding" />
        <CollapsibleContent className="px-4 pb-4 space-y-4 mt-4">
          {supportFeeding.map(item => (
            <div key={item.title}>
              <h4 className="font-medium mb-1">{item.title}</h4>
              <p className="text-sm text-muted-foreground">{item.text}</p>
            </div>
          ))}
          <div className="grid gap-3 sm:grid-cols-2">
            {feedingPositions.map(item => (
              <div key={item.title} className={cn('p-3 rounded-lg', item.good ? 'bg-accent/30' : 'bg-destructive/10')}>
                <h4 className="font-medium mb-1">{item.good ? '✓' : '✕'} {item.title}</h4>
                <p className="text-sm text-muted-foreground">{item.text}</p>
              </div>
            ))}
          </div>
          <p className="text-sm font-medium bg-destructive/10 border border-destructive/20 p-3 rounded-lg flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
            <span>{feedingWarning}</span>
          </p>
          <SectionSources sectionKey="feeding" />
        </CollapsibleContent>
      </Collapsible>

      {/* Section 13: Kitten complications */}
      <Collapsible open={openSections.kittenComplications}>
        <SectionHeader icon={AlertTriangle} title="13. Komplikasjoner hos kattungene" sectionKey="kittenComplications" variant="warning" />
        <CollapsibleContent className="px-4 pb-4 space-y-4 mt-4">
          <p className="text-sm text-muted-foreground">Tilstander og typiske tegn:</p>
          <dl className="divide-y rounded-lg border text-sm">
            {kittenComplications.map(row => (
              <div key={row.name} className="grid gap-1 p-3 sm:grid-cols-[13rem_1fr] sm:gap-3">
                <dt className="font-medium">{row.name}</dt>
                <dd className="text-muted-foreground">{row.signs}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-muted-foreground">{fadingKittenNote}</p>
          <p className="text-sm font-medium bg-yellow-500/10 p-3 rounded-lg">{kittenComplicationAdvice}</p>
          <SectionSources sectionKey="kittenComplications" />
        </CollapsibleContent>
      </Collapsible>

      {/* Section 14: Complications in the mother */}
      <Collapsible open={openSections.motherComplications}>
        <SectionHeader icon={AlertTriangle} title="14. Komplikasjoner hos mor etter fødsel" sectionKey="motherComplications" variant="warning" />
        <CollapsibleContent className="px-4 pb-4 space-y-4 mt-4">
          <p className="text-sm text-muted-foreground">Tilstander og tegn man bør være oppmerksom på:</p>
          <dl className="divide-y rounded-lg border text-sm">
            {motherComplications.map(row => (
              <div key={row.name} className="grid gap-1 p-3 sm:grid-cols-[13rem_1fr] sm:gap-3">
                <dt className="font-medium">{row.name}</dt>
                <dd className="text-muted-foreground">{row.signs}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm font-medium bg-yellow-500/10 p-3 rounded-lg">{motherDischargeNote}</p>
          <SectionSources sectionKey="motherComplications" />
        </CollapsibleContent>
      </Collapsible>

      {/* Section 15: Emergency */}
      <Collapsible open={openSections.emergency}>
        <SectionHeader icon={Stethoscope} title="15. Når må veterinær kontaktes?" sectionKey="emergency" variant="emergency" />
        <CollapsibleContent className="px-4 pb-4 mt-4">
          {emergencyContent}
          <div className="mt-4">
            <h4 className="font-medium mb-2">Kattunge puster ikke</h4>
            <ul className="space-y-1 text-sm text-muted-foreground ml-6">
              <li>• Ring veterinær med en gang og følg «8. Gjenoppliving av nyfødt kattunge»</li>
            </ul>
          </div>
          <div className="mt-4">
            <h4 className="font-medium mb-2">Kattunge er kald</h4>
            <ul className="space-y-1 text-sm text-muted-foreground ml-6">
              <li>• Varm den opp gradvis – mot huden din eller med en varmekilde pakket inn i håndkle</li>
              <li>• Ikke gi mat før den er varm igjen</li>
              <li>• Ring veterinær hvis den ikke kvikner til</li>
            </ul>
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Section 16: Right after birth */}
      <Collapsible open={openSections.postBirth}>
        <SectionHeader icon={Heart} title="16. Rett etter fødsel" sectionKey="postBirth" />
        <CollapsibleContent className="px-4 pb-4 space-y-4 mt-4">
          <div>
            <h4 className="font-medium mb-2">Sjekk at alle kattunger:</h4>
            <ul className="space-y-1 text-sm text-muted-foreground ml-6">
              <li>✓ Suger</li>
              <li>✓ Er varme</li>
              <li>✓ Har økende vekt</li>
            </ul>
          </div>

          <div>
            <h4 className="font-medium mb-2">Sjekk mor:</h4>
            <ul className="space-y-1 text-sm text-muted-foreground ml-6">
              <li>✓ Spiser</li>
              <li>✓ Er rolig</li>
              <li>✓ Ikke har illeluktende utflod</li>
            </ul>
          </div>

          <p className="text-sm font-medium bg-accent/50 p-3 rounded-lg">
            📌 Vei kattungene morgen og kveld den første uken – deretter daglig til samme tidspunkt
          </p>
        </CollapsibleContent>
      </Collapsible>

      {/* Section 17: Challenges */}
      <Collapsible open={openSections.challenges}>
        <SectionHeader icon={AlertTriangle} title="17. Vanlige utfordringer" sectionKey="challenges" variant="warning" />
        <CollapsibleContent className="px-4 pb-4 mt-4">
          <ul className="space-y-1 text-sm text-muted-foreground ml-6 mb-4">
            <li>• Kattunge finner ikke patten</li>
            <li>• En henger etter i vekt</li>
            <li>• Mor har lite melk</li>
            <li>• Urolig mor</li>
            <li>• Store kull / små kattunger</li>
          </ul>
          <p className="text-sm font-medium">
            👉 <strong>Tiltak:</strong> ekstra oppfølging, bytte på patter og eventuelt støttefôring (se del 12)
          </p>
        </CollapsibleContent>
      </Collapsible>

      {/* Section 18: Notes */}
      <Collapsible open={openSections.notes}>
        <SectionHeader icon={FileText} title="18. Mine notater" sectionKey="notes" />
        <CollapsibleContent className="px-4 pb-4 mt-4">
          <Textarea
            value={notes}
            onChange={(e) => onNotesChange?.(e.target.value)}
            placeholder="Skriv dine egne notater her..."
            className="min-h-[120px]"
          />
        </CollapsibleContent>
      </Collapsible>

      <div className="border p-4 rounded-lg text-sm space-y-1">
        <h3 className="font-semibold">Faglig kvalitetssikring</h3>
        <p className="text-muted-foreground">Sist faglig oppdatert: {lastReviewed}</p>
        <p className="text-muted-foreground">{reviewStatus}</p>
        <p className="text-muted-foreground">Kilder står nederst i de delene som har kildehenvisning.</p>
      </div>

      {/* Important reminder */}
      <div className="bg-primary/10 border border-primary/20 p-4 rounded-lg">
        <p className="text-sm">
          <strong>Viktig påminnelse:</strong> De fleste katter klarer fødselen helt selv. 
          Din viktigste jobb er å <em>være forberedt</em>, <em>observere</em>, og <em>gripe inn kun når nødvendig</em>.
        </p>
      </div>
    </div>
  );
}
