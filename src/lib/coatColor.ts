// Fargekalkulator: arvegang for grunnfarge (kjønnsbundet rød), sjokolade/cinnamon (B-locus),
// fortynning, tabby/ensfarget, sølv, hvitt, dominant hvit, maske (colourpoint) og hårlengde.
// Brukes av /test-mating/colors.

export type BaseColor =
  | 'black' | 'blue' | 'chocolate' | 'lilac' | 'cinnamon' | 'fawn' | 'red' | 'cream'
  | 'tortie' | 'bluetortie' | 'choctortie' | 'lilactortie' | 'cinntortie' | 'fawntortie';
export type HairLength = 'long' | 'short';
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
  /** B-locus: sort (B) dominerer over sjokolade (b), som dominerer over cinnamon (b'). */
  carriesChocolate: Carrier;
  carriesCinnamon: Carrier;
  hair: HairLength;
  /** Bare for korthår: bærer katten langhår (vikende)? */
  carriesLonghair: Carrier;
  /** Dominant hvit (W): helhvit katt som skjuler farge og mønster. */
  dominantWhite: boolean;
  carriesNonDominantWhite: Carrier;
}

export const BASE_COLOR_LABELS: Record<BaseColor, string> = {
  black: 'Sort / brun (seal)',
  blue: 'Blå',
  chocolate: 'Sjokolade',
  lilac: 'Lilla',
  cinnamon: 'Cinnamon',
  fawn: 'Fawn',
  red: 'Rød',
  cream: 'Creme',
  tortie: 'Brunskilpadde',
  bluetortie: 'Blåskilpadde',
  choctortie: 'Sjokoladeskilpadde',
  lilactortie: 'Lillaskilpadde',
  cinntortie: 'Cinnamonskilpadde',
  fawntortie: 'Fawnskilpadde',
};

export const MALE_COLORS: BaseColor[] = ['black', 'blue', 'chocolate', 'lilac', 'cinnamon', 'fawn', 'red', 'cream'];
export const FEMALE_COLORS: BaseColor[] = [...MALE_COLORS, 'tortie', 'bluetortie', 'choctortie', 'lilactortie', 'cinntortie', 'fawntortie'];

type Brown = 'B' | 'b' | 'l';
/** Hva fargen viser: rødt (n = ikke rød, r = rød, t = skilpadde), B-locus (null = skjult av rødt) og fortynning. */
const PARTS: Record<BaseColor, { o: 'n' | 'r' | 't'; b: Brown | null; d: boolean }> = {
  black: { o: 'n', b: 'B', d: false }, blue: { o: 'n', b: 'B', d: true },
  chocolate: { o: 'n', b: 'b', d: false }, lilac: { o: 'n', b: 'b', d: true },
  cinnamon: { o: 'n', b: 'l', d: false }, fawn: { o: 'n', b: 'l', d: true },
  red: { o: 'r', b: null, d: false }, cream: { o: 'r', b: null, d: true },
  tortie: { o: 't', b: 'B', d: false }, bluetortie: { o: 't', b: 'B', d: true },
  choctortie: { o: 't', b: 'b', d: false }, lilactortie: { o: 't', b: 'b', d: true },
  cinntortie: { o: 't', b: 'l', d: false }, fawntortie: { o: 't', b: 'l', d: true },
};
/** Det synlige B-locus-uttrykket; null for rød og creme, der det er skjult. */
export const brownOf = (b: BaseColor): Brown | null => PARTS[b].b;
export const isDiluteColor = (b: BaseColor) => PARTS[b].d;
const SOLID_KEYS: Record<Brown, [BaseColor, BaseColor]> = { B: ['black', 'blue'], b: ['chocolate', 'lilac'], l: ['cinnamon', 'fawn'] };
const TORTIE_KEYS: Record<Brown, [BaseColor, BaseColor]> = { B: ['tortie', 'bluetortie'], b: ['choctortie', 'lilactortie'], l: ['cinntortie', 'fawntortie'] };

export const defaultParent = (): ParentColor => ({
  base: 'black', tabby: false, silver: false, white: false, point: false,
  carriesDilute: 'unknown', carriesSolid: 'unknown', carriesPoint: 'unknown',
  carriesNonSilver: 'unknown', carriesNonWhite: 'unknown',
  tabbyPattern: 'unknown', carriesClassic: 'unknown', carriesNonTicked: 'unknown',
  // Sjokolade og cinnamon finnes ikke i de fleste raser, så de står som «Nei» til brukeren endrer det.
  carriesChocolate: 'no', carriesCinnamon: 'no',
  hair: 'long', carriesLonghair: 'unknown',
  dominantWhite: false, carriesNonDominantWhite: 'unknown',
});

export interface Outcome { key: string; label: string; probability: number }
export interface TraitOutcome { label: string; options: Outcome[] }

export interface ColorResult {
  females: Outcome[];
  males: Outcome[];
  traits: TraitOutcome[];
  /** Sant når minst ett «Vet ikke» påvirker prosentene. */
  estimated: boolean;
  /** Sant når en forelder er dominant hvit, slik at fargen under det hvite er oppgitt av brukeren. */
  whiteParent: boolean;
  /** Sant når begge foreldrene er dominant hvite. */
  bothWhite: boolean;
  patternNote: string;
}

const isDilute = isDiluteColor;

/** Fordelingen av B-locus-anlegg forelderen gir videre. */
function brownGametes(p: ParentColor): { g: Record<Brown, number>; guessed: boolean } {
  const shown = brownOf(p.base);
  if (shown === 'l') return { g: { B: 0, b: 0, l: 1 }, guessed: false };
  if (shown === 'b') {
    if (p.carriesCinnamon === 'yes') return { g: { B: 0, b: 0.5, l: 0.5 }, guessed: false };
    if (p.carriesCinnamon === 'no') return { g: { B: 0, b: 1, l: 0 }, guessed: false };
    return { g: { B: 0, b: 0.75, l: 0.25 }, guessed: true };
  }
  // Sort synlig, eller skjult av rødt: det andre anlegget er B, b eller b'.
  if (p.carriesChocolate === 'yes') return { g: { B: 0.5, b: 0.5, l: 0 }, guessed: false };
  if (p.carriesCinnamon === 'yes') return { g: { B: 0.5, b: 0, l: 0.5 }, guessed: false };
  const wb = p.carriesChocolate === 'unknown' ? 1 : 0;
  const wl = p.carriesCinnamon === 'unknown' ? 1 : 0;
  const total = 1 + wb + wl;
  return { g: { B: 0.5 + 0.5 / total, b: 0.5 * wb / total, l: 0.5 * wl / total }, guessed: wb + wl > 0 };
}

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
  const o = PARTS[b].o;
  return o === 'r' ? 1 : o === 't' ? 0.5 : 0;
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
  const fRed = PARTS[father.base].o === 'r' ? 1 : 0;

  // B-locus: sort dominerer over sjokolade, som dominerer over cinnamon.
  const bM = brownGametes(mother), bF = brownGametes(father);
  if ((bM.guessed && bF.g.B < 1) || (bF.guessed && bM.g.B < 1)) estimated = true;
  const pCinnamon = bM.g.l * bF.g.l;
  const pBlack = 1 - (1 - bM.g.B) * (1 - bF.g.B);
  const brown: Record<Brown, number> = { B: pBlack, b: Math.max(0, 1 - pBlack - pCinnamon), l: pCinnamon };
  const BROWNS: Brown[] = ['B', 'b', 'l'];

  const split = ([dense, dil]: [BaseColor, BaseColor], p: number): Outcome[] => [
    { key: dense, label: BASE_COLOR_LABELS[dense], probability: p * (1 - dilute) },
    { key: dil, label: BASE_COLOR_LABELS[dil], probability: p * dilute },
  ];
  const byBrown = (keys: Record<Brown, [BaseColor, BaseColor]>, p: number) => BROWNS.flatMap((b) => split(keys[b], p * brown[b]));

  const males = [...byBrown(SOLID_KEYS, 1 - mRed), ...split(['red', 'cream'], mRed)];
  const females = [
    ...byBrown(SOLID_KEYS, (1 - mRed) * (1 - fRed)),
    ...split(['red', 'cream'], mRed * fRed),
    ...byBrown(TORTIE_KEYS, mRed * (1 - fRed) + (1 - mRed) * fRed),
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
    recessive('Hårlengde', 'Langhår', 'Korthår',
      passRecessive(mother.hair === 'long', mother.carriesLonghair), passRecessive(father.hair === 'long', father.carriesLonghair)),
    dominant('Dominant hvit', 'Helhvit (dominant hvit)', 'Ikke helhvit',
      passDominant(mother.dominantWhite, mother.carriesNonDominantWhite), passDominant(father.dominantWhite, father.carriesNonDominantWhite)),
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
    whiteParent: mother.dominantWhite || father.dominantWhite,
    bothWhite: mother.dominantWhite && father.dominantWhite,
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
