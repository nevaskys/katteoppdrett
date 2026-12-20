import { supabase } from '@/integrations/supabase/client';

/**
 * Buyer details live in owner-only tables (kitten_private, litter_private), so a
 * foster home that shares a litter never receives them. These helpers put them back
 * on the rows for the breeder; for anyone else they simply stay empty.
 */
export async function attachKittenBuyers<T extends { id: string; reserved_by: string | null }>(kittens: T[]): Promise<T[]> {
  if (!kittens.length) return kittens;
  const { data, error } = await supabase.from('kitten_private').select('kitten_id, reserved_by').in('kitten_id', kittens.map((k) => k.id));
  if (error) throw error;
  const buyers = new Map((data ?? []).map((row) => [row.kitten_id, row.reserved_by]));
  return kittens.map((k) => ({ ...k, reserved_by: buyers.get(k.id) ?? null }));
}

export async function litterBuyersInfo(litterId: string): Promise<string | null> {
  const { data, error } = await supabase.from('litter_private').select('buyers_info').eq('litter_id', litterId).maybeSingle();
  if (error) throw error;
  return data?.buyers_info ?? null;
}
