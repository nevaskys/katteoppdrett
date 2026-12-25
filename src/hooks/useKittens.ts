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
  id?: string;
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

export function useKittensByLitter(litterId: string | undefined, options?: { prepareFromLitter?: boolean }) {
  return useQuery({
    queryKey: ['kittens', litterId],
    queryFn: async () => {
      if (!litterId) return [];

      if (options?.prepareFromLitter) {
        const { error } = await supabase.rpc('prepare_litter_kittens', { _litter_id: litterId });
        if (error) throw error;
      }
      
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
    mutationFn: async ({ litterId, kittens, syncCount }: { litterId: string; kittens: KittenInput[]; syncCount?: boolean }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');
      
      // Get existing kittens for this litter
      const { data: existingKittens, error: fetchError } = await supabase
        .from('kittens')
        .select('id')
        .eq('litter_id', litterId);
      
      if (fetchError) throw fetchError;
      
      const existingIds = new Set((existingKittens || []).map(k => k.id));
      const newKittenIds = new Set(kittens.filter(k => k.id).map(k => k.id));
      
      // Delete kittens that are no longer in the list
      const toDelete = [...existingIds].filter(id => !newKittenIds.has(id));
      if (toDelete.length > 0) {
        const { error: deleteError } = await supabase
          .from('kittens')
          .delete()
          .in('id', toDelete);
        
        if (deleteError) throw deleteError;
      }
      
      // Upsert all kittens
      for (const kitten of kittens) {
        const kittenData = kittenToDb({ ...kitten, litterId });
        
        if (kitten.id && existingIds.has(kitten.id)) {
          // Update existing
          const { error } = await supabase
            .from('kittens')
            .update(kittenData)
            .eq('id', kitten.id);
          
          if (error) throw error;
        } else {
          // Insert new with user_id
          const { error } = await supabase
            .from('kittens')
            .insert({ ...kittenData, user_id: user.id });
          
          if (error) throw error;
        }
      }
      
      if (syncCount) {
        const { error } = await supabase.from('litters').update({ kitten_count: kittens.length }).eq('id', litterId);
        if (error) throw error;
      }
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

/** Saves the given fields of one kitten; fields left out are not touched. */
export function useUpdateKitten() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...fields }: KittenPayloadInput & { id: string }) => {
      const { error } = await supabase.from('kittens').update(kittenToDb(fields)).eq('id', id);
      if (error) throw error;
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
