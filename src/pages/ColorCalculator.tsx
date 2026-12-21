import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  BASE_COLOR_LABELS, BaseColor, Carrier, FEMALE_COLORS, MALE_COLORS, Outcome, ParentColor,
  calculateColors, defaultParent, impossible, percent, possible, TABBY_LABELS, TabbyPattern,
  HairLength, brownOf, isDiluteColor,
} from '@/lib/coatColor';

import { BREEDS, BREED_IDS, BreedId, applyBreed, colorAllowed, isBreedId, notRecognised, traitHidden, isSiberianPair, siberianOffspring } from '@/lib/coatBreeds';

const CARRIER_LABELS: Record<Carrier, string> = { unknown: 'Vet ikke', yes: 'Ja', no: 'Nei' };

function CarrierSelect({ id, label, value, onChange }: { id: string; label: string; value: Carrier; onChange: (v: Carrier) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Label htmlFor={id} className="text-sm font-normal">{label}</Label>
      <Select value={value} onValueChange={(v) => onChange(v as Carrier)}>
        <SelectTrigger id={id} className="h-10 w-28 shrink-0"><SelectValue /></SelectTrigger>
        <SelectContent>
          {(['unknown', 'yes', 'no'] as Carrier[]).map((c) => <SelectItem key={c} value={c}>{CARRIER_LABELS[c]}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

function ParentCard({ who, title, symbol, symbolClass, colors, value, onChange, breed, onBreedChange }: {
  breed: BreedId; onBreedChange: (v: BreedId) => void; who: string; title: string; symbol: string; symbolClass: string; colors: BaseColor[];
  value: ParentColor; onChange: (v: ParentColor) => void;
}) {
  const set = (patch: Partial<ParentColor>) => onChange({ ...value, ...patch });
  const rule = BREEDS[breed];
  const dilute = isDiluteColor(value.base);
  const brown = brownOf(value.base);
  const toggles = [
    { key: 'silver', label: 'Sølv / smoke' },
    { key: 'white', label: 'Med hvitt' },
    { key: 'point', label: 'Maske (colourpoint)' },
    { key: 'dominantWhite', label: 'Dominant hvit (helhvit)' },
  ].filter((t) => (t.key === 'silver' ? rule.silver : t.key === 'point' ? rule.point === 'any' : t.key === 'dominantWhite' ? rule.dominantWhite : true)) as { key: 'silver' | 'white' | 'point' | 'dominantWhite'; label: string }[];
  return (
    <section className="stat-card space-y-4" data-testid={`parent-${who}`}>
      <h2 className="text-lg font-semibold flex items-center gap-2"><span className={symbolClass}>{symbol}</span> {title}</h2>

      <div className="space-y-2">
        <Label htmlFor={`${who}-breed`}>Rase {who === 'mother' ? 'på mor' : 'på far'}</Label>
        <Select value={breed} onValueChange={(v) => onBreedChange(v as BreedId)}>
          <SelectTrigger id={`${who}-breed`} className="h-11"><SelectValue /></SelectTrigger>
          <SelectContent>
            {BREED_IDS.map((b) => <SelectItem key={b} value={b}>{BREEDS[b].label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${who}-base`}>Farge</Label>
        <Select value={value.base} onValueChange={(v) => set({ base: v as BaseColor })}>
          <SelectTrigger id={`${who}-base`} className="h-11"><SelectValue /></SelectTrigger>
          <SelectContent>
            {colors.filter((c) => colorAllowed(breed, c)).map((c) => <SelectItem key={c} value={c}>{BASE_COLOR_LABELS[c]}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${who}-pattern`}>Mønster</Label>
        <Select value={value.tabby ? value.tabbyPattern ?? 'unknown' : 'solid'} onValueChange={(v) => set({ tabby: v !== 'solid', tabbyPattern: v === 'solid' ? 'unknown' : v as TabbyPattern })}>
          <SelectTrigger id={`${who}-pattern`} className="h-11"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="solid">Ensfarget (solid)</SelectItem>
            {Object.entries(TABBY_LABELS).map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {rule.hair === 'any' && <div className="space-y-2">
        <Label htmlFor={`${who}-hair`}>Hårlengde</Label>
        <Select value={value.hair} onValueChange={(v) => set({ hair: v as HairLength })}>
          <SelectTrigger id={`${who}-hair`} className="h-11"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="long">Langhår</SelectItem>
            <SelectItem value="short">Korthår</SelectItem>
          </SelectContent>
        </Select>
      </div>}

      <div className="space-y-3">
        {toggles.map((t) => (
          <div key={t.key} className="flex items-center justify-between gap-3">
            <Label htmlFor={`${who}-${t.key}`} className="font-normal">{t.label}</Label>
            <Switch id={`${who}-${t.key}`} checked={value[t.key]} onCheckedChange={(c) => set({ [t.key]: c })} />
          </div>
        ))}
      </div>

      {value.dominantWhite && (
        <p className="text-xs text-muted-foreground" data-testid={`${who}-white-hint`}>
          Det hvite skjuler kattens egentlige farge, mønster, sølv og maske. Velg det katten har under det hvite, for eksempel fra DNA-test eller foreldrene. Vet du ikke dette, kan ingen farger utelukkes sikkert.
        </p>
      )}

      <details className="border-t pt-3">
        <summary className="cursor-pointer py-2 text-sm font-semibold">Skjulte anlegg (valgfritt)</summary>
        <div className="space-y-3 pt-2">
        <p className="text-xs text-muted-foreground">Fra DNA-test, foreldre eller tidligere kull. La stå «Vet ikke» hvis du er usikker.</p>
        {!dilute && <CarrierSelect id={`${who}-c-dilute`} label="Bærer fortynning (blå / creme)" value={value.carriesDilute} onChange={(v) => set({ carriesDilute: v })} />}
        {rule.chocolate && brown !== 'b' && brown !== 'l' && <CarrierSelect id={`${who}-c-chocolate`} label="Bærer sjokolade" value={value.carriesChocolate} onChange={(v) => set({ carriesChocolate: v })} />}
        {rule.cinnamon && brown !== 'l' && (brown === 'b' || value.carriesChocolate !== 'yes') && <CarrierSelect id={`${who}-c-cinnamon`} label="Bærer cinnamon" value={value.carriesCinnamon} onChange={(v) => set({ carriesCinnamon: v })} />}
        {value.tabby && <CarrierSelect id={`${who}-c-solid`} label="Bærer ensfarget (solid)" value={value.carriesSolid} onChange={(v) => set({ carriesSolid: v })} />}
        {value.tabby && value.tabbyPattern === 'mackerel' && <CarrierSelect id={`${who}-c-classic`} label="Bærer klassisk tabby (22)" value={value.carriesClassic ?? 'unknown'} onChange={(v) => set({ carriesClassic: v })} />}
        {value.tabby && value.tabbyPattern === 'ticked' && <CarrierSelect id={`${who}-c-nonticked`} label="Bærer også uten ticket mønster" value={value.carriesNonTicked ?? 'unknown'} onChange={(v) => set({ carriesNonTicked: v })} />}
        {!value.point && <CarrierSelect id={`${who}-c-point`} label="Bærer maske (colourpoint)" value={value.carriesPoint} onChange={(v) => set({ carriesPoint: v })} />}
        {value.silver && <CarrierSelect id={`${who}-c-nonsilver`} label="Bærer også uten sølv" value={value.carriesNonSilver} onChange={(v) => set({ carriesNonSilver: v })} />}
        {value.white && <CarrierSelect id={`${who}-c-nonwhite`} label="Bærer også uten hvitt" value={value.carriesNonWhite} onChange={(v) => set({ carriesNonWhite: v })} />}
        {value.hair === 'short' && <CarrierSelect id={`${who}-c-longhair`} label="Bærer langhår" value={value.carriesLonghair} onChange={(v) => set({ carriesLonghair: v })} />}
        {value.dominantWhite && <CarrierSelect id={`${who}-c-nondominantwhite`} label="Bærer også ikke-hvit" value={value.carriesNonDominantWhite} onChange={(v) => set({ carriesNonDominantWhite: v })} />}
        </div>
      </details>
    </section>
  );
}

function Bars({ items, estimated }: { items: Outcome[]; estimated: boolean }) {
  return (
    <ul className="space-y-2">
      {items.map((o) => (
        <li key={o.key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span>{o.label}</span>
            <span className="tabular-nums text-muted-foreground">{estimated ? 'ca. ' : ''}{percent(o.probability)}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-muted">
            <div className="h-2 rounded-full bg-primary" style={{ width: `${Math.max(2, o.probability * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function NotPossible({ items }: { items: string[] }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">Ingenting er utelukket her.</p>;
  return (
    <ul className="space-y-1 text-sm">
      {items.map((label) => (
        <li key={label} className="flex items-center gap-2"><X className="h-4 w-4 shrink-0 text-destructive" aria-hidden />{label}</li>
      ))}
    </ul>
  );
}

export default function ColorCalculator() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('rase');
  // Eldre lenker med ?rase= gjelder fortsatt begge foreldrene.
  const legacy: BreedId = isBreedId(raw) ? raw : 'any';
  const motherParam = params.get('mor');
  const fatherParam = params.get('far');
  const motherBreed: BreedId = isBreedId(motherParam) ? motherParam : legacy;
  const fatherBreed: BreedId = isBreedId(fatherParam) ? fatherParam : legacy;
  const siblings = isSiberianPair(motherBreed, fatherBreed);
  const breed: BreedId = siblings ? 'SIB' : motherBreed === fatherBreed ? motherBreed : 'any';
  const setBreed = (who: 'mor' | 'far', value: BreedId) => setParams((prev) => {
    const next = new URLSearchParams(prev);
    next.set('mor', who === 'mor' ? value : motherBreed);
    next.set('far', who === 'far' ? value : fatherBreed);
    next.delete('rase');
    return next;
  }, { replace: true });
  const rule = BREEDS[breed];
  const [motherRaw, setMother] = useState<ParentColor>(defaultParent);
  const [fatherRaw, setFather] = useState<ParentColor>(defaultParent);
  // Rasen bestemmer hvilke valg som gjelder; det brukeren valgte blir liggende hvis rasen byttes tilbake.
  const mother = useMemo(() => applyBreed(motherRaw, motherBreed), [motherRaw, motherBreed]);
  const father = useMemo(() => applyBreed(fatherRaw, fatherBreed), [fatherRaw, fatherBreed]);
  const result = useMemo(() => calculateColors(mother, father), [mother, father]);
  const est = result.estimated;
  const unrecognised = notRecognised(result, breed).filter((label) => !siblings || label !== 'Med maske');
  const offspring = siberianOffspring(result, motherBreed, fatherBreed);
  const traits = result.traits.filter((t) => !(siblings && t.label === 'Maske (colourpoint)') && !(traitHidden(result, motherBreed, t.label) && traitHidden(result, fatherBreed, t.label)));
  const colorsOnly = (list: Outcome[]) => list.filter((o) => colorAllowed(breed, o.key as BaseColor));
  const breedFacts = [
    rule.point === 'always' ? 'alltid maske' : rule.point === 'never' ? 'maske er ikke godkjent' : '',
    !rule.chocolate ? 'sjokolade og lilla er ikke godkjent' : '',
    !rule.cinnamon ? 'cinnamon og fawn er ikke godkjent' : '',
    !rule.silver ? 'sølv / smoke er ikke godkjent' : '',
    !rule.dominantWhite ? 'helhvit er ikke godkjent' : '',
    rule.hair === 'long' ? 'bare langhår' : rule.hair === 'short' ? 'bare korthår' : '',
  ].filter(Boolean);

  return (
    <div className="max-w-4xl space-y-5">
      <header className="space-y-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/test-mating"><ArrowLeft className="mr-1 h-4 w-4" />Testparring</Link>
        </Button>
        <h1 className="page-title">Fargekalkulator</h1>
        <p className="text-sm text-muted-foreground">
          Velg rase og foreldrenes farger. Se hva kattungene kan og ikke kan bli.
        </p>
      </header>

      <section className="stat-card space-y-3" data-testid="breed">
        <p className="text-sm text-muted-foreground">Velg rase på hvert foreldrekort. Farger og anlegg tilpasses mor og far hver for seg.</p>
        {motherBreed !== fatherBreed && !siblings && <p className="text-xs text-muted-foreground">Beregningen viser genetiske fargemuligheter, ikke om rasekombinasjonen er godkjent for avl eller registrering.</p>}
        <details className="border-t pt-1">
          <summary className="cursor-pointer py-2 text-sm font-medium">Veiledning og raseregler</summary>
          <div className="space-y-3 pb-1 text-sm text-muted-foreground">
        <p data-testid="breed-facts">
          {siblings ? 'Sibirkatt og Neva Masquerade er søskenraser. Kattunger med maske vises som Neva Masquerade, og kattunger uten maske som Sibirkatt. Bærerstatusen hos Sibirkatt avgjør hvilke utfall som er mulige.' : breed === 'any'
            ? 'Alle farger og tegninger kan velges. Velg rase for å vise bare det som er godkjent for den.'
            : `Etter FIFes standard: ${breedFacts.join(', ')}. Bare godkjente valg vises under.`}
        </p>
      <ol className="list-decimal space-y-1 pl-5">
        <li>Velg morens synlige farge, mønster, hårlengde, sølv, hvitt og maske.</li>
        <li>Oppgi skjulte anlegg du kjenner til hos mor.</li>
        <li>Gjør det samme for far.</li>
        <li>Resultatet under oppdateres med en gang, delt på hunner og hanner.</li>
        <li>Har du DNA-test, velger du «Ja» eller «Nei» på skjulte anlegg for nøyaktige prosenter.</li>
      </ol>
      <p>Mønstrene inkluderer klassisk, makrell, spottet og ticket tabby, også for Maine Coon (MCO). EMS-kodene beskriver mønster, ikke hvilke varianter som er godkjent i hver rase.</p>
          </div>
        </details>
      </section>

      <div className="grid items-start gap-4 md:grid-cols-2">
        <ParentCard who="mother" title="Mor" symbol="♀" symbolClass="text-pink-500" colors={FEMALE_COLORS} value={mother} onChange={setMother} breed={motherBreed} onBreedChange={(v) => setBreed('mor', v)} />
        <ParentCard who="father" title="Far" symbol="♂" symbolClass="text-blue-500" colors={MALE_COLORS} value={father} onChange={setFather} breed={fatherBreed} onBreedChange={(v) => setBreed('far', v)} />
      </div>

      <section className="space-y-4" aria-label="Resultat">
        <h2 className="flex items-center gap-2 text-xl font-semibold"><Check className="h-5 w-5 text-primary" aria-hidden />Kattungene kan bli</h2>
        {siblings && <div className="stat-card space-y-3" data-testid="siberian-offspring">
          <h3 className="font-semibold">Sibirkatt og Neva Masquerade</h3>
          <p className="text-sm text-muted-foreground">Søskenraser som kan pares. Kattungen får maske når den arver cˢ fra begge foreldrene.</p>
          <Bars items={possible(offspring)} estimated={!mother.point && mother.carriesPoint === 'unknown' || !father.point && father.carriesPoint === 'unknown'} />
          <p className="text-xs text-muted-foreground">En Sibirkatt uten cˢ gir bare Sibirkatt. Kattungene kan bære cˢ videre fra den andre forelderen. Ved ukjent bærerstatus er prosentene bare anslag, ikke sikre sannsynligheter.</p>
        </div>}
        {est && (
          <p className="text-sm text-muted-foreground">
            Prosentene er anslag når anlegg eller grunnmønster er ukjent. «Kan ikke bli» gjelder bare innenfor egenskapene og arvegangen kalkulatoren beregner.
          </p>
        )}
        {result.whiteParent && (
          <p className="text-sm text-muted-foreground" data-testid="white-note">
            Fargene under gjelder kattungene som ikke blir helhvite, og fargen de helhvite skjuler. De bygger på fargen du har valgt under det hvite hos den hvite forelderen.
          </p>
        )}
        {result.bothWhite && (
          <p className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm" data-testid="white-warning">
            Begge foreldrene er dominant hvite. Dominant hvit kan være forbundet med døvhet, særlig hos katter med to kopier av anlegget. Sjekk reglene i forbundet ditt før en slik paring.
          </p>
        )}
        <div className="grid gap-6 md:grid-cols-2">
          <div className="stat-card space-y-3" data-testid="result-females">
            <h3 className="font-semibold"><span className="text-pink-500">♀</span> Hunner</h3>
            <Bars items={possible(result.females)} estimated={est} />
          </div>
          <div className="stat-card space-y-3" data-testid="result-males">
            <h3 className="font-semibold"><span className="text-blue-500">♂</span> Hanner</h3>
            <Bars items={possible(result.males)} estimated={est} />
          </div>
        </div>
        {unrecognised.length > 0 && (
          <div className="rounded-md border border-amber-500/50 bg-amber-500/10 p-3 text-sm" data-testid="breed-warning">
            <p className="font-semibold">Mulig, men ikke godkjent for {rule.label}</p>
            <p>{unrecognised.join(', ')}.</p>
          </div>
        )}
        <p className="text-sm text-muted-foreground">{result.patternNote}</p>
        <div className="stat-card grid gap-5 sm:grid-cols-2" data-testid="result-traits">
          {traits.map((t) => (
            <div key={t.label} className="space-y-2">
              <h3 className="font-semibold">{t.label}</h3>
              <Bars items={possible(t.options)} estimated={est} />
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4" aria-label="Kan ikke bli">
        <h2 className="flex items-center gap-2 text-xl font-semibold"><X className="h-5 w-5 text-destructive" aria-hidden />Kattungene kan ikke bli</h2>
        {siblings && <div className="stat-card space-y-2" data-testid="siberian-impossible">
          <h3 className="font-semibold">Søskenraser</h3>
          <NotPossible items={impossible(offspring).map((o) => o.label)} />
        </div>}
        <div className="stat-card grid gap-5 sm:grid-cols-3" data-testid="result-impossible">
          <div className="space-y-2">
            <h3 className="font-semibold"><span className="text-pink-500">♀</span> Hunner</h3>
            <NotPossible items={colorsOnly(impossible(result.females)).map((o) => o.label)} />
          </div>
          <div className="space-y-2">
            <h3 className="font-semibold"><span className="text-blue-500">♂</span> Hanner</h3>
            <NotPossible items={[...colorsOnly(impossible(result.males)).map((o) => o.label), 'Skilpadde (svært sjelden hos hanner)']} />
          </div>
          <div className="space-y-2">
            <h3 className="font-semibold">Mønster og tegninger</h3>
            <NotPossible items={traits.flatMap((t) => impossible(t.options).map((o) => o.label))} />
          </div>
        </div>
      </section>

      <details className="stat-card text-sm text-muted-foreground">
        <summary className="cursor-pointer py-1 font-semibold text-foreground">Godt å vite og kilder</summary>
        <div className="space-y-3 pt-3">
        <ul className="list-disc space-y-1 pl-5">
          <li>Kalkulatoren følger vanlig arvegang for rødt (kjønnsbundet), sjokolade og cinnamon, fortynning, tabby/ensfarget, sølv, hvitt, dominant hvit, maske og hårlengde.</li>
          <li>Sort dominerer over sjokolade, som dominerer over cinnamon. Med fortynning blir sjokolade til lilla og cinnamon til fawn.</li>
          <li>«Bærer sjokolade» og «Bærer cinnamon» står som «Nei» til du endrer dem, fordi de fleste raser ikke har disse anleggene. Hos røde og creme katter er de skjult, og kalkulatoren regner da med høyst ett slikt anlegg.</li>
          <li>Korthår dominerer over langhår. To langhårskatter får bare langhårede kattunger.</li>
          <li>Dominant hvit gir helhvit katt med bare ett anlegg, og skjuler farge, mønster og maske. Den kan være forbundet med døvhet, særlig med to kopier.</li>
          <li>Røde og creme katter viser ofte tabbymønster selv om de er ensfarget genetisk.</li>
          <li>Sølv på en ensfarget katt kalles smoke. Mengden hvitt kan ikke beregnes.</li>
          <li>Golden, sunshine (corin), amber, karamell og krøllet pels er ikke med.</li>
          <li>Resultatet er veiledende. Sjeldne unntak og feil oppgitt farge på foreldrene kan gi andre utfall.</li>
        </ul>
        <p>Rasevalget følger FIFes standarder og endrer ikke arvegangen, bare hvilke valg som vises og hva som merkes som ikke godkjent. Andre forbund kan ha andre regler.</p>
        <p>Kilder: <a href="https://fifeweb.org/wp-content/uploads/2023/10/CAT-2.pdf" target="_blank" rel="noopener noreferrer" className="underline">FIFe: rasestandarder</a> · <a href="https://labgenvet.ca/en/cat-genetics-2-0-colours/" target="_blank" rel="noopener noreferrer" className="underline">Labgenvet: Cat Genetics 2.0 – Colours</a> · <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8252059/" target="_blank" rel="noopener noreferrer" className="underline">Forskning på tabby og ticket mønster</a> · <a href="https://vgl.ucdavis.edu/test/agouti-cat" target="_blank" rel="noopener noreferrer" className="underline">UC Davis: agouti</a>.</p>
        </div>
      </details>
    </div>
  );
}
