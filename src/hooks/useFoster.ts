import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { enteredByLabel } from '@/lib/fosterAccess';

export interface FosterShare { id: string; cat_id: string; foster_name: string; foster_email: string; created_at: string }

/** Who is signed in, and whether the account is a foster-only account (sees only what is shared). */
export function useFosterAccount() {
  const { data, isLoading } = useQuery({
    queryKey: ['foster-account'],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const userId = session?.user.id ?? null;
      if (!userId) return { userId, isFoster: false };
      const { data: row, error } = await supabase.from('foster_accounts').select('user_id').eq('user_id', userId).maybeSingle();
      if (error) throw error;
      return { userId, isFoster: !!row };
    },
  });
  return { isFoster: data?.isFoster ?? false, userId: data?.userId ?? null, isLoading };
}

/** The breeder's own shares; empty for a foster home. */
export function useFosterShares() {
  return useQuery({
    queryKey: ['foster-shares'],
    staleTime: 60 * 1000,
    queryFn: async (): Promise<FosterShare[]> => {
      const { data, error } = await supabase.from('foster_shares')
        .select('id, cat_id, foster_name, foster_email, created_at').order('created_at').order('id').limit(500);
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Names of the people I share with (or, for a foster home, the breeders who share with me), by user id. */
export function useSharingPeople() {
  return useQuery({
    queryKey: ['sharing-people'],
    staleTime: 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('sharing_people');
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((p) => [p.user_id, p.name])) as Record<string, string>;
    },
  });
}

/** Returns the "Lagt inn av …" line for something another person entered, or null. */
export function useEnteredBy() {
  const { isFoster, userId } = useFosterAccount();
  const { data: people = {} } = useSharingPeople();
  return (createdBy: string | null | undefined, verb: 'Lagt inn' | 'Sist endret' = 'Lagt inn') =>
    enteredByLabel(createdBy, userId, people, isFoster, verb);
}

async function callFosterShare(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('foster-share', { body });
  if (error) {
    // The function answers with a readable message in the body, also on refusals.
    const context = (error as { context?: Response }).context;
    const message = context ? (await context.json().catch(() => null))?.error : null;
    throw new Error(message || 'Noe gikk galt. Prøv igjen.');
  }
  if (data?.error) throw new Error(data.error);
  return data as { success: true; invited?: boolean; accountRemoved?: boolean };
}

export function useInviteFoster() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { catId: string; name: string; email: string }) =>
      callFosterShare({ action: 'invite', ...input, redirectTo: `${window.location.origin}/auth` }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['foster-shares'] }); qc.invalidateQueries({ queryKey: ['sharing-people'] }); },
  });
}

export function useRevokeFoster() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (shareId: string) => callFosterShare({ action: 'revoke', shareId }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['foster-shares'] }); qc.invalidateQueries({ queryKey: ['sharing-people'] }); },
  });
}
