import { DEFAULT_WEIGHT_SETTINGS, resolvedWeightSettings, type WeightContext } from './weightSettings';
import { siblingGainComparison } from './kittenWeightMetrics';
import { isDeadKitten } from './kittenCounts';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { colorCodeLabel } from './kittenColor';
import { activeWeightAlerts, type WeighedKitten } from './kittenWeightAnalysis';

/** One kitten's current weight warnings, or null when there are none. */
export function kittenOverviewWeight(kitten: WeighedKitten, birthDate: string | null, today = new Date(), settings = DEFAULT_WEIGHT_SETTINGS, birthTime?: string | null, siblings: WeighedKitten[] = []) {
  const alerts = activeWeightAlerts(kitten, birthDate, today, settings, birthTime);
  const last=kitten.weight_log?.at(-1);
  const age=last ? differenceInCalendarDays(today,parseISO(last.date)) : Infinity;
  const sibling = age>=0 && age<=2 && !isDeadKitten(kitten) ? siblingGainComparison(kitten,siblings.filter(k=>!isDeadKitten(k)),birthDate,settings.siblingLowerPercent) : null;
  if(sibling?.followUp && last) alerts.push({kind:'siblings',level:'yellow',title:'Lavere økning enn kullsøsknene',message:`Snittøkningen er ${Math.round(sibling.lowerPercent!)} % lavere enn kullsøsknenes over de samme tre registrerte døgnene. Dette supplerer den individuelle vurderingen.`,weighing:{date:last.date,weight:last.weight,...(last.time?{time:last.time}:{})}});
  if (!alerts.length) return null;
  return { alerts, level: alerts.some((a) => a.level === 'red') ? 'red' as const : alerts.some(a=>a.level==='orange') ? 'orange' as const : 'yellow' as const };
}

export interface WeightWarningKitten extends WeighedKitten {
  id: string;
  litter_id: string;
  name: string | null;
  color_code?: string | null;
}

/** Weight warnings for the overview: one card per kitten that has any, the most serious first. */
export function overviewWeightWarnings(
  kittens: WeightWarningKitten[],
  litters: { id: string; name: string; birthDate?: string | null }[],
  today = new Date(),
  contexts: Record<string,WeightContext> = {},
) {
  return kittens.flatMap((kitten) => {
    const litter = litters.find((l) => l.id === kitten.litter_id);
    if (!litter) return [];
    const resolved = resolvedWeightSettings(contexts[litter.id], kitten.id);
    const warning = kittenOverviewWeight(kitten, litter.birthDate ?? null, today, resolved.settings, contexts[litter.id]?.birthTimes[kitten.id], kittens.filter(k=>k.litter_id===litter.id && k.id!==kitten.id));
    if (!warning) return [];
    return [{
      kittenId: kitten.id,
      litterId: litter.id,
      litterName: litter.name,
      name: kitten.name?.trim() || colorCodeLabel(kitten.color_code) || 'Kattunge',
      link: `/litters/${litter.id}/kittens?kitten=${kitten.id}`,
      settingsSource: resolved.source,
      ...warning,
    }];
  }).sort((a, b) => Number(b.level === 'red') - Number(a.level === 'red'));
}
