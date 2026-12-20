import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { nb } from 'date-fns/locale';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { useSharingPeople } from '@/hooks/useFoster';
import { FosterActivity, activityLink, activityText } from '@/lib/fosterActivity';

/** On the overview: what a foster home has added or changed since the breeder last cleared the list. */
export function FosterActivityNotice() {
  const qc = useQueryClient();
  const key = ['foster-activity'];
  const { data: people = {} } = useSharingPeople();
  const { data: rows = [] } = useQuery({
    queryKey: key,
    queryFn: async (): Promise<FosterActivity[]> => {
      const { data, error } = await supabase.from('foster_activity')
        .select('id, actor_id, what, action, cat_id, litter_id, kitten_id, title, litter_name, created_at')
        .order('created_at', { ascending: false }).order('id').limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });
  const clear = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.from('foster_activity').delete().in('id', ids);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    onError: () => toast.error('Kunne ikke fjerne varslene. Prøv igjen.'),
  });
  if (rows.length === 0) return null;

  return (
    <section className="rounded-lg border border-primary/40 bg-primary/5 p-4" aria-label="Nytt fra fôrvert">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold"><Bell className="h-5 w-5 text-primary" />Nytt fra fôrvert</h2>
        <Button variant="outline" size="sm" className="min-h-11" disabled={clear.isPending} onClick={() => clear.mutate(rows.map((r) => r.id))}>
          {clear.isPending ? 'Fjerner…' : 'Merk alt som sett'}
        </Button>
      </div>
      <ul className="mt-2 divide-y divide-border">
        {rows.map((r) => (
          <li key={r.id}>
            <Link to={activityLink(r)} className="flex min-h-12 items-center gap-2 py-2 hover:underline">
              <span className="min-w-0 flex-1">
                <span className="block break-words text-sm"><strong>{people[r.actor_id] ?? 'Tidligere fôrvert'}</strong> {activityText(r)}</span>
                <time className="block text-xs text-muted-foreground" dateTime={r.created_at}>{format(new Date(r.created_at), "d. MMM 'kl.' HH:mm", { locale: nb })}</time>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
