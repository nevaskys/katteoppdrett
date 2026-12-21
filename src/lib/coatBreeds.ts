// Rasevalg for fargekalkulatoren: hvilke farger og tegninger FIFe godkjenner per rase.
// Kilde: FIFes rasestandarder (MCO, NFO, SIB/NEM, RAG, SBI, BLH/BSH), lest desember 2026.
// Rasen endrer aldri arvegangen, bare hvilke valg som vises og hva som merkes som ikke godkjent.
import { BaseColor, ColorResult, ParentColor, brownOf, possible } from './coatColor';

export type BreedId = 'any' | 'NEM' | 'SIB' | 'MCO' | 'NFO' | 'RAG' | 'SBI' | 'BSH' | 'BLH';

export interface BreedRule {
  label: string;
  /** Sjokolade og lilla godkjent. */
  chocolate: boolean;
  /** Cinnamon og fawn godkjent. */
  cinnamon: boolean;
  point: 'always' | 'never' | 'any';
  silver: boolean;
  dominantWhite: boolean;
  hair: 'long' | 'short' | 'any';
}

export const BREEDS: Record<BreedId, BreedRule> = {
  any: { label: 'Alle raser / annen rase', chocolate: true, cinnamon: true, point: 'any', silver: true, dominantWhite: true, hair: 'any' },
  NEM: { label: 'Neva Masquerade (NEM)', chocolate: false, cinnamon: false, point: 'always', silver: true, dominantWhite: false, hair: 'long' },
  SIB: { label: 'Sibirkatt (SIB)', chocolate: false, cinnamon: false, point: 'never', silver: true, dominantWhite: true, hair: 'long' },
  MCO: { label: 'Maine Coon (MCO)', chocolate: false, cinnamon: false, point: 'never', silver: true, dominantWhite: true, hair: 'long' },
  NFO: { label: 'Norsk skogkatt (NFO)', chocolate: false, cinnamon: false, point: 'never', silver: true, dominantWhite: true, hair: 'long' },
  RAG: { label: 'Ragdoll (RAG)', chocolate: true, cinnamon: false, point: 'always', silver: false, dominantWhite: false, hair: 'long' },
  SBI: { label: 'Hellig birma (SBI)', chocolate: true, cinnamon: false, point: 'always', silver: true, dominantWhite: false, hair: 'long' },
  BSH: { label: 'Britisk korthår (BSH)', chocolate: true, cinnamon: true, point: 'any', silver: true, dominantWhite: true, hair: 'short' },
  BLH: { label: 'Britisk langhår (BLH)', chocolate: true, cinnamon: true, point: 'any', silver: true, dominantWhite: true, hair: 'long' },
};
export const BREED_IDS = Object.keys(BREEDS) as BreedId[];
export const isBreedId = (v: string | null): v is BreedId => !!v && v in BREEDS;

export const isSiberianPair = (mother: BreedId, father: BreedId): boolean =>
  [mother, father].every((b) => b === 'SIB' || b === 'NEM');

/** Søskenrasene bestemmes av maskearven, ikke av hvilken forelder som er mor. */
export function siberianOffspring(result: ColorResult, mother: BreedId, father: BreedId) {
  if (!isSiberianPair(mother, father)) return [];
  const options = result.traits.find((t) => t.label === 'Maske (colourpoint)')?.options ?? [];
  return options.map((o) => ({ ...o, label: o.key === 'yes' ? 'Neva Masquerade (med maske)' : 'Sibirkatt (uten maske)' }));
}

/** Er grunnfargen godkjent i rasen? */
export function colorAllowed(breed: BreedId, color: BaseColor): boolean {
  const r = BREEDS[breed];
  const b = brownOf(color);
  if (b === 'b') return r.chocolate;
  if (b === 'l') return r.cinnamon;
  return true;
}

/** Tilpasser en forelder til rasen: bare godkjente valg blir stående. */
export function applyBreed(p: ParentColor, breed: BreedId): ParentColor {
  const r = BREEDS[breed];
  const next = { ...p };
  if (!colorAllowed(breed, next.base)) next.base = 'black';
  if (!r.chocolate) next.carriesChocolate = 'no';
  if (!r.cinnamon) next.carriesCinnamon = 'no';
  if (r.point === 'always') next.point = true;
  if (r.point === 'never') next.point = false;
  if (!r.silver) next.silver = false;
  if (!r.dominantWhite) next.dominantWhite = false;
  if (r.hair !== 'any') next.hair = r.hair;
  return next;
}

/** Mulige utfall som rasen ikke godkjenner. */
export function notRecognised(result: ColorResult, breed: BreedId): string[] {
  const r = BREEDS[breed];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const o of possible([...result.females, ...result.males])) {
    if (!seen.has(o.key) && !colorAllowed(breed, o.key as BaseColor)) { seen.add(o.key); out.push(o.label); }
  }
  const can = (label: string, key: string) =>
    (result.traits.find((t) => t.label === label)?.options.find((o) => o.key === key)?.probability ?? 0) > 1e-9;
  if (r.point === 'never' && can('Maske (colourpoint)', 'yes')) out.push('Med maske');
  if (r.point === 'always' && can('Maske (colourpoint)', 'no')) out.push('Uten maske');
  if (!r.silver && can('Sølv / smoke', 'yes')) out.push('Med sølv / smoke');
  if (!r.dominantWhite && can('Dominant hvit', 'yes')) out.push('Helhvit (dominant hvit)');
  if (r.hair === 'long' && can('Hårlengde', 'no')) out.push('Korthår');
  if (r.hair === 'short' && can('Hårlengde', 'yes')) out.push('Langhår');
  return out;
}

/** Egenskaper som ikke trenger egen linje i resultatet fordi rasen bare har én variant. */
export function traitHidden(result: ColorResult, breed: BreedId, label: string): boolean {
  const r = BREEDS[breed];
  const p = (key: string) => result.traits.find((t) => t.label === label)?.options.find((o) => o.key === key)?.probability ?? 0;
  if (label === 'Hårlengde') return (r.hair === 'long' && p('yes') >= 1 - 1e-9) || (r.hair === 'short' && p('no') >= 1 - 1e-9);
  if (label === 'Dominant hvit') return !r.dominantWhite && p('yes') <= 1e-9;
  if (label === 'Sølv / smoke') return !r.silver && p('yes') <= 1e-9;
  if (label === 'Maske (colourpoint)') return r.point === 'always' && p('yes') >= 1 - 1e-9;
  return false;
}
