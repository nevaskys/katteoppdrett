import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { catWeightPayload } from '@/lib/catWeight';
import { mergeCatWeights, SharedCatWeight } from '@/lib/sharedCatWeights';

export function useCatWeightEntries(catId?: string | null) {
  return useQuery({
    queryKey: ['cat-weight-entries', catId, 'shared'],
    enabled: !!catId,
    queryFn: async () => {
      const catRows: SharedCatWeight[] = [];
      const litters: { id: string; mother_weight_log: unknown }[] = [];
      for (let offset = 0; ; ) {
        const { data, error } = await supabase.from('cat_weight_entries')
          .select('id, entry_date, weight_kg, notes, created_by').eq('cat_id', catId!)
          .order('entry_date', { ascending: false }).order('id').range(offset, offset + 499);
        if (error) throw error;
        if (!data?.length) break;
        catRows.push(...data);
        offset += data.length;
      }
      for (let offset = 0; ; ) {
        const { data, error } = await supabase.from('litters').select('id, mother_weight_log')
          .eq('mother_id', catId!).order('id').range(offset, offset + 499);
        if (error) throw error;
        if (!data?.length) break;
        litters.push(...data);
        offset += data.length;
      }
      return mergeCatWeights(catRows, litters);
    },
  });
}

export async function writeCatWeight(catId: string, form: { date: string; weight: string; notes: string; newId?: string }, existing?: SharedCatWeight) {
  const payload = catWeightPayload(form.date, form.weight, form.notes);
  if (existing?.sourceLitterId) {
    const { error } = await supabase.rpc('edit_mother_weight_entry', {
      _cat_id: catId, _litter_id: existing.sourceLitterId, _entry_id: existing.sourceEntryId!,
      _date: payload.entry_date, _weight_kg: payload.weight_kg!, _notes: payload.notes ?? '', _delete: false,
    });
    if (error) throw error;
  } else if (existing) {
    const { error } = await supabase.from('cat_weight_entries').update(payload).eq('id', existing.id).eq('cat_id', catId);
    if (error) throw error;
  } else {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Du må være logget inn.');
    const { error } = await supabase.from('cat_weight_entries').upsert({ ...payload, id: form.newId ?? crypto.randomUUID(), cat_id: catId, user_id: user.id });
    if (error) throw error;
  }
}

export async function deleteCatWeight(catId: string, entry: SharedCatWeight) {
  if (entry.sourceLitterId) {
    const { error } = await supabase.rpc('edit_mother_weight_entry', {
      _cat_id: catId, _litter_id: entry.sourceLitterId, _entry_id: entry.sourceEntryId!,
      _date: entry.entry_date, _weight_kg: entry.weight_kg!, _notes: '', _delete: true,
    });
    if (error) throw error;
  } else {
    const { error } = await supabase.from('cat_weight_entries').delete().eq('id', entry.id).eq('cat_id', catId);
    if (error) throw error;
  }
}

export function useRefreshCatWeights() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['cat-weight-entries'] });
    qc.invalidateQueries({ queryKey: ['litters'] });
  };
}