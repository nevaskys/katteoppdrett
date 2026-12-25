import { colorCodeLabel } from './kittenColor';
import { activeWeightAlerts, type WeighedKitten } from './kittenWeightAnalysis';

/** One kitten's current weight warnings, or null when there are none. */
export function kittenOverviewWeight(kitten: WeighedKitten, birthDate: string | null, today = new Date()) {
  const alerts = activeWeightAlerts(kitten, birthDate, today);
  if (!alerts.length) return null;
  return { alerts, level: alerts.some((a) => a.level === 'red') ? 'red' as const : 'yellow' as const };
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
) {
  return kittens.flatMap((kitten) => {
    const litter = litters.find((l) => l.id === kitten.litter_id);
    if (!litter) return [];
    const warning = kittenOverviewWeight(kitten, litter.birthDate ?? null, today);
    if (!warning) return [];
    return [{
      kittenId: kitten.id,
      litterId: litter.id,
      litterName: litter.name,
      name: kitten.name?.trim() || colorCodeLabel(kitten.color_code) || 'Kattunge',
      link: `/litters/${litter.id}/kittens?kitten=${kitten.id}`,
      ...warning,
    }];
  }).sort((a, b) => Number(b.level === 'red') - Number(a.level === 'red'));
}
