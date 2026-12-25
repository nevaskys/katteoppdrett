import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useFosterAccount } from './useFoster';
import { sharedRecordAccess } from '@/lib/fosterAccess';

/** On cat/litter detail routes, rights follow the record owner, not the recipient's account type. */
export function useFosterAccess() {
  const account = useFosterAccount();
  const { pathname, search } = useLocation();
  const match = /^\/(cats|litters)\/([0-9a-f-]{36})(?:\/|$)/i.exec(pathname);
  const resultMatch = /^\/judging-results\/([0-9a-f-]{36})(?:\/|$)/i.exec(pathname);
  const selectedCat = pathname === '/judging-results/new' ? new URLSearchParams(search).get('catId') : null;
  const catId = selectedCat && /^[0-9a-f-]{36}$/i.test(selectedCat) ? selectedCat : undefined;
  const table = (match?.[1] || (catId ? 'cats' : resultMatch ? 'judging_results' : undefined)) as 'cats' | 'litters' | 'judging_results' | undefined;
  const id = match?.[2] || catId || resultMatch?.[1];
  const owner = useQuery({
    queryKey: ['foster-record-owner', table, id, account.userId],
    enabled: !!id && !!account.userId && !account.isLoading,
    staleTime: 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.from(table!).select('user_id').eq('id', id!).maybeSingle();
      if (error) throw error;
      if (data?.user_id) return data.user_id;
      if (table === 'judging_results') {
        const { data: shared, error: sharedError } = await supabase.rpc('read_shared_judging_results', { _result_id: id! });
        if (sharedError) throw sharedError;
        return (shared as unknown as { user_id: string }[])[0]?.user_id ?? null;
      }
      return null;
    },
  });
  return {
    ...account,
    hasRecordAccess: !!owner.data,
    isFoster: sharedRecordAccess(account.isFoster, account.userId, owner.data, !!id),
    isLoading: account.isLoading || (!!id && !!account.userId && owner.isPending),
  };
}
