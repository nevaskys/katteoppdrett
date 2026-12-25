import { CAT_PAGE_SIZE, CatSort, catSearchPattern, catSortColumn } from '@/lib/catBrowsing';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { Cat, HealthTest } from '@/types';
import { matchCatName, normalizeCatName } from '@/lib/catNameMatch';

interface DbCat {
  id: string;
  name: string;
  breed: string;
  gender: 'male' | 'female';
  date_of_birth: string | null;
  color: string | null;
  ems_code: string | null;
  registration_number: string | null;
  owner: string | null;
  breeder: string | null;
  images: string[] | null;
  pedigree_url: string | null;
  notes: string | null;
  health_tests?: HealthTest[] | null;
  health_notes?: string | null;
  retired?: boolean | null;
  loan_status?: string | null;
  loan_party?: string | null;
  created_at: string;
  updated_at: string;
}

function dbToCat(db: DbCat): Cat {
  return {
    id: db.id,
    name: db.name,
    breed: db.breed,
    gender: db.gender,
    birthDate: db.date_of_birth || '',
    registration: db.registration_number || undefined,
    color: db.color || '',
    emsCode: db.ems_code || undefined,
    healthTests: db.health_tests || [],
    healthNotes: db.health_notes || undefined,
    images: db.images || [],
    pedigreeImage: db.pedigree_url || undefined,
    retired: !!db.retired,
    loanStatus: (db.loan_status as Cat['loanStatus']) || 'own',
    loanParty: db.loan_party || undefined,
    createdAt: db.created_at,
  };
}

function catToDb(cat: Partial<Cat> & { name: string; breed: string; gender: 'male' | 'female' }) {
  return {
    name: cat.name,
    breed: cat.breed,
    gender: cat.gender,
    date_of_birth: cat.birthDate || null,
    color: cat.color || null,
    ems_code: cat.emsCode || null,
    registration_number: cat.registration || null,
    images: cat.images || [],
    pedigree_url: cat.pedigreeImage || null,
    // Written only when the caller passed them, so a partial save never clears health data.
    ...(cat.healthTests !== undefined ? { health_tests: cat.healthTests as unknown as Json } : {}),
    ...('healthNotes' in cat ? { health_notes: cat.healthNotes || null } : {}),
  };
}

const CAT_LIST_COLUMNS =
  'id, name, breed, gender, date_of_birth, color, ems_code, registration_number, owner, breeder, notes, retired, loan_status, loan_party, created_at, updated_at';

/**
 * All cats. Photos and pedigree images are large and stored in the row, so they
 * are only fetched when asked for; without the option `images` is empty and
 * `pedigreeImage` undefined. Never save a cat from this list back to the database.
 */
export function useCats(options: { images?: boolean; pedigree?: boolean } = {}) {
  const images = !!options.images;
  const pedigree = !!options.pedigree;
  return useQuery({
    queryKey: ['cats', 'list', { images, pedigree }],
    queryFn: async () => {
      const columns = CAT_LIST_COLUMNS + (images ? ', images' : '') + (pedigree ? ', pedigree_url' : '');
      const { data, error } = await supabase
        .from('cats')
        .select(columns)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return (data as unknown as DbCat[]).map(dbToCat);
    },
  });
}

/** Search and ordered pages for Mine katter, with the caller's existing row-level access. */
export function useCatBrowser(search: string, sort: CatSort, descending: boolean, page: number) {
  return useQuery({
    queryKey: ['cats', 'browser', search, sort, descending, page],
    queryFn: async () => {
      const rows: DbCat[] = [];
      const offset = (page - 1) * CAT_PAGE_SIZE;
      let total = 0;
      // Keep filling a page even if the service's row cap is lower than our requested page size.
      while (rows.length < CAT_PAGE_SIZE) {
        let query = supabase.from('cats').select(CAT_LIST_COLUMNS + ', images', { count: 'exact' });
        if (search.trim()) query = query.ilike('name', catSearchPattern(search));
        query = query.order(catSortColumn(sort), { ascending: !descending, nullsFirst: false });
        if (sort !== 'name') query = query.order('name', { ascending: true });
        query = query.order('id').range(offset + rows.length, offset + CAT_PAGE_SIZE - 1);
        const { data, error, count } = await query;
        if (error) throw error;
        total = count ?? 0;
        if (!data?.length) break;
        rows.push(...data as unknown as DbCat[]);
        if (offset + rows.length >= total) break;
      }
      return { cats: rows.map(dbToCat), total };
    },
  });
}

export function useCat(id: string | undefined) {
  return useQuery({
    queryKey: ['cats', id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await supabase
        .from('cats')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      
      if (error) throw error;
      return data ? dbToCat(data as unknown as DbCat) : null;
    },
    enabled: !!id,
  });
}

export function useAddCat(options: { reuseExisting?: boolean } = {}) {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (cat: Omit<Cat, 'id' | 'createdAt'>) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');
      // Diploma reads must check fresh owned rows, not a possibly stale picker.
      {
        const existing: DbCat[] = [];
        let offset = 0;
        while (true) {
          const { data: rows, error: readError } = await supabase.from('cats')
            .select(CAT_LIST_COLUMNS).eq('user_id', user.id).order('id')
            .range(offset, offset + 499);
          if (readError) throw readError;
          if (!rows.length) break;
          existing.push(...rows as unknown as DbCat[]);
          offset += rows.length;
        }
        if (options.reuseExisting) {
          const match = matchCatName(existing, cat.name);
          if (match) return dbToCat(match);
        } else if (existing.some((row) => normalizeCatName(row.name) === normalizeCatName(cat.name)
          && row.gender === cat.gender && row.date_of_birth === (cat.birthDate || null))) {
          throw new Error('Denne katten finnes allerede med samme navn, kjønn og fødselsdato. Åpne den eksisterende katten i stedet.');
        }
      }
      
      const { data, error } = await supabase
        .from('cats')
        .insert({ ...catToDb(cat as Cat), user_id: user.id })
        .select()
        .single();
      
      if (error) throw error;
      return dbToCat(data as unknown as DbCat);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cats'] });
    },
  });
}

export function useUpdateCat() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (cat: Cat) => {
      const { data, error } = await supabase
        .from('cats')
        .update(catToDb(cat))
        .eq('id', cat.id)
        .select()
        .single();
      
      if (error) throw error;
      return dbToCat(data as unknown as DbCat);
    },
    onSuccess: (_, cat) => {
      queryClient.invalidateQueries({ queryKey: ['cats'] });
      queryClient.invalidateQueries({ queryKey: ['cats', cat.id] });
    },
  });
}

export function useDeleteCat() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('cats')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cats'] });
    },
  });
}

export function useSetCatRetired() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, retired }: { id: string; retired: boolean }) => {
      const { error } = await supabase.from('cats').update({ retired }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_, v) => {
      queryClient.invalidateQueries({ queryKey: ['cats'] });
      queryClient.invalidateQueries({ queryKey: ['cats', v.id] });
    },
  });
}

export function useSetCatLoan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, loan_status, loan_party }: { id: string; loan_status: string; loan_party: string | null }) => {
      const { error } = await supabase.from('cats').update({ loan_status, loan_party }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_, v) => {
      queryClient.invalidateQueries({ queryKey: ['cats'] });
      queryClient.invalidateQueries({ queryKey: ['cats', v.id] });
    },
  });
}
