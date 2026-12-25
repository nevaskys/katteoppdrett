import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Json } from '@/integrations/supabase/types';
import { mergeNoteIntoWeights, type LoggedWeight, type NoteDay } from '@/lib/weightNote';

interface WeightUpdate {
  kittenId: string;
  /** Applied to the newest saved log, so nothing registered since the form was opened is lost. */
  change: (latest: LoggedWeight[]) => LoggedWeight[];
}

export function useUpdateKittenWeights() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (updates: WeightUpdate[]) => {
      for (const update of updates) {
        const { data: current, error } = await supabase.from('kittens')
          .select('weight_log, updated_at').eq('id', update.kittenId).single();
        if (error) throw new Error('Kunne ikke hente siste vektlogg. Prøv igjen.');
        const latest = (current.weight_log ?? []) as unknown as LoggedWeight[];
        const next = update.change(latest);
        if (next === latest) continue;

        const { data: saved, error: writeError } = await supabase
          .from('kittens')
          .update({ weight_log: next as unknown as Json })
          .eq('id', update.kittenId)
          .eq('updated_at', current.updated_at)
          .select('id')
          .maybeSingle();
        if (writeError) throw new Error('Kunne ikke lagre vekter. Prøv igjen.');
        if (!saved) throw new Error('Vektloggen ble endret samtidig. Prøv igjen.');
      }
      return true;
    },
    // Also after a failure: some kittens may already have been saved.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['kittens'] });
    },
  });
}

export interface KittenNoteImportRow {
  /** Existing kitten to put the row on, or null to create a new kitten */
  kittenId: string | null;
  name: string;
  days: NoteDay[];
  note: string | null;
}

/** Saves the rows read from a photographed note onto the litter's kittens. */
export function useImportKittenNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ litterId, birthDate, rows }: { litterId: string; birthDate: string | null; rows: KittenNoteImportRow[] }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: existing, error: fetchError } = await supabase
        .from('kittens')
        .select('id, birth_weight, weight_log, notes, updated_at')
        .eq('litter_id', litterId);
      if (fetchError) throw fetchError;

      for (const row of rows) {
        const current = existing?.find((k) => k.id === row.kittenId);
        if (row.kittenId && !current) throw new Error('Kitten not found');
        const merged = mergeNoteIntoWeights(
          {
            birthWeight: current?.birth_weight ?? null,
            weightLog: Array.isArray(current?.weight_log) ? (current.weight_log as unknown as LoggedWeight[]) : [],
          },
          row.days,
          birthDate,
        );
        const notes = row.note
          ? [current?.notes, row.note].filter(Boolean).join('\n')
          : current?.notes ?? null;
        const values = {
          birth_weight: merged.birthWeight,
          weight_log: merged.weightLog as unknown as Json,
          notes,
        };

        if (current) {
          const { data: saved, error } = await supabase.from('kittens').update(values)
            .eq('id', current.id).eq('updated_at', current.updated_at).select('id').maybeSingle();
          if (error) throw error;
          if (!saved) throw new Error('Kitten changed while saving');
        } else {
          const { error } = await supabase
            .from('kittens')
            .insert({ ...values, litter_id: litterId, user_id: user.id, name: row.name });
          if (error) throw error;
        }
      }
      return true;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kittens'] });
      queryClient.invalidateQueries({ queryKey: ['litters'] });
    },
  });
}
