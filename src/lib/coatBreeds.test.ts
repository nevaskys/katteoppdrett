import { describe, it, expect } from 'vitest';
import { calculateColors, defaultParent, ParentColor } from './coatColor';
import { applyBreed, colorAllowed, notRecognised, traitHidden } from './coatBreeds';

const cat = (o: Partial<ParentColor>): ParentColor => ({ ...defaultParent(), ...o });

describe('rasevalg i fargekalkulatoren', () => {
  it('Maine Coon, Sibirkatt og Neva Masquerade godkjenner ikke sjokolade, lilla, cinnamon eller fawn', () => {
    for (const b of ['MCO', 'SIB', 'NEM', 'NFO'] as const) {
      for (const c of ['chocolate', 'lilac', 'cinnamon', 'fawn', 'choctortie', 'fawntortie'] as const) expect(colorAllowed(b, c)).toBe(false);
      expect(colorAllowed(b, 'bluetortie')).toBe(true);
    }
  });
  it('Ragdoll godkjenner sjokolade og lilla, men ikke cinnamon og fawn', () => {
    expect(colorAllowed('RAG', 'lilac')).toBe(true);
    expect(colorAllowed('RAG', 'cinnamon')).toBe(false);
    expect(colorAllowed('BSH', 'fawn')).toBe(true);
  });
  it('Neva Masquerade har alltid maske, Maine Coon aldri', () => {
    expect(applyBreed(cat({ base: 'chocolate', dominantWhite: true, hair: 'short' }), 'NEM'))
      .toMatchObject({ base: 'black', point: true, dominantWhite: false, hair: 'long' });
    expect(applyBreed(cat({ point: true, carriesChocolate: 'yes' }), 'MCO')).toMatchObject({ point: false, carriesChocolate: 'no' });
    expect(applyBreed(cat({ silver: true }), 'RAG').silver).toBe(false);
  });
  it('valget «Alle raser» endrer ingenting', () => {
    const p = cat({ base: 'fawn', point: true, dominantWhite: true, hair: 'short' });
    expect(applyBreed(p, 'any')).toEqual(p);
  });
  it('maske fra to Sibirkatter som bærer anlegget merkes som ikke godkjent', () => {
    const p = applyBreed(cat({ carriesPoint: 'yes' }), 'SIB');
    const r = calculateColors(p, p);
    expect(notRecognised(r, 'SIB')).toEqual(['Med maske']);
    expect(notRecognised(r, 'any')).toEqual([]);
    expect(traitHidden(r, 'SIB', 'Hårlengde')).toBe(true);
    expect(traitHidden(r, 'SIB', 'Maske (colourpoint)')).toBe(false);
  });
  it('to Neva Masquerade gir ingenting som ikke er godkjent', () => {
    const p = applyBreed(cat({}), 'NEM');
    const r = calculateColors(p, p);
    expect(notRecognised(r, 'NEM')).toEqual([]);
    expect(traitHidden(r, 'NEM', 'Maske (colourpoint)')).toBe(true);
    expect(traitHidden(r, 'NEM', 'Dominant hvit')).toBe(true);
  });
});
