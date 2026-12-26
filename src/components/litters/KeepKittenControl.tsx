import { RetentionCancelled } from '@/lib/retainedKittenDecision';
import { useFosterAccess } from '@/hooks/useFosterAccess';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Cat, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { useUpdateKitten } from '@/hooks/useKittens';
import { canKeepKitten } from '@/lib/kittenStatus';
import { announceKittenSave } from '@/lib/keptKitten';

interface Props { id: string; litterId: string; name: string | null; gender: string | null; status: string | null }

export function KeepKittenControl({ id, litterId, name, gender, status }: Props) {
  const { isFoster } = useFosterAccess();
  const valid = canKeepKitten(name, gender);
  const { data: cat } = useQuery({
    queryKey: ['kitten-cat', id],
    enabled: status === 'keeping',
    queryFn: async () => {
      const { data: kitten, error: kittenError } = await supabase.from('kittens').select('retained_cat_id').eq('id',id).maybeSingle();
      if(kittenError)throw kittenError;
      const query=supabase.from('cats').select('id');
      const { data, error } = kitten?.retained_cat_id ? await query.eq('id',kitten.retained_cat_id).maybeSingle() : await query.eq('source_kitten_id',id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  // Saves the same way as choosing «Beholder selv» in the status menu.
  const keep = useUpdateKitten();
  // Only the breeder adds cats to the cattery.
  if (isFoster) return null;
  if (cat) return <Button asChild variant="outline" size="sm" className="min-h-11"><Link to={`/cats/${cat.id}`}><ExternalLink className="h-4 w-4 mr-1" />Åpne katt</Link></Button>;
  return (
    <Button
      variant="outline"
      size="sm"
      className="min-h-11"
      disabled={!valid || keep.isPending}
      title={!valid ? 'Legg inn navn og kjønn først' : 'I avl i eget oppdrett'}
      onClick={() => keep.mutate({ id, litterId, status: 'keeping' }, {
        onSuccess: ({ catId }) => announceKittenSave(catId, 'Status er lagret', false),
        onError: error => { if(!(error instanceof RetentionCancelled))toast.error('Kunne ikke lagre. Prøv igjen.'); },
      })}
    >
      <Cat className="h-4 w-4 mr-1" />{keep.isPending ? 'Lagrer…' : 'Behold til avl'}
    </Button>
  );
}
