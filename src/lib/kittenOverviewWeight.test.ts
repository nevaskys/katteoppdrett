import { describe, expect, it } from 'vitest';
import { kittenOverviewWeight, overviewWeightWarnings } from './kittenOverviewWeight';

const today = new Date('2026-12-20T12:00:00');
const kitten = (weight: number, date = '2026-12-20') => ({ birth_weight: 100, weight_log: [{ date: '2026-12-19', weight: 120 }, { date, weight }] });
describe('Vektvarsler på kattungeoversikten', () => {
  it('varsler vektnedgang', () => {
    expect(kittenOverviewWeight(kitten(118), '2026-12-18', today)).toMatchObject({ level: 'red', gainGrams: -2 });
  });
  it('varsler ingen økning', () => {
    expect(kittenOverviewWeight(kitten(120), '2026-12-18', today)).toMatchObject({ level: 'red', gainGrams: 0 });
  });
  it('viser lav økning etter eksisterende 5-prosentregel, men ikke normal økning', () => {
    expect(kittenOverviewWeight(kitten(125), '2026-12-18', today)).toMatchObject({ level: 'yellow' });
    expect(kittenOverviewWeight(kitten(126), '2026-12-18', today)).toBeNull();
  });
  it.each(['deceased', 'stillborn', 'died'])('varsler ikke for dødsmerking %s', (complication_type) => {
    expect(kittenOverviewWeight({ ...kitten(118), complication_type }, '2026-12-18', today)).toBeNull();
  });
  it('viser ikke gamle eller fremtidige vekter som et aktuelt varsel', () => {
    expect(kittenOverviewWeight(kitten(118), '2026-12-18', new Date('2026-12-25T12:00:00'))).toBeNull();
    expect(kittenOverviewWeight(kitten(118), '2026-12-18', new Date('2026-12-18T12:00:00'))).toBeNull();
  });
  it('påstår ikke døgnøkning uten to påfølgende dager', () => {
    expect(kittenOverviewWeight(kitten(118, '2026-12-21'), '2026-12-18', new Date('2026-12-21T12:00:00'))).toBeNull();
    expect(kittenOverviewWeight({ birth_weight: 100, weight_log: [] }, '2026-12-20', today)).toBeNull();
  });
  it('lister varsler på oversikten med lenke til kattungen, de alvorligste først', () => {
    const litters = [{ id: 'l1', name: '3A', birthDate: '2026-12-10' }];
    const rows = [
      { id: 'ok', litter_id: 'l1', name: 'Fin', ...kitten(130) },
      { id: 'low', litter_id: 'l1', name: null, color_code: 'green', ...kitten(125) },
      { id: 'down', litter_id: 'l1', name: 'Rød', ...kitten(118) },
      { id: 'dead', litter_id: 'l1', name: 'Død', ...kitten(118), complication_type: 'deceased' },
      { id: 'other', litter_id: 'l2', name: 'Annet kull', ...kitten(118) },
    ];
    const list = overviewWeightWarnings(rows, litters, today);
    expect(list.map((w) => [w.kittenId, w.level])).toEqual([['down', 'red'], ['low', 'yellow']]);
    expect(list[0].link).toBe('/litters/l1/kittens?kitten=down');
    expect(list[0].litterName).toBe('3A');
  });
});