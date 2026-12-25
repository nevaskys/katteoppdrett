import { REFERENCE_BREEDS, ReferenceBreed } from './colorReferenceBreeds';
import { ReferenceEntry } from './colorReferenceContent';
export const normalizeReferenceText = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
export function referenceBreedOf(value: string | null | undefined): ReferenceBreed | undefined {
  if (!value) return undefined;
  const term = normalizeReferenceText(value);
  return REFERENCE_BREEDS.find(b => [b.code,b.name,...b.aliases].some(v=>normalizeReferenceText(v)===term))
    || REFERENCE_BREEDS.find(b=> new RegExp(`(^|[^a-z])${b.code.toLowerCase()}([^a-z]|$)`).test(term));
}
export function ownReferenceBreeds(values: string[]): ReferenceBreed[] {
  const codes = new Set(values.map(v=>referenceBreedOf(v)?.code).filter(Boolean));
  return REFERENCE_BREEDS.filter(b=>codes.has(b.code)).sort((a,b)=>a.name.localeCompare(b.name,'nb'));
}
export function matchesReference(search: string, ...values: (string | undefined)[]): boolean {
  const words = normalizeReferenceText(search).split(' ').filter(Boolean);
  const text = normalizeReferenceText(values.filter(Boolean).join(' '));
  return words.every(w=>text.includes(w));
}
export function searchReferenceEntries(entries: ReferenceEntry[], search: string, breed?: ReferenceBreed, includeOtherBreeds = false) {
  return entries.filter(e => (includeOtherBreeds || !e.breeds || !breed || e.breeds.includes(breed.code)) && matchesReference(search, e.code,e.name,e.text,...(e.keywords||[]),...((e.breeds||[]).flatMap(code=>{
    const b=referenceBreedOf(code); return b?[b.code,b.name,...b.aliases]:[code];
  })),breed?.name,breed?.code));
}
export type TraitStatus = 'approved' | 'not-approved' | 'preliminary' | 'check';
/** A trait status is not approval of every possible combination and never validates saved cats. */
export function referenceTraitStatus(code: string, breed: ReferenceBreed): TraitStatus {
  if (/^[nabcdefghjopqrw]$/.test(code)) return breed.baseCodes.includes(code)?'approved':'not-approved';
  if (code==='04') return breed.code==='RAG'?'approved':'not-approved';
  if (code==='05') return breed.code==='SNO'?'approved':'not-approved';
  if (code==='14') return breed.code==='BEN'?'preliminary':'not-approved';
  if (code==='t') return breed.code==='NFO'?'approved':'not-approved';
  if (code==='u') return ['BLH','BSH','SIB','NEM'].includes(breed.code)?'approved':'not-approved';
  if (['51','52','53','54'].includes(code)) return ['CYM','MAN'].includes(breed.code)?'approved':'not-approved';
  if (code==='71') return 'not-approved';
  if (code==='72') return ['ACL','ACS'].includes(breed.code)?'approved':'not-approved';
  if (['81','82','83'].includes(code) && !['DSP','PEB'].includes(breed.code)) return 'not-approved';
  if (code==='84') return 'not-approved';
  if (['m','x','non','68'].includes(code)) return 'not-approved';
  return 'check';
}
