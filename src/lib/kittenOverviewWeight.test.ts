import { describe, expect, it } from 'vitest';
import { kittenOverviewWeight, overviewWeightWarnings } from './kittenOverviewWeight';

const today = new Date('2026-12-20T12:00:00');
const kitten = (weight: number, date = '2026-12-20') => ({ birth_weight: 100, weight_log: [{ date: '2026-12-19', weight: 120 }, { date, weight }] });
const kinds = (weight: number) => kittenOverviewWeight(kitten(weight), '2026-12-18', today)?.alerts.map((a) => a.kind) ?? [];

describe('Vektvarsler på kattungeoversikten', () => {
  it('varsler nedgang én gang når forrige veiing var dagen før', () => {
    expect(kinds(118)).toEqual(['drop']);
  });
  it('varsler ingen økning over et døgn', () => {
    expect(kittenOverviewWeight(kitten(120), '2026-12-18', today)).toMatchObject({ level: 'red', alerts: [{ kind: 'daily', comparison: { grams: 0 } }] });
  });
  it('bruker prosent i første uke og gram fra 8 til 28 døgn', () => {
    expect(kinds(127)).toEqual([]); // 7 g, 5,8 %, normalt i første uke
    expect(kinds(128)).toEqual([]); // 8 g, 6,7 %
    const big = { birth_weight: 100, weight_log: [{ date: '2026-12-19', weight: 400 }, { date: '2026-12-20', weight: 418 }] };
    expect(kittenOverviewWeight(big, '2026-12-01', today)).toBeNull(); // 18 g er normalt fra 8 til 28 døgn
  });
  it.each(['deceased', 'stillborn', 'died'])('varsler ikke for dødsmerking %s', (complication_type) => {
    expect(kittenOverviewWeight({ ...kitten(118), complication_type }, '2026-12-18', today)).toBeNull();
  });
  it('viser ikke gamle eller fremtidige vekter som et aktuelt varsel', () => {
    expect(kittenOverviewWeight(kitten(118), '2026-12-18', new Date('2026-12-25T12:00:00'))).toBeNull();
    expect(kittenOverviewWeight(kitten(118), '2026-12-18', new Date('2026-12-18T12:00:00'))).toBeNull();
  });
  it('påstår ikke noe om døgnet når dagen før mangler, men sier fra om nedgang', () => {
    const gap = kittenOverviewWeight(kitten(118, '2026-12-21'), '2026-12-18', new Date('2026-12-21T12:00:00'));
    expect(gap?.alerts.map((a) => a.kind)).toEqual(['drop']);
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


import {DEFAULT_WEIGHT_SETTINGS,DEFAULT_GAIN_RULES} from './weightSettings';
it('endring og reset av grenser vurderer aktive varsler på nytt uten å endre veiinger',()=>{
 const rows=[{id:'a',litter_id:'l',name:'A',birth_weight:null,weight_log:[{date:'2026-12-19',weight:500,time:'10:00'},{date:'2026-12-20',weight:514,time:'10:00'}]}];
 const litters=[{id:'l',name:'L',birthDate:'2026-12-10'}];const original=JSON.stringify(rows);
 const r={...DEFAULT_GAIN_RULES,young:{...DEFAULT_GAIN_RULES.young,grams:20}};
 const ctx={settings:DEFAULT_WEIGHT_SETTINGS,birthTimes:{},litterRules:r,kittenRules:{}};
 expect(overviewWeightWarnings(rows,litters,today,{l:ctx})).toMatchObject([{settingsSource:'kullet'}]);
 ctx.litterRules=null;
 expect(overviewWeightWarnings(rows,litters,today,{l:ctx})).toEqual([]);
 expect(JSON.stringify(rows)).toBe(original);
});
