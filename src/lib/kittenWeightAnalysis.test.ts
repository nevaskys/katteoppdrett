import { describe, expect, it } from 'vitest';
import { activeWeightAlerts, analyseKittenWeighings, formatWeighingInterval } from './kittenWeightAnalysis';

const day = (date: string, ...readings: [number, string?][]) => ({
  date,
  weight: readings[readings.length - 1][0],
  readings: readings.map(([weight, time]) => ({ weight, ...(time ? { time } : {}) })),
});
const kitten = (...weight_log: ReturnType<typeof day>[]) => ({ birth_weight: null, weight_log });
const at = (date: string) => new Date(`${date}T23:00:00`);

describe('flere veiinger samme dag', () => {
  it('beholder alle veiinger og regner endring fra forrige med faktisk tid', () => {
    const rows = analyseKittenWeighings(kitten(day('2026-12-20', [200, '08:00'], [195, '14:30'], [206, '20:00'])));
    expect(rows.map((r) => r.sincePrevious?.grams)).toEqual([undefined, -5, 11]);
    expect(formatWeighingInterval(rows[1].sincePrevious!, rows[1].date)).toBe('6 t 30 min');
    expect(rows[1].dropAlert).not.toBeNull();
  });

  it('sammenligner hver veiing med den nærmest 24 timer før', () => {
    const rows = analyseKittenWeighings(kitten(
      day('2026-12-19', [180, '07:00'], [188, '13:00'], [196, '21:00']),
      day('2026-12-20', [200, '08:00'], [210, '20:00']),
    ));
    expect(rows[3].daily).toMatchObject({ basis: '24h', minutes: 25 * 60, ref: { time: '07:00' } });
    expect(rows[4].daily).toMatchObject({ basis: '24h', minutes: 23 * 60, ref: { time: '21:00' } });
  });

  it('skiller nedgang siden forrige veiing fra for lite økning over et døgn', () => {
    const k = kitten(day('2026-12-19', [200, '20:00']), day('2026-12-20', [215, '12:00'], [204, '20:00']));
    expect(activeWeightAlerts(k, null, at('2026-12-20')).map((a) => a.kind)).toEqual(['drop', 'daily']);
  });

  it('beholder døgnvarselet når neste veiing kommer for tidlig til en ny døgnvurdering', () => {
    const k = kitten(day('2026-12-18', [199, '20:00']), day('2026-12-19', [200, '20:00']), day('2026-12-20', [205, '06:00']));
    expect(activeWeightAlerts(k, null, at('2026-12-20')).map((a) => a.kind)).toEqual(['daily']);
  });

  it('bruker bare dato når klokkeslett mangler, aldri som 24-timersberegning', () => {
    const rows = analyseKittenWeighings(kitten(day('2026-12-19', [200]), day('2026-12-20', [199], [230])));
    expect(rows[1].daily).toBeNull(); // bare dagens siste sammenlignes dag for dag
    expect(rows[2].daily).toMatchObject({ basis: 'day', minutes: null, grams: 30 });
    expect(rows[2].time).toBeUndefined();
  });

  it('dikter ikke opp 24 timer når dagen før bare har klokkeslett svært kort tid tilbake', () => {
    const rows = analyseKittenWeighings(kitten(day('2026-12-19', [200, '23:00']), day('2026-12-20', [201, '01:00'])));
    expect(rows[1].daily).toBeNull();
    expect(rows[1].dailyAlert).toBeNull();
  });
});

import { DEFAULT_WEIGHT_SETTINGS, DEFAULT_GAIN_RULES, classifyDailyWeight } from './weightSettings';

describe('aldersdelte vektvarsler fra bestillingen',()=>{
  it.each([[5,'green'],[3,'yellow'],[2.99,'orange'],[0,'red'],[-1,'red'],[-10,'critical']] as const)('første uke: %s prosent -> %s',(percent,status)=>{
    expect(classifyDailyWeight(percent,percent,6)).toBe(status);
  });
  it.each([[8,'green'],[7.99,'yellow'],[5,'yellow'],[0,'red'],[-1,'red']] as const)('8–27 døgn: %s gram -> %s',(grams,status)=>{
    expect(classifyDailyWeight(grams,grams/2,8)).toBe(status);
    expect(classifyDailyWeight(grams,grams/2,27)).toBe(status);
  });
  it('kritisk vekttap går foran aldersgrensen og kan justeres',()=>{
    expect(classifyDailyWeight(-20,-10,28)).toBe('critical');
    expect(classifyDailyWeight(8,8,2,{...DEFAULT_WEIGHT_SETTINGS,normalPercent:9,followPercent:4})).toBe('yellow');
    expect(classifyDailyWeight(20,10,29)).toBeNull();
  });
  it('mindre tap første faktiske levedøgn gir oppfølging med en gang',()=>{
    const rows=analyseKittenWeighings({birth_weight:100,weight_log:[day('2026-12-20',[98,'13:00'])]},'2026-12-20',DEFAULT_WEIGHT_SETTINGS,'2026-12-20T12:00:00');
    expect(rows.at(-1)?.dropAlert?.level).toBe('yellow');
    expect(rows.at(-1)?.sincePrevious?.minutes).toBe(60);
  });
  it('10 prosent tap fra fødselsvekt gir ett kritisk varsel straks, ikke to like',()=>{
    const k={birth_weight:100,weight_log:[day('2026-12-20',[90,'13:00'])]};
    const alerts=activeWeightAlerts(k,'2026-12-20',at('2026-12-20'),DEFAULT_WEIGHT_SETTINGS,'2026-12-20T12:00:00');
    expect(alerts.map(a=>a.kind)).toEqual(['birth-loss']);expect(alerts[0].level).toBe('red');
  });
  it('ingen økning etter 24 faktiske timer gir rødt varsel',()=>{
    const k={birth_weight:100,weight_log:[day('2026-12-21',[100,'12:00'])]};
    const alerts=activeWeightAlerts(k,'2026-12-20',at('2026-12-21'),DEFAULT_WEIGHT_SETTINGS,'2026-12-20T12:00:00');
    expect(alerts.find(a=>a.kind==='daily')?.level).toBe('red');
  });
  it('lav økning to døgn på rad og avtakende økning tre døgn samles i ett trendvarsel',()=>{
    const k={birth_weight:100,weight_log:[day('2026-12-20',[100]),day('2026-12-21',[104]),day('2026-12-22',[107]),day('2026-12-23',[109])]};
    const alerts=activeWeightAlerts(k,'2026-12-20',at('2026-12-23'));
    expect(alerts.filter(a=>a.kind==='trend')).toHaveLength(1);expect(alerts.find(a=>a.kind==='trend')?.message).toContain('to døgn på rad');expect(alerts.find(a=>a.kind==='trend')?.message).toContain('tre døgn på rad');
  });
  it('doblet fødselsvekt ved dag 14 gir ingen doblingsadvarsel, under dobbel gir varsel',()=>{
    const k={birth_weight:100,weight_log:[day('2026-12-19',[199]),day('2026-12-20',[200])]};
    expect(activeWeightAlerts(k,'2026-12-06',at('2026-12-20')).some(a=>a.kind==='doubling')).toBe(false);
    k.weight_log[1]=day('2026-12-20',[199]);expect(activeWeightAlerts(k,'2026-12-06',at('2026-12-20')).some(a=>a.kind==='doubling')).toBe(true);
  });
  it('påminner om gamle veiinger bare når oppdretteren har valgt det',()=>{
    const k={birth_weight:100,weight_log:[day('2026-12-19',[150,'12:00'])]};
    expect(activeWeightAlerts(k,'2026-12-18',at('2026-12-25'))).toEqual([]);
    expect(activeWeightAlerts(k,'2026-12-18',at('2026-12-25'),{...DEFAULT_WEIGHT_SETTINGS,reminders:true}).map(a=>a.kind)).toEqual(['overdue']);
  });
});
it('flere vektnedganger gir ett oppfølgingsvarsel uten å slette noen veiinger',()=>{
 const k={birth_weight:null,weight_log:[day('2026-12-20',[100,'08:00'],[99,'12:00'],[98,'20:00'])]};const before=JSON.stringify(k);
 expect(activeWeightAlerts(k,null,at('2026-12-20')).filter(a=>a.kind==='trend')).toHaveLength(1);expect(JSON.stringify(k)).toBe(before);
});


describe('korrigerte standardgrenser fra 28.12.2026',()=>{
 it.each([14,18,19])('varsler ikke ved %s gram på 24 timer selv om prosent er under fem',grams=>{
  const k=kitten(day('2026-12-19',[500,'10:00']),day('2026-12-20',[500+grams,'10:00']));
  expect(activeWeightAlerts(k,'2026-12-10',at('2026-12-20'))).toEqual([]);
  expect(analyseKittenWeighings(k,'2026-12-10').at(-1)?.daily?.minutes).toBe(1440);
 });
 it('under 8 gram gir gult fra dag 8, ikke prosent- eller oransjevarsel',()=>{
  const k=kitten(day('2026-12-19',[500,'10:00']),day('2026-12-20',[507,'10:00']));
  expect(activeWeightAlerts(k,'2026-12-12',at('2026-12-20'))).toMatchObject([{kind:'daily',level:'yellow'}]);
 });
 it('aldersskiftet ved fire uker fjerner positive dagvarsler',()=>{
  const k=kitten(day('2026-12-19',[500,'10:00']),day('2026-12-20',[501,'10:00']));
  expect(activeWeightAlerts(k,'2026-11-22',at('2026-12-20'))).toEqual([]);
  expect(classifyDailyWeight(1,0.2,28)).toBeNull();
 });
 it('ukesøkning uten positiv grense gir intet varsel, men null og tap varsles',()=>{
  const k=kitten(day('2026-12-13',[500,'10:00']),day('2026-12-20',[501,'10:00']));
  expect(activeWeightAlerts(k,'2026-11-20',at('2026-12-20'))).toEqual([]);
  expect(analyseKittenWeighings(k,'2026-11-20').at(-1)?.weekly).toMatchObject({grams:1,minutes:7*1440});
  k.weight_log[1]=day('2026-12-20',[500,'10:00']);
  expect(activeWeightAlerts(k,'2026-11-20',at('2026-12-20'))).toMatchObject([{kind:'weekly',level:'red'}]);
  k.weight_log[1]=day('2026-12-20',[499,'10:00']);
  expect(activeWeightAlerts(k,'2026-11-20',at('2026-12-20')).filter(a=>a.comparison?.ref.date==='2026-12-13')).toHaveLength(1);
 });
 it('historiske ukesvekter uten tid forblir dato-baserte og endres ikke',()=>{
  const k=kitten(day('2026-12-13',[500]),day('2026-12-20',[550]));const original=JSON.stringify(k);
  expect(analyseKittenWeighings(k,'2026-11-20').at(-1)?.weekly).toMatchObject({grams:50,minutes:null});
  expect(JSON.stringify(k)).toBe(original);
 });
});

it('første syv levedøgn slutter ved syv fullførte døgn: dag åtte bruker gram',()=>{
 expect(classifyDailyWeight(8,2,6.99)).toBe('orange');
 expect(classifyDailyWeight(8,2,7)).toBe('green');
});
it('egne positive ukesgrenser kan gi gult mens standarden ikke gjør det',()=>{
 const k=kitten(day('2026-12-13',[500,'10:00']),day('2026-12-20',[510,'10:00']));
 const settings={...DEFAULT_WEIGHT_SETTINGS,gainRules:{...DEFAULT_GAIN_RULES,older:{grams:20,percent:5,useGrams:true,usePercent:false,operator:'or' as const}}};
 expect(activeWeightAlerts(k,'2026-11-20',at('2026-12-20'))).toEqual([]);
 expect(activeWeightAlerts(k,'2026-11-20',at('2026-12-20'),settings)).toMatchObject([{kind:'weekly',level:'yellow'}]);
});
it('egen avskrudd økningsgrense skjuler aldri vektnedgang eller nulløkning',()=>{
 const settings={...DEFAULT_WEIGHT_SETTINGS,gainRules:{...DEFAULT_GAIN_RULES,young:{...DEFAULT_GAIN_RULES.young,useGrams:false}}};
 const k=kitten(day('2026-12-19',[500,'10:00']),day('2026-12-20',[500,'10:00']));
 expect(activeWeightAlerts(k,'2026-12-10',at('2026-12-20'),settings)).toMatchObject([{kind:'daily',level:'red'}]);
 k.weight_log[1]=day('2026-12-20',[499,'10:00']);
 expect(activeWeightAlerts(k,'2026-12-10',at('2026-12-20'),settings)).toMatchObject([{kind:'drop',level:'red'}]);
});
