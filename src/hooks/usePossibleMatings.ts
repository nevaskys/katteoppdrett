import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { MatingRow } from '@/lib/matingLog';

export function usePossibleMatings(enabled = true) {
  return useQuery({
    queryKey: ['cat-matings', 'possible-litters'],
    enabled,
    queryFn: async () => {
      const rows: MatingRow[] = [];
      let offset = 0;
      for (;;) {
        const { data, error } = await supabase.from('mating_attempts')
          .select('id, cat_id, partner_cat_id, partner_name, mating_date, mating_date_to, result, notes, reproduction, cat:cats!mating_attempts_cat_id_fkey(name), partner:cats!mating_attempts_partner_cat_id_fkey(name)')
          .in('result', ['pending', 'pregnant'])
          .order('mating_date', { ascending: false, nullsFirst: false }).order('id')
          .range(offset, offset + 499);
        if (error) throw error;
        if (!data?.length) return rows;
        rows.push(...data as unknown as MatingRow[]);
        offset += data.length;
      }
    },
  });
}