import { differenceInCalendarDays, parseISO } from 'date-fns';
import { kittenWeighings, type WeighedKitten, type Weighing } from './kittenWeightAnalysis';

export interface WeightMilestone { label: string; grams: number; weighing: Weighing; ageDays: number | null }

/** Derived from retained, real readings: never insert invented measurements. */
export function kittenWeightMilestones(kitten: WeighedKitten, birthDate?: string | null, birthTime?: string | null): WeightMilestone[] {
  const all = kittenWeighings(kitten, birthDate, birthTime);
  const targets: [string,number][] = [
    ...(kitten.birth_weight && kitten.birth_weight > 0 ? [['Doblet fødselsvekt',kitten.birth_weight*2],['Tredoblet fødselsvekt',kitten.birth_weight*3]] as [string,number][] : []),
    ...[500,1000,1500,2000].map(n=>[`${n.toLocaleString('nb-NO')} gram`,n] as [string,number]),
  ];
  return targets.flatMap(([label,grams])=>{
    const weighing=all.find(w=>w.weight>=grams);
    if (!weighing) return [];
    const actual = birthTime && Number.isFinite(parseISO(birthTime).getTime()) ? parseISO(birthTime) : null;
    const ageDays=actual && weighing.time ? Math.floor((parseISO(`${weighing.date}T${weighing.time}`).getTime()-actual.getTime())/86400000) : birthDate ? differenceInCalendarDays(parseISO(weighing.date),actual??parseISO(birthDate.slice(0,10))) : null;
    return [{label,grams,weighing,ageDays:ageDays !== null && ageDays >= 0 ? ageDays : null}];
  });
}

/** Last reading on each date; mean only across consecutive, actually recorded dates. */
export function kittenDailyGains(kitten: WeighedKitten, birthDate?: string | null) {
  const byDate = new Map<string, Weighing>();
  for (const w of kittenWeighings(kitten,birthDate)) byDate.set(w.date,w);
  const daily=[...byDate.values()];
  return daily.flatMap((w,i)=>{
    const ref=daily[i-1];
    if (!ref || differenceInCalendarDays(parseISO(w.date),parseISO(ref.date)) !== 1) return [];
    return [{date:w.date,grams:w.weight-ref.weight,percent:(w.weight-ref.weight)/ref.weight*100}];
  });
}

export function averageKittenDailyGain(kitten: WeighedKitten, days: number, birthDate?: string | null) {
  const latest=kittenWeighings(kitten,birthDate).at(-1);
  if (!latest) return {grams:null,recordedDays:0,days};
  const gains=kittenDailyGains(kitten,birthDate).filter(g=>{
    const distance=differenceInCalendarDays(parseISO(latest.date),parseISO(g.date));
    return distance>=0 && distance<days;
  });
  return {grams:gains.length ? gains.reduce((sum,g)=>sum+g.grams,0)/gains.length : null,recordedDays:gains.length,days};
}

/** Siblings are supplemental; compare the same window and recorded dates only. */
export function siblingGainComparison(kitten: WeighedKitten, siblings: WeighedKitten[], birthDate?: string | null, thresholdPercent=25) {
  const latest=kittenWeighings(kitten,birthDate).at(-1);
  const own=kittenDailyGains(kitten,birthDate).filter(g=>latest && differenceInCalendarDays(parseISO(latest.date),parseISO(g.date))<3).slice(-3);
  if (own.length!==3) return null;
  const candidates=siblings.map(k=>kittenDailyGains(k,birthDate)).map(gs=>own.map(o=>gs.find(g=>g.date===o.date))).filter(gs=>gs.every(Boolean));
  if (!candidates.length) return null;
  const mean=own.reduce((s,g)=>s+g.grams,0)/3;
  const siblingMean=candidates.reduce((s,gs)=>s+gs.reduce((n,g)=>n+g!.grams,0)/3,0)/candidates.length;
  if (siblingMean<=0) return {mean,siblingMean,lowerPercent:null,followUp:false};
  const lowerPercent=(siblingMean-mean)/siblingMean*100;
  return {mean,siblingMean,lowerPercent,followUp:lowerPercent>=thresholdPercent};
}
