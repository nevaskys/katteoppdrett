import { prepareKittenRetention } from '@/lib/prepareKittenRetention';
import type { RetentionChoice } from '@/lib/retainedKittenDecision';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ComplicationType } from '@/components/litters/KittenComplicationTag';
import { kittenToDb, KittenPayloadInput } from '@/lib/kittenPayload';
import type { KittenStatus } from '@/lib/kittenStatus';
import { attachKittenBuyers } from './buyerInfo';

export interface WeightEntry {
  date: string;
  /** The day's weight (last weighing of the day) */
  weight: number;
  /** Every weighing that day, when more than one was noted */
  weights?: number[];
  /** Optional time of day, HH:mm */
  time?: string;
  readings?: { weight: number; time?: string }[];
}

export interface DbKitten {
  id: string;
  retained_cat_id?: string | null;
  litter_id: string;
  name: string | null;
  gender: string | null;
  color: string | null;
  color_code?: string | null;
  ems_code: string | null;
  status: string | null;
  reserved_by: string | null;
  notes: string | null;
  images: string[] | null;
  birth_weight: number | null;
  weight_log: WeightEntry[] | null;
  complication_type: ComplicationType;
  complication_notes?: string | null;
  created_at: string;
  updated_at: string;
  updated_by?: string | null;
}

export interface KittenInput {
  retentionChoice?: RetentionChoice;
  /** A saved kitten; it is updated, and stays removed if someone removed it meanwhile. */
  id?: string;
  /** A kitten not saved yet; inserted with this id, so saving again does not add it twice. */
  newId?: string;
  litterId: string;
  name: string;
  gender: 'male' | 'female' | null;
  color: string;
  colorCode?: string | null;
  emsCode?: string;
  status?: KittenStatus;
  reservedBy?: string;
  notes?: string;
  birthWeight?: number | null;
  complicationType?: ComplicationType;
  complicationNotes?: string | null;
}

async function fetchKittens(litterId: string) {
  const { data, error } = await supabase
    .from('kittens')
    .select('*')
    .eq('litter_id', litterId)
    .order('created_at', { ascending: true })
    // Kittens saved together share a timestamp; the id keeps their order stable between fetches.
    .order('id', { ascending: true });

  if (error) throw error;
  const kittens = (data || []).map(k => ({
    ...k,
    weight_log: (k.weight_log as unknown as WeightEntry[]) || [],
    complication_type: (k.complication_type as ComplicationType) || null,
  })) as DbKitten[];
  return attachKittenBuyers(kittens);
}

export function useKittensByLitter(litterId: string | undefined, options?: { prepareFromLitter?: boolean }) {
  const queryClient = useQueryClient();
  const prepare = !!options?.prepareFromLitter;
  return useQuery({
    // Preparation has its own entry, so a plain read can never stand in for it.
    queryKey: prepare ? ['kittens', litterId, 'prepared'] : ['kittens', litterId],
    queryFn: async () => {
      if (!litterId) return [];
      if (!prepare) return fetchKittens(litterId);

      const { error } = await supabase.rpc('prepare_litter_kittens', { _litter_id: litterId });
      if (error) throw error;
      const kittens = await fetchKittens(litterId);
      // Dialogs on the same page read the common list: drop an older read of it and hand them this one.
      await queryClient.cancelQueries({ queryKey: ['kittens', litterId], exact: true });
      queryClient.setQueryData(['kittens', litterId], kittens);
      return kittens;
    },
    enabled: !!litterId,
  });
}

export interface KittenName {
  id: string;
  litter_id: string;
  name: string | null;
  color: string | null;
}

/** Weight-only kitten rows used by litter comparison. */
export interface KittenWeightRow {
  id: string;
  litter_id: string;
  birth_weight: number | null;
  weight_log: WeightEntry[] | null;
}

/** Weight data for selected litters, without photos or buyer information. */
export function useKittenWeightsByLitters(litterIds: string[]) {
  const ids = [...new Set(litterIds)].sort();
  return useQuery({
    queryKey: ['kittens', 'weights', ids],
    enabled: ids.length > 0,
    queryFn: async () => {
      const byLitter: Record<string, KittenWeightRow[]> = {};
      for (const id of ids) byLitter[id] = [];
      for (let offset = 0; ; ) {
        const { data, error } = await supabase
          .from('kittens')
          .select('id, litter_id, birth_weight, weight_log')
          .in('litter_id', ids)
          .order('id')
          .range(offset, offset + 499);
        if (error) throw error;
        for (const row of data ?? []) {
          const kitten = {
            ...row,
            weight_log: (row.weight_log as unknown as WeightEntry[]) || [],
          } as KittenWeightRow;
          byLitter[kitten.litter_id]?.push(kitten);
        }
        if (!data?.length || data.length < 500) break;
        offset += data.length;
      }
      return byLitter;
    },
  });
}

/** Names of the kittens in several litters at once, keyed by litter id; no weights or photos. */
export function useKittenNamesByLitters(litterIds: string[]) {
  const ids = [...new Set(litterIds)].sort();
  return useQuery({
    queryKey: ['kittens', 'names', ids],
    enabled: ids.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('kittens')
        .select('id, litter_id, name, color')
        .in('litter_id', ids)
        .order('created_at', { ascending: true })
        .order('id', { ascending: true });
      if (error) throw error;
      const byLitter: Record<string, KittenName[]> = {};
      for (const id of ids) byLitter[id] = [];
      for (const kitten of (data ?? []) as KittenName[]) byLitter[kitten.litter_id]?.push(kitten);
      return byLitter;
    },
  });
}

export function useSaveKittens() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ litterId, kittens, removedIds = [], syncCount }: { litterId: string; kittens: KittenInput[]; removedIds?: string[]; syncCount?: boolean }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');
      
      // All duplicate decisions precede deletes, counts or writes.
      const prepared = [];
      for (const kitten of kittens) prepared.push(await prepareKittenRetention({ ...kitten, litterId }));
      // Get existing kittens for this litter
      const { data: existingKittens, error: fetchError } = await supabase
        .from('kittens')
        .select('id')
        .eq('litter_id', litterId);
      
      if (fetchError) throw fetchError;
      
      const existingIds = new Set((existingKittens || []).map(k => k.id));
      const saveCount = async (count: number) => {
        const { error } = await supabase.from('litters').update({ kitten_count: count }).eq('id', litterId);
        if (error) throw error;
      };

      // Only kittens the breeder removed are deleted. One that is merely missing from the form
      // (added by a photo import after it opened) is left alone, with its weight history.
      const toDelete = removedIds.filter(id => existingIds.has(id));
      if (toDelete.length > 0) {
        // Lowered first, so the Kattunger page does not prepare a replacement in between.
        if (syncCount) await saveCount(existingIds.size - toDelete.length);
        const { error: deleteError } = await supabase
          .from('kittens')
          .delete()
          .in('id', toDelete);
        
        if (deleteError) throw deleteError;
      }
      
      let added = 0;
      for (const kitten of prepared) {
        const kittenData = kittenToDb({ ...kitten, litterId });
        // A saved kitten that is gone now was removed elsewhere and is not brought back.
        if (kitten.id && !existingIds.has(kitten.id)) continue;
        const savedId = kitten.id ?? (kitten.newId && existingIds.has(kitten.newId) ? kitten.newId : undefined);
        
        if (savedId) {
          // Update existing
          const { error } = await supabase
            .from('kittens')
            .update(kittenData)
            .eq('id', savedId);
          
          if (error) throw error;
        } else {
          // Insert new with user_id
          const { error } = await supabase
            .from('kittens')
            .insert({ ...kittenData, user_id: user.id, ...(kitten.newId ? { id: kitten.newId } : {}) });
          
          if (error) throw error;
          added += 1;
        }
      }
      
      if (syncCount) await saveCount(existingIds.size - toDelete.length + added);
      return true;
    },
    onSuccess: (_, { litterId }) => {
      queryClient.invalidateQueries({ queryKey: ['kitten-deaths'] });
      queryClient.invalidateQueries({ queryKey: ['litter-stats'] });
      queryClient.invalidateQueries({ queryKey: ['kittens', litterId] });
      queryClient.invalidateQueries({ queryKey: ['litters'] });
      queryClient.invalidateQueries({ queryKey: ['cats'] });
      queryClient.invalidateQueries({ queryKey: ['kitten-cat'] });
      queryClient.invalidateQueries({ queryKey: ['cat-litters'] });
    },
  });
}

/**
 * Saves the given fields of one kitten; fields left out are not touched.
 * When the kitten is kept, `catId` is its cat under Mine katter, or null if none was found.
 */
export function useUpdateKitten() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...fields }: KittenPayloadInput & { id: string }) => {
      const prepared = await prepareKittenRetention({ id, ...fields });
      const { error } = await supabase.from('kittens').update(kittenToDb(prepared)).eq('id', id);
      if (error) throw error;
      if (fields.status !== 'keeping' || fields.complicationType) return { catId: undefined };
      // The database adds the cat; only finding it shows that it did. The kitten is saved either way.
      const { data: kitten, error: readError } = await supabase.from('kittens').select('retained_cat_id').eq('id', id).maybeSingle();
      if (readError) throw readError;
      const query = supabase.from('cats').select('id');
      const { data: cat, error: catError } = kitten?.retained_cat_id ? await query.eq('id', kitten.retained_cat_id).maybeSingle() : await query.eq('source_kitten_id', id).maybeSingle();
      if (catError) throw catError;
      return { catId: cat?.id ?? null };
    },
    onSuccess: () => {
      for (const key of ['kittens', 'litters', 'cats', 'kitten-cat', 'cat-litters', 'kitten-deaths', 'litter-stats']) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
  });
}

export function useUpdateKittenComplication() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ kittenId, complicationType, description }: { kittenId: string; complicationType: ComplicationType; description?: string }) => {
      const { error } = await supabase
        .from('kittens')
        .update({ complication_type: complicationType, ...(description !== undefined ? { complication_notes: description.trim() || null } : {}) })
        .eq('id', kittenId);
      
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      for (const key of ['kittens', 'kitten-deaths', 'litter-stats', 'cat-litters']) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
  });
}
