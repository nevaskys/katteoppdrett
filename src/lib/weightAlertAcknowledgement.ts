import type { WeightAlert } from './kittenWeightAnalysis';

/** Acknowledging these exact findings never hides a later weighing or changed finding. */
export function weightAlertSignature(alerts: WeightAlert[]): string {
  return JSON.stringify(alerts.map(a => [a.kind, a.level, a.title, a.message, a.weighing.date, a.weighing.time ?? null, a.weighing.weight, a.comparison?.ref.date ?? null, a.comparison?.ref.time ?? null, a.comparison?.ref.weight ?? null]).sort((a,b) => JSON.stringify(a).localeCompare(JSON.stringify(b))));
}

export function unseenWeightWarnings<T extends { kittenId: string; alerts: WeightAlert[] }>(warnings: T[], seen: { kitten_id: string; signature: string }[]): T[] {
  return warnings.filter(w => !seen.some(s => s.kitten_id === w.kittenId && s.signature === weightAlertSignature(w.alerts)));
}
