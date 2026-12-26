import { format,parseISO } from 'date-fns';
import { kittenWeightSeries } from './kittenWeightSeries';
import { kittenDailyGains } from './kittenWeightMetrics';
import type { WeighedKitten } from './kittenWeightAnalysis';
export function litterWeightGraph(kittens:(WeighedKitten&{id:string})[],birthDate:string|null|undefined,mode:'weight'|'grams'|'percent',birthTimes:Record<string,string>={}) {
 const dates=new Map<string,Record<string,string|number|null>>();
 for (const k of kittens) {
  const actual=birthTimes[k.id];
  const date=actual && Number.isFinite(parseISO(actual).getTime())?format(parseISO(actual),'yyyy-MM-dd'):birthDate;
  const points=mode==='weight'?kittenWeightSeries(k,date):kittenDailyGains(k,date);
  for (const p of points) {
   const record=dates.get(p.date)??{date:p.date};record[k.id]=p[mode];dates.set(p.date,record);
  }
 }
 return [...dates.values()].sort((a,b)=>String(a.date).localeCompare(String(b.date))).map(row=>{
  const values=kittens.map(k=>row[k.id]).filter((v):v is number=>typeof v==='number');
  return {...row,average:values.length?values.reduce((sum,v)=>sum+v,0)/values.length:null};
 });
}
