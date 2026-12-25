import { describe, expect, it } from 'vitest';
import { activityLink, activityText } from './fosterActivity';

describe('varsel om det fôrverten har gjort', () => {
  it('sier fra om ny vekt på en kattunge, med kullet', () => {
    expect(activityText({ what: 'kitten_weight', action: 'edited', title: 'Rød', litter_name: '3A' })).toBe('registrerte vekt på Rød (kull 3A)');
  });
  it('skiller mellom lagt til og endret', () => {
    expect(activityText({ what: 'kitten_note', action: 'added', title: null, litter_name: '3A' })).toBe('la inn et notat på en kattunge (kull 3A)');
    expect(activityText({ what: 'kitten_note', action: 'edited', title: 'Blå', litter_name: null })).toBe('endret et notat på Blå');
    expect(activityText({ what: 'cat_weight', action: 'added', title: 'Una', litter_name: null })).toBe('registrerte vekt eller notat på Una');
    expect(activityText({ what: 'litter', action: 'added', title: '4A', litter_name: null })).toBe('la til kullet 4A');
  });
  it('forteller om registrering og redigering av utstillingsresultater', () => {
    expect(activityText({ what: 'judging_result', action: 'added', title: 'Una', litter_name: null })).toBe('la til et utstillingsresultat for Una');
    expect(activityText({ what: 'judging_result', action: 'edited', title: 'Una', litter_name: null })).toBe('endret et utstillingsresultat for Una');
    expect(activityLink({ what: 'judging_result', cat_id: 'c', litter_id: null, kitten_id: null })).toBe('/cats/c');
  });
  it('lenker til kattungen, kullet, fødselsloggen eller katten', () => {
    expect(activityLink({ what: 'kitten_weight', cat_id: null, litter_id: 'l', kitten_id: 'k' })).toBe('/litters/l/kittens?kitten=k');
    expect(activityLink({ what: 'birth_log', cat_id: 'c', litter_id: 'l', kitten_id: null })).toBe('/litters/l/birth');
    expect(activityLink({ what: 'mother_weight', cat_id: 'c', litter_id: 'l', kitten_id: null })).toBe('/litters/l');
    expect(activityLink({ what: 'cat_behaviour', cat_id: 'c', litter_id: null, kitten_id: null })).toBe('/cats/c');
  });
});
