// Fargekalkulator: arvegang for grunnfarge (kjønnsbundet rød), fortynning, tabby/ensfarget,
// sølv, hvitt og maske (colourpoint). Brukes av /test-mating/colors.

export type BaseColor = 'black' | 'blue' | 'red' | 'cream' | 'tortie' | 'bluetortie';
export type Carrier = 'yes' | 'no' | 'unknown';
export type TabbyPattern = 'unknown' | 'classic' | 'mackerel' | 'spotted' | 'ticked';
export const TABBY_LABELS: Record<TabbyPattern, string> = {
  unknown: 'Tabby – ukjent mønster', classic: 'Klassisk tabby / blotched (22)',
  mackerel: 'Makrelltabby / tigret (23)', spotted: 'Spottet tabby (24)', ticked: 'Ticket tabby (25)',
};

export interface ParentColor {
  base: BaseColor;
  tabby: boolean;
  tabbyPattern?: TabbyPattern;
  carriesClassic?: Carrier;
  carriesNonTicked?: Carrier;
  silver: boolean;
  white: boolean;
  point: boolean;
  /** Skjulte anlegg; brukes bare når katten ikke viser egenskapen selv. */
  carriesDilute: Carrier;
  carriesSolid: Carrier;
  carriesPoint: Carrier;
  /** For katter som viser sølv/hvitt: har de også anlegget for «uten»? */
  carriesNonSilver: Carrier;
  carriesNonWhite: Carrier;
}

export const BASE_COLOR_LABELS: Record<BaseColor, string> = {
  black: 'Sort / brun (seal)',
  blue: 'Blå',
  red: 'Rød',
  cream: 'Creme',
  tortie: 'Brunskilpadde',
  bluetortie: 'Blåskilpadde',
};

export const FEMALE_COLORS: BaseColor[] = ['black', 'blue', 'red', 'cream', 'tortie', 'bluetortie'];
export const MALE_COLORS: BaseColor[] = ['black', 'blue', 'red', 'cream'];

export const defaultParent = (): ParentColor => ({
  base: 'black', tabby: false, silver: false, white: false, point: false,
  carriesDilute: 'unknown', carriesSolid: 'unknown', carriesPoint: 'unknown',
  carriesNonSilver: 'unknown', carriesNonWhite: 'unknown',
  tabbyPattern: 'unknown', carriesClassic: 'unknown', carriesNonTicked: 'unknown',
});

export interface Outcome { key: string; label: string; probability: number }
export interface TraitOutcome { label: string; options: Outcome[] }

export interface ColorResult {
  females: Outcome[];
  males: Outcome[];
  traits: TraitOutcome[];
  /** Sant når minst ett «Vet ikke» påvirker prosentene. */
  estimated: boolean;
  patternNote: string;
}

const isDilute = (b: BaseColor) => b === 'blue' || b === 'cream' || b === 'bluetortie';

interface Pass { p: number; guessed: boolean }

/** Sannsynligheten for at forelderen gir videre et vikende (recessivt) anlegg. */
function passRecessive(shows: boolean, carrier: Carrier): Pass {
  if (shows) return { p: 1, guessed: false };
  if (carrier === 'yes') return { p: 0.5, guessed: false };
  if (carrier === 'no') return { p: 0, guessed: false };
  return { p: 0.25, guessed: true };
}

/** Sannsynligheten for at forelderen gir videre et dominant anlegg. */
function passDominant(shows: boolean, carriesOther: Carrier): Pass {
  if (!shows) return { p: 0, guessed: false };
  if (carriesOther === 'yes') return { p: 0.5, guessed: false };
  if (carriesOther === 'no') return { p: 1, guessed: false };
  return { p: 0.75, guessed: true };
}

/** Andel av morens egg som bærer rødt (O). */
function motherRed(b: BaseColor): number {
  if (b === 'red' || b === 'cream') return 1;
  if (b === 'tortie' || b === 'bluetortie') return 0.5;
  return 0;
}

export function calculateColors(mother: ParentColor, father: ParentColor): ColorResult {
  let estimated = false;
  const use = (x: Pass, other: Pass, dominant: boolean) => {
    // Et «vet ikke» teller bare når det faktisk kan endre utfallet.
    if (x.guessed && (dominant ? other.p < 1 : other.p > 0)) estimated = true;
    return x.p;
  };

  const dM = passRecessive(isDilute(mother.base), mother.carriesDilute);
  const dF = passRecessive(isDilute(father.base), father.carriesDilute);
  const dilute = use(dM, dF, false) * use(dF, dM, false);

  const mRed = motherRed(mother.base);
  const fRed = father.base === 'red' || father.base === 'cream' ? 1 : 0;

  const split = (dense: BaseColor, dil: BaseColor, p: number): Outcome[] => [
    { key: dense, label: BASE_COLOR_LABELS[dense], probability: p * (1 - dilute) },
    { key: dil, label: BASE_COLOR_LABELS[dil], probability: p * dilute },
  ];

  const males = [...split('black', 'blue', 1 - mRed), ...split('red', 'cream', mRed)];
  const females = [
    ...split('black', 'blue', (1 - mRed) * (1 - fRed)),
    ...split('red', 'cream', mRed * fRed),
    ...split('tortie', 'bluetortie', mRed * (1 - fRed) + (1 - mRed) * fRed),
  ];

  const recessive = (label: string, yes: string, no: string, a: Pass, b: Pass): TraitOutcome => {
    const p = use(a, b, false) * use(b, a, false);
    return { label, options: [
      { key: 'yes', label: yes, probability: p },
      { key: 'no', label: no, probability: 1 - p },
    ] };
  };
  const dominant = (label: string, yes: string, no: string, a: Pass, b: Pass): TraitOutcome => {
    const p = 1 - (1 - use(a, b, true)) * (1 - use(b, a, true));
    return { label, options: [
      { key: 'yes', label: yes, probability: p },
      { key: 'no', label: no, probability: 1 - p },
    ] };
  };

  const traits: TraitOutcome[] = [
    recessive('Mønster', 'Ensfarget (solid)', 'Tabby',
      passRecessive(!mother.tabby, mother.carriesSolid), passRecessive(!father.tabby, father.carriesSolid)),
    dominant('Sølv / smoke', 'Med sølv / smoke', 'Uten sølv',
      passDominant(mother.silver, mother.carriesNonSilver), passDominant(father.silver, father.carriesNonSilver)),
    dominant('Hvitt', 'Med hvitt', 'Uten hvitt',
      passDominant(mother.white, mother.carriesNonWhite), passDominant(father.white, father.carriesNonWhite)),
    recessive('Maske (colourpoint)', 'Med maske', 'Uten maske',
      passRecessive(mother.point, mother.carriesPoint), passRecessive(father.point, father.carriesPoint)),
  ];

  // Classic is recessive to mackerel; ticked is a separate dominant locus.
  // Solid, ticked and unspecified parents can hide the underlying tabby pattern.
  const pattern = (p: ParentColor) => p.tabby ? p.tabbyPattern ?? 'unknown' : 'unknown';
  const classicPass = (p: ParentColor): Pass => {
    const t = pattern(p);
    if (t === 'classic') return { p: 1, guessed: false };
    if (t === 'mackerel') return passRecessive(false, p.carriesClassic ?? 'unknown');
    return { p: 0.5, guessed: true };
  };
  const tickedPass = (p: ParentColor): Pass => {
    const t = pattern(p);
    if (t === 'ticked') return passDominant(true, p.carriesNonTicked ?? 'unknown');
    if (t === 'unknown') return { p: 0.5, guessed: true };
    return { p: 0, guessed: false };
  };
  const cM = classicPass(mother), cF = classicPass(father);
  const tM = tickedPass(mother), tF = tickedPass(father);
  const ticked = 1 - (1 - tM.p) * (1 - tF.p);
  const classic = cM.p * cF.p;
  const tabby = traits[0].options[1].probability;
  const uncertain = cM.guessed || cF.guessed || tM.guessed || tF.guessed;
  const patternOptions = [
    { key: 'classic', label: TABBY_LABELS.classic, probability: tabby * (1 - ticked) * classic },
    { key: 'mackerel', label: TABBY_LABELS.mackerel, probability: tabby * (1 - ticked) * (1 - classic) },
    { key: 'ticked', label: TABBY_LABELS.ticked, probability: tabby * ticked },
  ];
  if (tabby > 0 && uncertain) estimated = true;
  traits.push({ label: 'Tabbymønster', options: patternOptions });
  return { females, males, traits, estimated,
    patternNote: 'Spottet tabby (24) kan ikke beregnes eller utelukkes sikkert fra synlig mønster alene. Modifiserende gener påvirker flekkene. Makrellutfallet kan derfor også omfatte spottet mønster. På ticket og ensfarget katt kan grunnmønsteret være skjult. Røde og creme katter kan vise mønster også når de er genetisk ensfarget; mønsterprosentene gjelder agouti-kattunger.',
  };
}

const EPS = 1e-9;
export const possible = (list: Outcome[]) => list.filter((o) => o.probability > EPS);
export const impossible = (list: Outcome[]) => list.filter((o) => o.probability <= EPS);
export const percent = (p: number) => {
  const v = p * 100;
  if (v > 0 && v < 1) return '<1 %';
  return `${Math.round(v * 10) / 10} %`.replace('.', ',');
};
