export interface SharedCatWeight {
  id: string;
  entry_date: string;
  weight_kg: number | null;
  notes: string | null;
  created_by?: string | null;
  sourceLitterId?: string;
  sourceEntryId?: string;
}

export function mergeCatWeights(catRows: SharedCatWeight[], litters: { id: string; mother_weight_log: unknown }[]): SharedCatWeight[] {
  const fromLitters = litters.flatMap(litter => {
    if (!Array.isArray(litter.mother_weight_log)) return [];
    return litter.mother_weight_log.map(entry => ({
      id: `litter:${litter.id}:${entry.id}`,
      entry_date: entry.date,
      weight_kg: Number(entry.weight) / 1000,
      notes: entry.notes || null,
      sourceLitterId: litter.id,
      sourceEntryId: entry.id,
    }));
  });
  return [...catRows, ...fromLitters].sort((a, b) => b.entry_date.localeCompare(a.entry_date) || a.id.localeCompare(b.id));
}