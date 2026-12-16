import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { receiptPath } from '@/lib/receiptPaths';

/** Resolves stored receipts to time-limited addresses only their owner can get, keyed by the stored value. */
export function useReceiptUrls(images: string[]) {
  const { data } = useQuery({
    queryKey: ['receipt-urls', images],
    enabled: images.length > 0,
    staleTime: 30 * 60 * 1000,
    queryFn: async () => {
      const result: Record<string, string> = {};
      const byPath = new Map<string, string[]>();
      for (const value of images) {
        const path = receiptPath(value);
        if (!path) {
          result[value] = value;
          continue;
        }
        byPath.set(path, [...(byPath.get(path) ?? []), value]);
      }
      if (byPath.size) {
        const { data, error } = await supabase.storage
          .from('litter-receipts')
          .createSignedUrls([...byPath.keys()], 60 * 60);
        if (error) throw error;
        for (const item of data ?? []) {
          if (!item.path || !item.signedUrl) continue;
          for (const value of byPath.get(item.path) ?? []) result[value] = item.signedUrl;
        }
      }
      return result;
    },
  });
  return data ?? {};
}
