import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { costEntryPatch, type CostEntryInput } from '@/lib/costEntry';

export interface CostEntry {
  id: string;
  date: string | null;
  dateLabel: string | null;
  title: string;
  description: string | null;
  amount: number;
  direction: 'expense' | 'income';
  category: string;
  account: string | null;
  litterId: string | null;
  catId: string | null;
  relatedTo: string | null;
  receiptImages: string[];
  kittenId: string | null;
}

interface DbCostEntry {
  id: string;
  entry_date: string | null;
  date_label: string | null;
  title: string;
  description: string | null;
  amount: number;
  direction: string;
  category: string;
  account: string | null;
  litter_id: string | null;
  cat_id: string | null;
  related_to: string | null;
  receipt_images: string[] | null;
  kitten_id: string | null;
}

function dbToEntry(db: DbCostEntry): CostEntry {
  return {
    id: db.id,
    date: db.entry_date,
    dateLabel: db.date_label,
    title: db.title,
    description: db.description,
    amount: db.amount,
    direction: db.direction === 'income' ? 'income' : 'expense',
    category: db.category,
    account: db.account,
    litterId: db.litter_id,
    catId: db.cat_id,
    relatedTo: db.related_to,
    receiptImages: db.receipt_images || [],
    kittenId: db.kitten_id,
  };
}

export function useCostEntries() {
  return useQuery({
    queryKey: ['cost-entries'],
    queryFn: async () => {
      const entries: CostEntry[] = [];
      let offset = 0;
      for (;;) {
        const { data, error } = await supabase
          .from('cost_entries')
          .select('*')
          .order('entry_date', { ascending: false, nullsFirst: false })
          .order('created_at', { ascending: false })
          .order('id')
          .range(offset, offset + 499);
        if (error) throw error;
        if (!data.length) return entries;
        entries.push(...(data as DbCostEntry[]).map(dbToEntry));
        offset += data.length;
      }
    },
  });
}

export function useAddCostEntry() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (input: CostEntryInput) => {
      if (!user) throw new Error('Ikke logget inn');
      const { data, error } = await supabase.from('cost_entries').insert({
        user_id: user.id,
        title: input.title,
        amount: input.amount,
        direction: input.direction,
        category: input.category,
        entry_date: input.date,
        description: input.description || null,
        litter_id: input.litterId || null,
        cat_id: input.catId || null,
        related_to: input.relatedTo || null,
        receipt_images: input.receiptImages || [],
        insurance_policy_id: input.insurancePolicyId || null,
        kitten_id: input.kittenId || null,
      }).select('id').single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cost-entries'] });
      toast.success('Lagt til i økonomien');
    },
    onError: () => toast.error('Kunne ikke lagre'),
  });
}

export function useDeleteCostEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('cost_entries').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cost-entries'] });
      toast.success('Slettet');
    },
    onError: () => toast.error('Kunne ikke slette'),
  });
}

export function useUpdateCostEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string } & Partial<CostEntryInput>) => {
      const { data, error } = await supabase.from('cost_entries').update(costEntryPatch(input)).eq('id', input.id).select('id').single();
      if (error) throw error;
      if (!data) throw new Error('Posten kunne ikke oppdateres');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cost-entries'] });
      toast.success('Oppdatert');
    },
    onError: () => toast.error('Kunne ikke oppdatere'),
  });
}

export const COST_CATEGORIES = [
  'veterinær',
  'fôr og sand',
  'utstyr',
  'reise',
  'utstilling',
  'stamtavler og medlemskap',
  'forsikring',
  'kjøp av katt',
  'fôrvert og avtaler',
  'marked og web',
  'inntekt',
  'annet',
];

/** Entries from before travel and shows were separate keep this until the breeder moves them. */
export const LEGACY_TRAVEL_CATEGORY = 'reise og utstilling';

export function formatKr(n: number) {
  return new Intl.NumberFormat('nb-NO', { maximumFractionDigits: 2 }).format(n) + ' kr';
}
