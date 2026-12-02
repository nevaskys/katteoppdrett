import { useEffect, useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RotateCcw } from 'lucide-react';
import { assessKittenWeight, type WeightLevel } from '@/lib/kittenWeight';

const CHECKLIST_KEY = 'newborn-weight-daily-checklist';

const dailyChecklist = [
  'Veie alle kattungene morgen og kveld.',
  'Registrere vekt og klokkeslett.',
  'Beregne vektøkning siste 24 timer.',
  'Kontrollere suge- og svelgeevne.',
  'Kontrollere at kattungene er varme.',
  'Observere søvn, aktivitet og eventuell piping.',
  'Kontrollere mors jur og melkekjertler.',
  'Kontrollere mors appetitt og allmenntilstand.',
  'Registrere eventuell støttefôring i ml.',
];

const birthWeightRows = [
  ['Over 115 g', 'Relativt høy fødselsvekt'],
  ['100–115 g', 'God fødselsvekt'],
  ['90–99 g', 'Normal fødselsvekt'],
  ['80–89 g', 'Lav fødselsvekt'],
  ['70–79 g', 'Lav fødselsvekt – ekstra oppfølging'],
  ['63–69 g', 'Lav fødselsvekt – særlig tett oppfølging'],
  ['Under 63 g', 'Svært lav fødselsvekt – høy risiko'],
];

const dailyGainRows = [
  ['Over 15 g', 'Svært god'],
  ['10–15 g', 'God / ønskelig'],
  ['7–9 g', 'Normalt tilfredsstillende'],
  ['5–6 g', 'Nedre sjikt – følg med'],
  ['1–4 g', 'Utilstrekkelig som vedvarende utvikling'],
  ['0 g', 'Faresignal'],
  ['Vektnedgang etter første døgn', 'Alarm – kontakt veterinær'],
];

const gainTargetRows = [
  ['70 g', '3,5 g', '7 g'],
  ['80 g', '4 g', '8 g'],
  ['90 g', '4,5 g', '9 g'],
  ['100 g', '5 g', '10 g'],
  ['125 g', '6,3 g', '12,5 g'],
  ['150 g', '7,5 g', '15 g'],
  ['175 g', '8,8 g', '17,5 g'],
  ['200 g', '10 g', '20 g'],
  ['250 g', '12,5 g', '25 g'],
];

const expectedRows = [
  ['24 timer', '+9,4 %'],
  ['48 timer', '+19,9 %'],
  ['7 dager', '+89,3 %'],
  ['14 dager*', 'Minst dobbel fødselsvekt'],
];

const lossRows = [
  ['70 g', '66,5 g', '63 g'],
  ['80 g', '76 g', '72 g'],
  ['85 g', '80,8 g', '76,5 g'],
  ['90 g', '85,5 g', '81 g'],
  ['95 g', '90,3 g', '85,5 g'],
  ['100 g', '95 g', '90 g'],
  ['110 g', '104,5 g', '99 g'],
  ['120 g', '114 g', '108 g'],
];

const a3Rows = [
  ['25.11', '86 g', '0 %'],
  ['26.11', '77 g', '−10,5 %'],
  ['27.11, laveste', '73 g', '−15,1 %'],
  ['28.11', '86 g', '0 %'],
  ['29.11', '100 g', '+16,3 %'],
  ['30.11', '114 g', '+32,6 %'],
  ['01.12', '130 g', '+51,2 %'],
  ['02.12', '136 g', '+58,1 %'],
];

const green = ['Jevn, daglig vektøkning.', 'God sugeevne.', 'Varm kropp.', 'Rolig søvn mellom måltidene.', 'Myk, passe rund mage.', 'Normal aktivitet ved håndtering.'];
const yellow = ['Fødselsvekt under 90 gram.', 'Vektøkning under 5 % per døgn.', 'Mindre vekttap første levedøgn.', 'Avtakende vektøkning.', 'Dier nesten kontinuerlig.', 'Blir ofte skjøvet bort fra spenene.'];
const red = ['Fødselsvekt under 63 gram.', 'Vekttap på 10 % eller mer.', 'Bekreftet vektnedgang etter første levedøgn.', 'Ingen vektøkning gjennom 24 timer.', 'Fortsatt under fødselsvekten etter 48 timer.', 'Manglende vektøkning til tross for støttefôring.', 'Vedvarende piping eller unormal stillhet.', 'Nedkjøling, slapphet eller svak sugeevne.', 'Diaré, pustevansker eller bleke slimhinner.'];

const rules = [
  'Gjennomsnittlig fødselsvekt: ca. 100 gram.',
  'Under 90 gram: risikokattunge.',
  'Under 63 gram: høyrisikokattunge.',
  'Ønsket daglig økning: 10–15 gram.',
  'Normal prosentvis økning: 5–10 % per døgn.',
  '10 % vekttap: alarm.',
  'Ingen vektøkning på 24 timer: kontakt veterinær.',
  'Dobbel fødselsvekt innen 14 dager.',
];

const sources = [
  ['Association between Birth Weight and Mortality – Breed-Specific Thresholds (2023)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10251906/'],
  ['Impact of compensatory growth on survival in newborn kittens (2024)', 'https://www.frontiersin.org/journals/veterinary-science/articles/10.3389/fvets.2024.1419383/full'],
  ['Merck Veterinary Manual – Management of the Neonate in Dogs and Cats', 'https://www.merckvetmanual.com/management-and-nutrition/management-of-the-neonate/management-of-the-neonate-in-dogs-and-cats'],
  ['Feline neonatology – From birth to commencement of weaning', 'https://journals.sagepub.com/doi/10.1177/1098612X221079709'],
];

const levelStyles: Record<WeightLevel, string> = {
  green: 'border-status-sold/40 bg-status-sold/10 text-status-sold',
  yellow: 'border-status-contacted/50 bg-status-contacted/10 text-foreground',
  red: 'border-destructive/40 bg-destructive/10 text-destructive',
};

const fmt = (n: number, d = 1) => n.toLocaleString('nb-NO', { maximumFractionDigits: d });
const signed = (n: number, d = 1) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmt(Math.abs(n), d)}`;

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="font-semibold text-base">{n}. {title}</h3>
      {children}
    </section>
  );
}

function SimpleTable({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead className="bg-muted/60">
          <tr>{head.map(h => <th key={h} className="text-left font-medium px-3 py-2">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t">
              {r.map((c, j) => <td key={j} className={`px-3 py-2 ${j === 0 ? 'font-medium whitespace-nowrap' : ''}`}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LevelBox({ level, title, items, action }: { level: WeightLevel; title: string; items: string[]; action?: string }) {
  return (
    <div className={`rounded-lg border p-3 ${levelStyles[level]}`}>
      <p className="font-semibold mb-2">{title}</p>
      <ul className="list-disc pl-5 space-y-0.5 text-sm text-foreground">
        {items.map(i => <li key={i}>{i}</li>)}
      </ul>
      {action && <p className="text-sm mt-2 text-foreground"><span className="font-semibold">Tiltak:</span> {action}</p>}
    </div>
  );
}

function WeightCalculator() {
  const [birth, setBirth] = useState('');
  const [prev, setPrev] = useState('');
  const [now, setNow] = useState('');
  const num = (s: string) => (s.trim() === '' ? null : Number(s.replace(',', '.')));
  const a = assessKittenWeight(num(birth), num(prev), num(now));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1">
          <Label htmlFor="calc-birth">Fødselsvekt (g)</Label>
          <Input id="calc-birth" inputMode="decimal" value={birth} onChange={e => setBirth(e.target.value)} placeholder="f.eks. 95" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="calc-prev">Vekt for 24 t siden (g)</Label>
          <Input id="calc-prev" inputMode="decimal" value={prev} onChange={e => setPrev(e.target.value)} placeholder="f.eks. 120" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="calc-now">Vekt nå (g)</Label>
          <Input id="calc-now" inputMode="decimal" value={now} onChange={e => setNow(e.target.value)} placeholder="f.eks. 130" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">Økning siste døgn</p>
          <p className="text-xl font-bold">{a.gainGrams !== null ? `${signed(a.gainGrams)} g` : '–'}</p>
          <p className="text-sm text-muted-foreground">{a.gainPercent !== null ? `${signed(a.gainPercent)} %` : ''}</p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">Økning siden fødsel</p>
          <p className="text-xl font-bold">{a.sinceBirthPercent !== null ? `${signed(a.sinceBirthPercent)} %` : '–'}</p>
          <p className="text-sm text-muted-foreground">{a.sinceBirthGrams !== null ? `${signed(a.sinceBirthGrams)} g` : ''}</p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">Ønsket økning neste døgn</p>
          <p className="text-xl font-bold">{a.targetMin !== null && a.targetMax !== null ? `${fmt(a.targetMin)}–${fmt(a.targetMax)} g` : '–'}</p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">Dobbel fødselsvekt</p>
          <p className="text-xl font-bold">{a.doubleBirth !== null ? `${fmt(a.doubleBirth)} g` : '–'}</p>
          <p className="text-sm text-muted-foreground">{a.doubleBirth !== null && num(now) ? (a.doubleReached ? 'Oppnådd' : 'Ikke oppnådd ennå') : ''}</p>
        </div>
      </div>

      {a.level && a.message && (
        <div className={`rounded-lg border p-3 text-sm font-medium ${levelStyles[a.level]}`}>{a.message}</div>
      )}
      <p className="text-xs text-muted-foreground">
        Forutsetter at det er 24 timer mellom de to siste målingene. Kalkulatoren vurderer ikke allmenntilstand eller kattungens alder.
      </p>
    </div>
  );
}

export function NewbornWeightGuide() {
  const [checked, setChecked] = useState<Record<number, boolean>>(() => {
    try { return JSON.parse(localStorage.getItem(CHECKLIST_KEY) || '{}'); } catch { return {}; }
  });
  useEffect(() => { localStorage.setItem(CHECKLIST_KEY, JSON.stringify(checked)); }, [checked]);
  const done = dailyChecklist.filter((_, i) => checked[i]).length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold">Huskeliste – nyfødte Neva Masquerade</h2>
        <p className="text-sm text-muted-foreground italic">NO*NevaSky's – vektutvikling og oppfølging de første 14 levedøgnene</p>
      </div>

      <Section n={1} title="Fødselsvekt">
        <p className="text-sm">
          En studie fra 2023 omfattet 419 sibirkattunger fra 105 kull. Gjennomsnittlig fødselsvekt var <strong>99,3 gram</strong>, med et standardavvik på 16,7 gram. Gjennomsnittlig kullstørrelse var 4,1 kattunger.
        </p>
        <SimpleTable head={['Fødselsvekt', 'Vurdering']} rows={birthWeightRows} />
        <p className="text-xs text-muted-foreground">
          De vitenskapelig etablerte risikogrensene for sibirkatt er 90 og 63 gram. De øvrige intervallene er en praktisk inndeling for oppfølging i oppdrettet. Det finnes ikke tilsvarende separate referanseverdier for Neva Masquerade.
        </p>
      </Section>

      <Section n={2} title="Daglig vektøkning">
        <p className="text-sm">
          Normal vektøkning er omtrent 5–10 % av kroppsvekten per døgn, eller rundt 50–100 gram per uke. Et vanlig mål er 10–15 gram per døgn, men de minste kattungene kan ha en tilfredsstillende utvikling med noe mindre.
        </p>
        <SimpleTable head={['Økning per 24 timer', 'Vurdering']} rows={dailyGainRows} />
        <p className="text-xs text-muted-foreground">
          Vurder alltid økningen i forhold til kattungens størrelse og alder. En kattunge på 80 gram som øker 6 gram, har en bedre prosentvis vekst enn en kattunge på 150 gram som øker tilsvarende.
        </p>
        <p className="font-medium text-sm">Hvor mange gram bør kattungen øke?</p>
        <SimpleTable head={['Nåværende vekt', '5 % økning', '10 % økning']} rows={gainTargetRows} />
      </Section>

      <Section n={3} title="Forventet utvikling etter fødsel">
        <p className="text-sm">En studie fra 2024 med 5 504 rasekattunger fant følgende gjennomsnittlige vektutvikling:</p>
        <SimpleTable head={['Alder', 'Gjennomsnittlig økning fra fødsel']} rows={expectedRows} />
        <p className="text-xs text-muted-foreground">
          *Dobling innen 14 dager er en generell veterinærfaglig anbefaling, ikke et resultat fra denne studien. Et mindre vekttap første levedøgn kan forekomme, men det er ikke ønskelig. Vekten bør deretter stige.
        </p>
      </Section>

      <Section n={4} title="Når bør alarmen gå?">
        <div className="space-y-3">
          <LevelBox level="green" title="Grønn – normal utvikling" items={green} />
          <LevelBox level="yellow" title="Gul – tettere oppfølging" items={yellow}
            action="Vei hver 2.–4. time, kontroller melkeinntak og kroppstemperatur. Vurder behov for støttefôring i samråd med veterinær. Kontakt veterinær dersom utviklingen ikke raskt bedres." />
          <LevelBox level="red" title="Rød – kontakt veterinær raskt" items={red}
            action="Kontakt veterinær. Ved betydelig vekttap, slapphet, nedkjøling eller pustevansker kontaktes veterinærvakten umiddelbart. Ikke vent på neste ordinære veiing." />
        </div>
      </Section>

      <Section n={5} title="Hvor mye vekttap tilsvarer 10 %?">
        <SimpleTable head={['Fødselsvekt', '5 % vekttap', 'Alarmgrense ved 10 % tap']} rows={lossRows} />
      </Section>

      <Section n={6} title="Daglig kontrollrutine">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">{done} av {dailyChecklist.length}</p>
          <Button variant="outline" size="sm" onClick={() => setChecked({})}>
            <RotateCcw className="h-4 w-4 mr-2" /> Nullstill sjekklisten
          </Button>
        </div>
        <div className="space-y-1">
          {dailyChecklist.map((item, i) => (
            <label key={i} className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-muted/50 cursor-pointer min-h-[44px]">
              <Checkbox checked={!!checked[i]} onCheckedChange={v => setChecked(c => ({ ...c, [i]: !!v }))} />
              <span className={`text-sm ${checked[i] ? 'line-through text-muted-foreground' : ''}`}>{item}</span>
            </label>
          ))}
        </div>
      </Section>

      <Section n={7} title="Kalkulator for vektutvikling">
        <p className="text-sm">Legg inn vekten til en kattunge for å beregne utviklingen.</p>
        <WeightCalculator />
      </Section>

      <Section n={8} title="Lærdom fra A3-kullet – Una & Quincy The King">
        <p className="text-sm">Grønn er et godt eksempel på hvorfor det er viktig å registrere både gram og prosentvis utvikling.</p>
        <SimpleTable head={['Dato', 'Vekt', 'Endring fra fødsel']} rows={a3Rows} />
        <p className="text-sm">
          En betydelig vektnedgang kan snu, slik den gjorde hos grønn. Det betyr likevel ikke at det er forsvarlig å avvente ved tilsvarende vekttap i fremtidige kull.
        </p>
      </Section>

      <section className="rounded-lg border bg-primary/5 p-4 space-y-2">
        <h3 className="font-semibold">De viktigste huskereglene for NevaSky's</h3>
        <ul className="list-disc pl-5 space-y-0.5 text-sm">
          {rules.map(r => <li key={r}>{r}</li>)}
        </ul>
        <p className="text-xs text-muted-foreground">
          Grensene er en kombinasjon av publisert forskning og konservative, praktiske oppfølgingsgrenser valgt for oppdrettet. De er ikke en egen offisiell veterinærstandard for Neva Masquerade.
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="font-semibold text-sm">Faglige kilder</h3>
        <ul className="space-y-1 text-sm">
          {sources.map(([label, url]) => (
            <li key={url}><a href={url} target="_blank" rel="noreferrer" className="text-primary underline underline-offset-2">{label}</a></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
