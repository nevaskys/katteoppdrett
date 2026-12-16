import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface AiQuota {
  used: number;
  monthlyLimit: number;
  unlimited: boolean;
  requestedAt: string | null;
}

export interface BreederQuota {
  userId: string;
  email: string;
  catteryName: string | null;
  used: number;
  monthlyLimit: number;
  requestedAt: string | null;
}

/** The signed-in breeder's photo readings this month. */
export function useMyAiQuota() {
  return useQuery({
    queryKey: ['ai-quota', 'mine'],
    queryFn: async (): Promise<AiQuota> => {
      const { data, error } = await supabase.rpc('my_ai_quota');
      if (error) throw error;
      const row = data?.[0];
      return {
        used: row?.used ?? 0,
        monthlyLimit: row?.monthly_limit ?? 20,
        unlimited: row?.unlimited ?? false,
        requestedAt: row?.requested_at ?? null,
      };
    },
  });
}

export function useRequestMoreReadings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('request_more_ai_readings');
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ai-quota'] }),
  });
}

/** Administrator only: every breeder's use and allowance. */
export function useBreederQuotas(enabled: boolean) {
  return useQuery({
    queryKey: ['ai-quota', 'all'],
    enabled,
    queryFn: async (): Promise<BreederQuota[]> => {
      const { data, error } = await supabase.rpc('admin_ai_quota_overview');
      if (error) throw error;
      return (data ?? []).map((r) => ({
        userId: r.user_id,
        email: r.email,
        catteryName: r.cattery_name,
        used: r.used,
        monthlyLimit: r.monthly_limit,
        requestedAt: r.requested_at,
      }));
    },
  });
}

export function useSetBreederQuota() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, limit }: { userId: string; limit: number }) => {
      const { error } = await supabase.rpc('admin_set_ai_quota', { _user_id: userId, _limit: limit });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ai-quota'] }),
  });
}
