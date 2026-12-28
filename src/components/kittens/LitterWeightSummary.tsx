import { resolvedWeightSettings } from '@/lib/weightSettings';
import type { DbKitten } from '@/hooks/useKittens';
import { useWeightContexts } from '@/hooks/useWeightSettings';
import { analyseKittenWeighings, formatWeightChange, formatWeighingInterval } from '@/lib/kittenWeightAnalysis';
import { averageKittenDailyGain } from '@/lib/kittenWeightMetrics';
import { isDeadKitten } from '@/lib/kittenCounts';
export function LitterWeightSummary({kittens,litterId,birthDate}:{kittens:DbKitten[];litterId:string;birthDate:string|null}) {
 const contexts=useWeightContexts([litterId]);const ctx=contexts.data?.[litterId];
 const rows=kittens.filter(k=>!isDeadKitten(k)).map((kitten,i)=>{
  const latest=analyseKittenWeighings(kitten,birthDate,resolvedWeightSettings(ctx,kitten.id).settings,ctx?.birthTimes[kitten.id]).at(-1);
  return {kitten,latest,name:kitten.name||`Kattunge ${i+1}`,gain:averageKittenDailyGain(kitten,3,birthDate)};
 });
 return <section aria-label="Vektoversikt for kullet" className="rounded-lg border bg-card p-3 space-y-2"><h2 className="font-semibold">Vektoversikt for kullet</h2><p className="text-xs text-muted-foreground">Siste registrerte veiing. Bare faktisk registrerte døgn inngår i snittet. Vektvarsler vises på Oversikt.</p><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr>{['Kattunge','Vekt','Siste døgn','Snitt 3 døgn'].map(h=><th key={h} className="p-2 text-left">{h}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.kitten.id} className="border-t"><td className="p-2">{r.name}</td><td className="p-2 whitespace-nowrap">{r.latest?`${r.latest.weight} g`:'–'}</td><td className="p-2">{r.latest?.daily?<><span className="block whitespace-nowrap">{formatWeightChange(r.latest.daily)}</span><span className="block text-xs text-muted-foreground">{formatWeighingInterval(r.latest.daily,r.latest.date)}{r.latest.daily.basis==='day'?' · Etter dato':''}</span></>:'–'}</td><td className="p-2 whitespace-nowrap">{r.gain.grams===null?'–':`${r.gain.grams.toLocaleString('nb-NO',{maximumFractionDigits:1})} g`}<span className="block text-xs text-muted-foreground">{r.gain.recordedDays}/3 døgn</span></td></tr>)}</tbody></table></div>
 </section>;
}
