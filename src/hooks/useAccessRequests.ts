import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

export interface AccessRequest {
  id: string;
  email: string;
  fullName: string | null;
  catteryName: string | null;
  breeds: string | null;
  status: 'new' | 'invited';
  createdAt: string;
}

const KEY = ['access-requests'];

/** Administrator only: breeders who asked for access from the front page, newest first. */
export function useAccessRequests(enabled: boolean) {
  return useQuery({
    queryKey: KEY,
    enabled,
    queryFn: async (): Promise<AccessRequest[]> => {
      const { data, error } = await supabase
        .from('access_requests')
        .select('id, email, full_name, breeds, cattery_name, status, created_at')
        .order('created_at', { ascending: false })
        .order('id')
        .limit(200);
      if (error) throw error;
      return (data ?? []).map((r) => ({
        id: r.id,
        email: r.email,
        fullName: r.full_name,
        catteryName: r.cattery_name,
        breeds: r.breeds,
        status: r.status as AccessRequest['status'],
        createdAt: r.created_at,
      }));
    },
  });
}

/** Sends the invitation; the server marks the request as invited. */
export function useInviteFromRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (email: string) => {
      const { error } = await supabase.functions.invoke('invite-breeder', {
        body: { email, redirectTo: `${window.location.origin}/auth` },
      });
      if (error) {
        let message = 'Kunne ikke sende invitasjonen';
        if (error instanceof FunctionsHttpError) {
          const body = await error.context.json().catch(() => null);
          if (body?.error) message = body.error;
        }
        throw new Error(message);
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useRemoveAccessRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('access_requests').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
