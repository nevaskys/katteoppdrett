import { describe, expect, it } from 'vitest';
import { enteredByLabel, fosterMayOpen } from './fosterAccess';

describe('fôrvertens tilgang', () => {
  it('åpner bare katter og kull', () => {
    for (const path of ['/cats', '/cats/abc', '/litters', '/litters/new', '/litters/abc/kittens', '/litters/abc/birth', '/litters/abc/edit']) {
      expect(fosterMayOpen(path)).toBe(true);
    }
    for (const path of ['/', '/economy', '/tasks', '/settings', '/judging-results', '/test-mating', '/suggestions', '/catsx']) {
      expect(fosterMayOpen(path)).toBe(false);
    }
  });
  it('åpner registrering/redigering bare når den konkrete katten eller resultatet er tilgjengelig', () => {
    const id = '12345678-1234-1234-1234-123456789abc';
    expect(fosterMayOpen(`/judging-results/${id}`)).toBe(true);
    expect(fosterMayOpen(`/judging-results/${id}/edit`)).toBe(false);
    expect(fosterMayOpen(`/judging-results/${id}/edit`, true)).toBe(true);
    expect(fosterMayOpen('/judging-results/new', true)).toBe(true);
    expect(fosterMayOpen('/judging-results/new')).toBe(false);
    expect(fosterMayOpen('/judging-results')).toBe(false);
  });
  it('kan ikke legge til eller redigere selve katten', () => {
    expect(fosterMayOpen('/cats/new')).toBe(false);
    expect(fosterMayOpen('/cats/abc/edit')).toBe(false);
  });
});

describe('hvem som har lagt inn hva', () => {
  const people = { foster: 'Kari Fôrvert' };
  it('viser ingenting for egne og gamle registreringer', () => {
    expect(enteredByLabel('me', 'me', people, false)).toBeNull();
    expect(enteredByLabel(null, 'me', people, false)).toBeNull();
  });
  it('viser navnet på den som la inn', () => {
    expect(enteredByLabel('foster', 'me', people, false)).toBe('Lagt inn av Kari Fôrvert');
    expect(enteredByLabel('foster', 'me', people, false, 'Sist endret')).toBe('Sist endret av Kari Fôrvert');
  });
  it('sier fra når fôrverten ikke lenger har tilgang', () => {
    expect(enteredByLabel('gone', 'me', people, false)).toBe('Lagt inn av tidligere fôrvert');
    expect(enteredByLabel('gone', 'me', {}, true)).toBe('Lagt inn av en annen');
  });
});
