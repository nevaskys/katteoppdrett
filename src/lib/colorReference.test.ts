import { REFERENCE_BREEDS } from './colorReferenceBreeds';
import { EMS_ENTRIES, EXAMPLE_ENTRIES, GUIDE_COLOR_ENTRIES, GUIDE_PATTERN_ENTRIES, INHERITANCE_ENTRIES, GUIDE_EXAMPLE_ENTRIES } from './colorReferenceContent';
import { ownReferenceBreeds, referenceBreedOf, referenceTraitStatus, searchReferenceEntries } from './colorReference';

it('includes all 48 fully and two preliminary FIFe breeds without duplicates',()=>{
  expect(REFERENCE_BREEDS.filter(b=>!b.preliminary)).toHaveLength(48);
  expect(REFERENCE_BREEDS.filter(b=>b.preliminary).map(b=>b.code)).toEqual(['BOM','LYO']);
  expect(new Set(REFERENCE_BREEDS.map(b=>b.code)).size).toBe(50);
});
it('prioritises registered breeds by full name, English alias or EMS code without duplicates',()=>{
  expect(ownReferenceBreeds(['Neva Masquerade','NEM','British Shorthair','Norsk skogkatt','Annen rase']).map(b=>b.code)).toEqual(['BSH','NEM','NFO']);
  expect(referenceBreedOf('Sibirkatt (SIB)')?.code).toBe('SIB');
  expect(referenceBreedOf('Maine Coontest')).toBeUndefined();
});
it('finds codes, colour names and breed-specific properties without requiring accents or case',()=>{
  expect(searchReferenceEntries(EMS_ENTRIES,'bla').some(e=>e.code==='a')).toBe(true);
  expect(searchReferenceEntries(EMS_ENTRIES,'84 non-roan').map(e=>e.code)).toEqual(['84']);
  expect(searchReferenceEntries(EMS_ENTRIES,'NEM sjokolade',referenceBreedOf('NEM'),true).some(e=>e.code==='b')).toBe(true);
});
it('keeps another breed’s restricted code searchable in EMS without approving it',()=>{
  const neva=referenceBreedOf('NEM')!;
  expect(searchReferenceEntries(EMS_ENTRIES,'charcoal',neva,true).some(e=>e.code==='14')).toBe(true);
  expect(referenceTraitStatus('14',neva)).toBe('not-approved');
  expect(referenceTraitStatus('14',referenceBreedOf('BEN')!)).toBe('preliminary');
});
it('distinguishes genetic colour possibilities from approved breed traits',()=>{
  expect(referenceTraitStatus('b',referenceBreedOf('NEM')!)).toBe('not-approved');
  expect(referenceTraitStatus('b',referenceBreedOf('BSH')!)).toBe('approved');
  expect(referenceTraitStatus('s',referenceBreedOf('BSH')!)).toBe('check');
});
it('handles breed-specific use of mitted, snowshoe, amber and corin',()=>{
  expect(referenceTraitStatus('04',referenceBreedOf('RAG')!)).toBe('approved');
  expect(referenceTraitStatus('04',referenceBreedOf('SBI')!)).toBe('not-approved');
  expect(referenceTraitStatus('05',referenceBreedOf('SNO')!)).toBe('approved');
  expect(referenceTraitStatus('05',referenceBreedOf('RAG')!)).toBe('not-approved');
  expect(referenceTraitStatus('t',referenceBreedOf('NFO')!)).toBe('approved');
  expect(referenceTraitStatus('t',referenceBreedOf('KBL')!)).toBe('not-approved');
  expect(referenceTraitStatus('u',referenceBreedOf('SIB')!)).toBe('approved');
  expect(referenceTraitStatus('u',referenceBreedOf('KBL')!)).toBe('not-approved');
});
it('limits example search to the selected breed and supplies examples for every breed',()=>{
  expect(searchReferenceEntries(EXAMPLE_ENTRIES,'',referenceBreedOf('NEM')).every(e=>e.breeds?.includes('NEM'))).toBe(true);
  expect(new Set(EXAMPLE_ENTRIES.flatMap(e=>e.breeds||[])).size).toBe(50);
});
it('searches the general guide without a saved breed restricting colours and patterns',()=>{
  expect(searchReferenceEntries(GUIDE_COLOR_ENTRIES,'sjokolade').some(e=>e.code==='b')).toBe(true);
  expect(searchReferenceEntries(GUIDE_PATTERN_ENTRIES,'amber').some(e=>e.id==='amber')).toBe(true);
  expect(searchReferenceEntries(GUIDE_PATTERN_ENTRIES,'spotted').some(e=>e.code==='24')).toBe(true);
});
it('finds hidden traits and inheritance examples by accent-free words and keywords',()=>{
  expect(searchReferenceEntries(INHERITANCE_ENTRIES,'genbærere').some(e=>e.id==='carrier')).toBe(true);
  expect(searchReferenceEntries(INHERITANCE_ENTRIES,'DNA').some(e=>e.id==='dna')).toBe(true);
  expect(searchReferenceEntries(GUIDE_EXAMPLE_ENTRIES,'bla Punnett').map(e=>e.id)).toEqual(['dilution-pair']);
  expect(searchReferenceEntries(GUIDE_EXAMPLE_ENTRIES,'zzzzutenfunnet')).toEqual([]);
});