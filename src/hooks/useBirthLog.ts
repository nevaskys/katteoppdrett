import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { birthDateOf, kittenBirthNote, parseBirthLog, type BirthLog } from '@/lib/birthLog';

async function writeBirthLog(litterId: string, log: BirthLog) {
  const { error } = await supabase
    .from('litters')
    .update({ birth_log: log as unknown as Json })
    .eq('id', litterId);
  if (error) throw error;
}

// One queue per litter, shared by every save and by finishing the birth and kept across page visits,
// so writes always land in the order they were made and a reopened page can wait for them.
const queues = new Map<string, Promise<unknown>>();

function enqueue<T>(litterId: string, task: () => Promise<T>): Promise<T> {
  const run = (queues.get(litterId) ?? Promise.resolve()).catch(() => undefined).then(task);
  queues.set(litterId, run);
  return run;
}

/** Resolves when every birth-log write started for this litter has finished, whether it succeeded or not. */
export function whenBirthLogSaved(litterId: string): Promise<void> {
  return (queues.get(litterId) ?? Promise.resolve()).then(() => undefined, () => undefined);
}

/** Saves the birth log only; nothing else on the litter is touched. */
export function useSaveBirthLog(litterId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (log: BirthLog) => enqueue(litterId, () => writeBirthLog(litterId, log)),
    retry: 2,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['litters'] }),
  });
}

/**
 * Ends the birth: the kittens are created on the litter once, and the litter gets its birth date, count and becomes active.
 * The log is marked as ended by the database in the same step that creates the kittens, never before.
 */
export function useCompleteBirth(litterId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (log: BirthLog) => enqueue(litterId, async () => {
      const birthDate = birthDateOf(log);
      if (!birthDate) throw new Error('Ingen kattunger er registrert');
      await writeBirthLog(litterId, { ...log, endedAt: null, kittens: log.kittens.map(k => ({ ...k, note: kittenBirthNote(k) })) });
      const { error } = await supabase.rpc('complete_birth_log', { _litter_id: litterId, _birth_date: birthDate });
      if (error) throw error;
      const { data, error: readError } = await supabase.from('litters').select('birth_log').eq('id', litterId).maybeSingle();
      const saved = readError || !data ? null : parseBirthLog(data.birth_log);
      return saved?.endedAt ? saved : { ...log, endedAt: new Date().toISOString() };
    }),
    onSettled: () => {
      for (const key of ['litters', 'kittens', 'kitten-deaths', 'litter-stats', 'cat-litters']) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
  });
}
