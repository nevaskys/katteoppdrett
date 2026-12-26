import {describe,it,expect} from 'vitest';
import {kittenWeightMilestones,averageKittenDailyGain,siblingGainComparison} from './kittenWeightMetrics';
const kitten=(values: number[], birth=100)=>({birth_weight:birth,weight_log:values.map((weight,i)=>({date:`2026-12-${String(20+i).padStart(2,'0')}`,weight}))});
describe('vektmilepæler og snitt',()=>{
 it('bruker første reelle veiing som når hver milepæl, også flere på samme dag',()=>{
  const k={birth_weight:100,weight_log:[{date:'2026-12-21',weight:510,readings:[{weight:200,time:'08:00'},{weight:310,time:'12:00'},{weight:510,time:'20:00'}]},{date:'2026-12-22',weight:2200}]};
  const before=JSON.stringify(k);
  const ms=kittenWeightMilestones(k,'2026-12-20');
  expect(ms.map(m=>m.grams)).toEqual([200,300,500,1000,1500,2000]);
  expect(ms.slice(0,3).map(m=>m.weighing.time)).toEqual(['08:00','12:00','20:00']);
  expect(ms[0].ageDays).toBe(1); expect(JSON.stringify(k)).toBe(before);
 });
 it('lager ikke doble/triple milepæler uten fødselsvekt eller alder uten dato',()=>{
  const ms=kittenWeightMilestones({birth_weight:null,weight_log:[{date:'2026-12-20',weight:500}]});
  expect(ms).toHaveLength(1);expect(ms[0].ageDays).toBeNull();expect(ms[0].weighing.time).toBeUndefined();
 });
 it('snitt bruker siste veiing per dato og utelater manglende døgn',()=>{
  expect(averageKittenDailyGain(kitten([100,110,120,130]),3)).toEqual({grams:10,recordedDays:3,days:3});
  const k=kitten([100,110,120,130]);k.weight_log.splice(1,1);
  expect(averageKittenDailyGain(k,3)).toEqual({grams:10,recordedDays:1,days:3});
 });
 it('25 prosent lavere snitt enn søsken gir oppfølging, mindre forskjell gjør ikke det',()=>{
  expect(siblingGainComparison(kitten([100,115,130,145]),[kitten([100,120,140,160])])?.followUp).toBe(true);
  expect(siblingGainComparison(kitten([100,116,132,148]),[kitten([100,120,140,160])])?.followUp).toBe(false);
 });
 it('sammenligner ikke ulike registreringsdatoer eller manglende verdier med null',()=>{
  expect(siblingGainComparison(kitten([100,115,130,145]),[kitten([100,120])])).toBeNull();
 });
});
it('milepælalder bruker faktisk registrert fødselstid hvis veiingen har tid',()=>{
 const ms=kittenWeightMilestones({birth_weight:100,weight_log:[{date:'2026-12-21',weight:200,time:'01:00'}]},'2026-12-20','2026-12-20T23:00:00');
 expect(ms[0].ageDays).toBe(0);
});
