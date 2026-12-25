import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useFosterAccount } from './useFoster';
import { sharedRecordAccess } from '@/lib/fosterAccess';

/** On cat/litter detail routes, rights follow the record owner, not the recipient's account type. */
export function useFosterAccess() {
  const account = useFosterAccount();
  const { pathname } = useLocation();
  const match = /^\/(cats|litters)\/([0-9a-f-]{36})(?:\/|$)/i.exec(pathname);
  const table = match?.[1] as 'cats' | 'litters' | undefined;
  const id = match?.[2];
  const owner = useQuery({
    queryKey: ['foster-record-owner', table, id, account.userId],
    enabled: !!id && !!account.userId && !account.isLoading,
    staleTime: 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.from(table!).select('user_id').eq('id', id!).maybeSingle();
      if (error) throw error;
      return data?.user_id ?? null;
    },
  });
  return {
    ...account,
    isFoster: sharedRecordAccess(account.isFoster, account.userId, owner.data, !!id),
    isLoading: account.isLoading || (!!id && !!account.userId && owner.isPending),
  };
}
