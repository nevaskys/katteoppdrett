import { useState, useRef } from 'react';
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

interface BirthGuideProps {
  notes?: string;
  onNotesChange?: (notes: string) => void;
  checklist?: Record<string, boolean>;
  onChecklistChange?: (checklist: Record<string, boolean>) => void;
  vetPhone?: string;
  onVetPhoneChange?: (phone: string) => void;
}

export function BirthGuide({ 
  notes = '', 
  onNotesChange,
  checklist = {},
  onChecklistChange,
  vetPhone = '',
  onVetPhoneChange
}: BirthGuideProps) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    pregnancy: true,
    preparation: false,
    signs: false,
    phases: false,
    afterBirth: false,
    postBirth: false,
    weight: false,
    challenges: false,
    emergency: false,
    notes: false,
  });
  const printRef = useRef<HTMLDivElement>(null);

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
            <h3>🔹 Åpningsfase</h3>
            <ul>
              <li>Uro, pesing, hyppige stillingsbytter</li>
              <li>Ingen pressveer</li>
              <li>Kan vare 6–24 timer</li>
            </ul>
            
            <h3>🔹 Utdrivningsfase</h3>
            <ul>
              <li>Synlige rier</li>
              <li>Kattunge fødes ca. hver 15–60 min</li>
              <li>Pauser er normalt</li>
            </ul>
            
            <h3>🔹 Etterbyrdsfase</h3>
            <ul>
              <li>Morkaken kommer vanligvis etter hver kattunge, men kan komme senere – også etter neste kattunge</li>
              <li>Tell morkakene: til slutt skal antallet stemme med antall kattunger</li>
            </ul>
            
            <div class="emergency">
              <strong>⚠️ Kontakt veterinær hvis:</strong>
              <ul>
                <li>Kraftige rier > 30 min uten kattunge</li>
                <li>Lang pause mellom kattunger (rundt 2 timer eller mer). Lengre pauser kan forekomme ved normale fødsler, men be veterinær vurdere det – særlig når du vet at flere kattunger gjenstår</li>
                <li>Sterk lukt / grønn utflod før første kattunge</li>
                <li>Mor virker sløv eller har sterke smerter</li>
              </ul>
            </div>
          </div>
          
          <div class="section">
            <h2>5. Når kattungen er født</h2>
            <h3>🐱 Kattunge</h3>
            <ul>
              <li>Fjern fosterhinner hvis mor ikke gjør det</li>
              <li>Gni forsiktig til den puster</li>
              <li>Sjekk munn/nese</li>
              <li>Mor biter vanligvis over navlestrengen selv. Må du gjøre det: bruk rene hender og ren, desinfisert saks, klipp ca. 2–3 cm fra magen, og bind eventuelt av med ren tråd først hvis det blør</li>
              <li>Vei og noter fødselsvekt</li>
              <li>Legg til patten så raskt som mulig</li>
            </ul>
            
            <h3>🐈‍⬛ Mor</h3>
            <ul>
              <li>Skal vaske, slikke og la kattungen die</li>
              <li>Sørg for ro og trygghet</li>
              <li>Tilby vann og litt lett mat</li>
            </ul>
          </div>
          
          <div class="section">
            <h2>6. Rett etter fødsel</h2>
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
            
            <p><strong>📌 Vei kattungene daglig – samme tidspunkt</strong></p>
          </div>
          
          <div class="section">
            <h2>7. Normal fødselsvekt og vektøkning</h2>
            <ul>
              <li>Fødselsvekt: 90–120 g (Sibir / Neva)</li>
              <li>Økning: min. 8–10 g/døgn</li>
              <li>Ca. 100 g/uke</li>
            </ul>
          </div>
          
          <div class="section">
            <h2>8. Vanlige utfordringer</h2>
            <ul>
              <li>Kattunge finner ikke patten</li>
              <li>En henger etter i vekt</li>
              <li>Mor har lite melk</li>
              <li>Urolig mor</li>
              <li>Store kull / små kattunger</li>
            </ul>
            <p><strong>👉 Tiltak:</strong> ekstra oppfølging og bytte på patter</p>
            <h3>Støttefôring</h3>
            <ul>
              <li>Nødvendig når en kattunge ikke legger på seg eller går ned i vekt, ikke får tak i patten, eller mor har for lite melk</li>
              <li>En nedkjølt kattunge skal ikke mates før den er varmet opp</li>
              <li>Bruk helst tåteflaske. Ved sprøytemating kan melk havne i luftveiene (aspirasjon) – gi svært små mengder om gangen, med kattungen liggende på magen</li>
            </ul>
          </div>
          
          <div class="section emergency">
            <h2>9. Når må veterinær kontaktes?</h2>
            <ul>
              <li>Fødsel stopper opp</li>
              <li>Kattunge sitter fast</li>
              <li>Sterk blødning</li>
              <li>Mor ignorerer kattungene</li>
              <li>Kattunge puster ikke</li>
              <li>Kattunge er kald</li>
            </ul>
            <h3>Kattunge puster ikke</h3>
            <ul>
              <li>Fjern hinner og slim fra nese og munn</li>
              <li>Gni kattungen bestemt, men forsiktig, med et tørt håndkle</li>
              <li>Ring veterinær med en gang</li>
            </ul>
            <h3>Kattunge er kald</h3>
            <ul>
              <li>Varm den opp gradvis – mot huden din eller med en varmekilde pakket inn i håndkle</li>
              <li>Ikke gi mat før den er varm igjen</li>
              <li>Ring veterinær hvis den ikke kvikner til</li>
            </ul>
          </div>
          
          ${vetPhone ? `<div class="section"><h2>📞 Veterinær</h2><p><strong>${vetPhone}</strong></p></div>` : ''}
          
          ${notes ? `<div class="notes-section"><h2>📝 Mine notater</h2><p>${notes.replace(/\n/g, '<br>')}</p></div>` : ''}
          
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
              onChange={(e) => onVetPhoneChange?.(e.target.value)}
              placeholder="Legg inn telefonnummer..."
              className="w-full max-w-xs px-3 py-2 text-sm border rounded-md bg-background"
            />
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
          <div className="bg-blue-500/10 p-3 rounded-lg">
            <h4 className="font-medium mb-2">🔹 Åpningsfase</h4>
            <ul className="space-y-1 text-sm text-muted-foreground ml-4">
              <li>• Uro, pesing, hyppige stillingsbytter</li>
              <li>• Ingen pressveer</li>
              <li>• Kan vare 6–24 timer</li>
            </ul>
          </div>

          <div className="bg-blue-500/10 p-3 rounded-lg">
            <h4 className="font-medium mb-2">🔹 Utdrivningsfase</h4>
            <ul className="space-y-1 text-sm text-muted-foreground ml-4">
              <li>• Synlige rier</li>
              <li>• Kattunge fødes ca. hver 15–60 min</li>
              <li>• Pauser er normalt</li>
            </ul>
          </div>

          <div className="bg-blue-500/10 p-3 rounded-lg">
            <h4 className="font-medium mb-2">🔹 Etterbyrdsfase</h4>
            <ul className="space-y-1 text-sm text-muted-foreground ml-4">
              <li>• Morkaken kommer vanligvis etter hver kattunge, men kan komme senere – også etter neste kattunge</li>
              <li>• Tell morkakene: til slutt skal antallet stemme med antall kattunger</li>
            </ul>
          </div>

          <div className="bg-destructive/10 border border-destructive/20 p-3 rounded-lg">
            <h4 className="font-medium text-destructive mb-2 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" /> Kontakt veterinær hvis:
            </h4>
            <ul className="space-y-1 text-sm ml-4">
              <li>• Kraftige rier &gt; 30 min uten kattunge</li>
              <li>• Lang pause mellom kattunger (rundt 2 timer eller mer). Lengre pauser kan forekomme ved normale fødsler, men be veterinær vurdere det – særlig når du vet at flere kattunger gjenstår</li>
              <li>• Sterk lukt / grønn utflod før første kattunge</li>
              <li>• Mor virker sløv eller har sterke smerter</li>
            </ul>
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Section 5: When kitten is born */}
      <Collapsible open={openSections.afterBirth}>
        <SectionHeader icon={Baby} title="5. Når kattungen er født" sectionKey="afterBirth" />
        <CollapsibleContent className="px-4 pb-4 space-y-4 mt-4">
          <div>
            <h4 className="font-medium mb-2">🐱 Kattunge</h4>
            <ul className="space-y-1 text-sm text-muted-foreground ml-6">
              <li>• Fjern fosterhinner hvis mor ikke gjør det</li>
              <li>• Gni forsiktig til den puster</li>
              <li>• Sjekk munn/nese</li>
              <li>• Mor biter vanligvis over navlestrengen selv. Må du gjøre det: bruk rene hender og ren, desinfisert saks, klipp ca. 2–3 cm fra magen, og bind eventuelt av med ren tråd først hvis det blør</li>
              <li>• Vei og noter fødselsvekt om mulig</li>
              <li>• Legg til patten så raskt som mulig</li>
            </ul>
          </div>

          <div>
            <h4 className="font-medium mb-2">🐈‍⬛ Mor</h4>
            <ul className="space-y-1 text-sm text-muted-foreground ml-6">
              <li>• Skal vaske, slikke og la kattungen die</li>
              <li>• Sørg for ro og trygghet</li>
              <li>• Tilby vann og litt lett mat</li>
            </ul>
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Section 6: Right after birth */}
      <Collapsible open={openSections.postBirth}>
        <SectionHeader icon={Heart} title="6. Rett etter fødsel" sectionKey="postBirth" />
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
            📌 Vei kattungene daglig – samme tidspunkt
          </p>
        </CollapsibleContent>
      </Collapsible>

      {/* Section 7: Weight */}
      <Collapsible open={openSections.weight}>
        <SectionHeader icon={Scale} title="7. Normal fødselsvekt og vektøkning" sectionKey="weight" />
        <CollapsibleContent className="px-4 pb-4 mt-4">
          <div className="bg-accent/30 p-4 rounded-lg space-y-2">
            <p className="text-sm"><strong>Fødselsvekt:</strong> 90–120 g (Sibir / Neva)</p>
            <p className="text-sm"><strong>Økning:</strong> min. 8–10 g/døgn</p>
            <p className="text-sm"><strong>Ca. 100 g/uke</strong></p>
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Section 8: Challenges */}
      <Collapsible open={openSections.challenges}>
        <SectionHeader icon={AlertTriangle} title="8. Vanlige utfordringer" sectionKey="challenges" variant="warning" />
        <CollapsibleContent className="px-4 pb-4 mt-4">
          <ul className="space-y-1 text-sm text-muted-foreground ml-6 mb-4">
            <li>• Kattunge finner ikke patten</li>
            <li>• En henger etter i vekt</li>
            <li>• Mor har lite melk</li>
            <li>• Urolig mor</li>
            <li>• Store kull / små kattunger</li>
          </ul>
          <p className="text-sm font-medium">
            👉 <strong>Tiltak:</strong> ekstra oppfølging og bytte på patter
          </p>
          <div className="mt-4">
            <h4 className="font-medium mb-2">Støttefôring</h4>
            <ul className="space-y-1 text-sm text-muted-foreground ml-6">
              <li>• Nødvendig når en kattunge ikke legger på seg eller går ned i vekt, ikke får tak i patten, eller mor har for lite melk</li>
              <li>• En nedkjølt kattunge skal ikke mates før den er varmet opp</li>
              <li>• Bruk helst tåteflaske. Ved sprøytemating kan melk havne i luftveiene (aspirasjon) – gi svært små mengder om gangen, med kattungen liggende på magen</li>
            </ul>
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Section 9: Emergency */}
      <Collapsible open={openSections.emergency}>
        <SectionHeader icon={Stethoscope} title="9. Når må veterinær kontaktes?" sectionKey="emergency" variant="emergency" />
        <CollapsibleContent className="px-4 pb-4 mt-4">
          <div className="bg-destructive/10 border border-destructive/20 p-4 rounded-lg">
            <ul className="space-y-2 text-sm">
              <li className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                <span>Fødsel stopper opp</span>
              </li>
              <li className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                <span>Kattunge sitter fast</span>
              </li>
              <li className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                <span>Sterk blødning</span>
              </li>
              <li className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                <span>Mor ignorerer kattungene</span>
              </li>
              <li className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                <span>Kattunge puster ikke</span>
              </li>
              <li className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                <span>Kattunge er kald</span>
              </li>
            </ul>
          </div>
          <div className="mt-4">
            <h4 className="font-medium mb-2">Kattunge puster ikke</h4>
            <ul className="space-y-1 text-sm text-muted-foreground ml-6">
              <li>• Fjern hinner og slim fra nese og munn</li>
              <li>• Gni kattungen bestemt, men forsiktig, med et tørt håndkle</li>
              <li>• Ring veterinær med en gang</li>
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

      {/* Section 10: Notes */}
      <Collapsible open={openSections.notes}>
        <SectionHeader icon={FileText} title="10. Mine notater" sectionKey="notes" />
        <CollapsibleContent className="px-4 pb-4 mt-4">
          <Textarea
            value={notes}
            onChange={(e) => onNotesChange?.(e.target.value)}
            placeholder="Skriv dine egne notater her..."
            className="min-h-[120px]"
          />
        </CollapsibleContent>
      </Collapsible>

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
