import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Cat, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';

interface Props { id: string; name: string | null; gender: string | null; status: string | null }

export function KeepKittenControl({ id, name, gender, status }: Props) {
  const qc = useQueryClient();
  const valid = !!name?.trim() && (gender === 'male' || gender === 'female');
  const { data: cat } = useQuery({
    queryKey: ['kitten-cat', id],
    enabled: status === 'keeping',
    queryFn: async () => {
      const { data, error } = await supabase.from('cats').select('id').eq('source_kitten_id', id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const keep = useMutation({
    mutationFn: async () => {
      if (!valid) throw new Error('Legg inn navn og kjønn først.');
      const { error } = await supabase.from('kittens').update({ status: 'keeping', in_breeding: true }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      for (const key of ['cats', 'kitten-cat', 'kittens', 'cat-litters']) qc.invalidateQueries({ queryKey: [key] });
      toast.success('Kattungen er lagt til blant dine katter');
    },
    onError: () => toast.error('Kunne ikke legge til katten. Prøv igjen.'),
  });
  if (cat) return <Button asChild variant="outline" size="sm" className="min-h-11"><Link to={`/cats/${cat.id}`}><ExternalLink className="h-4 w-4 mr-1" />Åpne katt</Link></Button>;
  return <Button variant="outline" size="sm" className="min-h-11" disabled={!valid || keep.isPending} title={!valid ? 'Legg inn navn og kjønn først' : 'I avl i eget oppdrett'} onClick={() => keep.mutate()}><Cat className="h-4 w-4 mr-1" />{keep.isPending ? 'Lagrer…' : 'Behold til avl'}</Button>;
}