export interface CostEntryInput {
  title: string;
  amount: number;
  direction: 'expense' | 'income';
  category: string;
  date: string | null;
  description?: string | null;
  litterId?: string | null;
  catId?: string | null;
  relatedTo?: string | null;
  receiptImages?: string[];
  insurancePolicyId?: string | null;
  kittenId?: string | null;
  isUnpaid?: boolean;
}

export function parseCostAmount(value: string): number | null {
  const normalized = value.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const amount = Number(normalized);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

/** Only patch supplied fields: category-only callers must preserve everything else. */
export function costEntryPatch(input: Partial<CostEntryInput>) {
  return {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.amount !== undefined ? { amount: input.amount } : {}),
    ...(input.direction !== undefined ? { direction: input.direction } : {}),
    ...(input.category !== undefined ? { category: input.category } : {}),
    ...(input.date !== undefined ? { entry_date: input.date } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.litterId !== undefined ? { litter_id: input.litterId } : {}),
    ...(input.catId !== undefined ? { cat_id: input.catId } : {}),
    ...(input.relatedTo !== undefined ? { related_to: input.relatedTo } : {}),
    ...(input.receiptImages !== undefined ? { receipt_images: input.receiptImages } : {}),
    ...(input.kittenId !== undefined ? { kitten_id: input.kittenId } : {}),
    ...(input.isUnpaid !== undefined ? { is_unpaid: input.isUnpaid } : {}),
    ...(input.insurancePolicyId !== undefined ? { insurance_policy_id: input.insurancePolicyId } : {}),
  };
}