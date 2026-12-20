import { useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { birthDateOf, kittenBirthNote, type BirthLog } from '@/lib/birthLog';

async function writeBirthLog(litterId: string, log: BirthLog) {
  const { error } = await supabase
    .from('litters')
    .update({ birth_log: log as unknown as Json })
    .eq('id', litterId);
  if (error) throw error;
}

/** Saves the birth log only; nothing else on the litter is touched. Saves run one after another, in order. */
export function useSaveBirthLog(litterId: string) {
  const queryClient = useQueryClient();
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  return useMutation({
    mutationFn: (log: BirthLog) => {
      const run = queue.current.catch(() => undefined).then(() => writeBirthLog(litterId, log));
      queue.current = run;
      return run;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['litters'] }),
  });
}

/** Ends the birth: the kittens are created on the litter once, and the litter gets its birth date, count and becomes active. */
export function useCompleteBirth(litterId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (log: BirthLog) => {
      const birthDate = birthDateOf(log);
      if (!birthDate) throw new Error('Ingen kattunger er registrert');
      const finished: BirthLog = {
        ...log,
        endedAt: log.endedAt ?? new Date().toISOString(),
        kittens: log.kittens.map(k => ({ ...k, note: kittenBirthNote(k) })),
      };
      await writeBirthLog(litterId, finished);
      const { error } = await supabase.rpc('complete_birth_log', { _litter_id: litterId, _birth_date: birthDate });
      if (error) throw error;
      return finished;
    },
    onSettled: () => {
      for (const key of ['litters', 'kittens', 'kitten-deaths', 'litter-stats', 'cat-litters']) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
  });
}
