import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface LitterChoice {
  id: string;
  name: string;
  birthDate: string | null;
  mother: string | null;
  father: string | null;
}

/** Light list of the breeder's litters with parent names, for pickers; no images or logs. */
export function useLitterChoices(enabled = true) {
  return useQuery({
    queryKey: ['litters', 'choices'],
    enabled,
    queryFn: async (): Promise<LitterChoice[]> => {
      const { data, error } = await supabase
        .from('litters')
        .select('id, name, birth_date, mother_id, father_id, external_father_name, created_at')
        .order('created_at', { ascending: false })
        .order('id', { ascending: true });
      if (error) throw error;
      const parentIds = Array.from(
        new Set((data ?? []).flatMap((l) => [l.mother_id, l.father_id]).filter((id): id is string => !!id)),
      );
      const names = new Map<string, string>();
      if (parentIds.length) {
        const { data: cats, error: catError } = await supabase.from('cats').select('id, name').in('id', parentIds);
        if (catError) throw catError;
        for (const cat of cats ?? []) names.set(cat.id, cat.name);
      }
      return (data ?? []).map((l) => ({
        id: l.id,
        name: l.name,
        birthDate: l.birth_date,
        mother: l.mother_id ? names.get(l.mother_id) ?? null : null,
        father: l.father_id ? names.get(l.father_id) ?? null : l.external_father_name,
      }));
    },
  });
}
