import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { DEAD_KITTEN_TYPES } from '@/lib/kittenCounts';

/** Only death markers: no photos, weights or changes to the saved birth count. */
export function useKittenDeaths() {
  return useQuery({
    queryKey: ['kitten-deaths'],
    queryFn: async () => {
      const counts: Record<string, number> = {};
      let offset = 0;
      while (true) {
        const { data, error } = await supabase.from('kittens')
          .select('id,litter_id').in('complication_type', DEAD_KITTEN_TYPES)
          .order('id').range(offset, offset + 499);
        if (error) throw error;
        if (!data?.length) break;
        for (const kitten of data) counts[kitten.litter_id] = (counts[kitten.litter_id] ?? 0) + 1;
        offset += data.length;
      }
      return counts;
    },
  });
}
