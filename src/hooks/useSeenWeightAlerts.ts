import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export function useSeenWeightAlerts(kittenIds: string[]) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const ids = [...kittenIds].sort();
  const key = ['seen-weight-alerts', user?.id, ids];
  const query = useQuery({
    queryKey: key, enabled: !!user && ids.length > 0,
    queryFn: async () => {
      const rows: { kitten_id: string; signature: string }[] = [];
      let offset = 0;
      for (;;) {
        const { data, error, count } = await supabase.from('weight_alert_acknowledgements')
          .select('kitten_id,signature', { count: 'exact' }).eq('user_id', user!.id)
          .in('kitten_id', ids).order('kitten_id').order('signature').range(offset, offset + 199);
        if (error) throw error;
        rows.push(...data); offset += data.length;
        if (!data.length || (count !== null && offset >= count)) return rows;
      }
    },
  });
  const markSeen = useMutation({
    mutationFn: async (rows: { kitten_id: string; signature: string }[]) => {
      if (!user) throw new Error('Ikke innlogget');
      const { error } = await supabase.from('weight_alert_acknowledgements').upsert(rows.map(r=>({...r,user_id:user.id})), { onConflict:'user_id,kitten_id,signature',ignoreDuplicates:true });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey:['seen-weight-alerts',user?.id] }),
    onError: () => toast.error('Kunne ikke merke vektvarselet som sett. Prøv igjen.'),
  });
  return { ...query, markSeen };
}
