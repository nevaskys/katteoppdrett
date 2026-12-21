import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { AlertTriangle, ChevronRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { overviewWeightWarnings, type WeightWarningKitten } from '@/lib/kittenOverviewWeight';
import { cn } from '@/lib/utils';

interface Props { litters: { id: string; name: string; birthDate?: string | null }[] }

/** On the overview: kittens in active litters with a weight warning; each line opens that kitten. */
export function WeightWarningNotice({ litters }: Props) {
  const ids = litters.map((l) => l.id).sort();
  const { data: kittens = [] } = useQuery({
    queryKey: ['kittens', 'weight-warnings', ids],
    enabled: ids.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.from('kittens')
        .select('id, litter_id, name, color_code, birth_weight, weight_log, complication_type')
        .in('litter_id', ids).order('created_at').order('id');
      if (error) throw error;
      return (data ?? []) as unknown as WeightWarningKitten[];
    },
  });
  const warnings = overviewWeightWarnings(kittens, litters);
  if (warnings.length === 0) return null;

  return (
    <section className="rounded-lg border border-destructive/40 bg-destructive/5 p-4" aria-label="Vektvarsel">
      <h2 className="flex items-center gap-2 text-lg font-semibold"><AlertTriangle className="h-5 w-5 text-destructive" />Vektvarsel</h2>
      <ul className="mt-2 divide-y divide-border">
        {warnings.map((w) => (
          <li key={w.kittenId}>
            <Link to={w.link} className="flex min-h-12 items-center gap-2 py-2 hover:underline">
              <span className="min-w-0 flex-1 text-sm">
                <span className={cn('block break-words font-medium', w.level === 'red' && 'text-destructive')}>{w.name} (kull {w.litterName}) · {format(parseISO(w.date), 'dd.MM')}</span>
                <span className="block break-words">{w.message}</span>
                <span className="block text-xs text-muted-foreground">Endring siste registrerte døgn: {w.gainGrams! > 0 ? '+' : ''}{w.gainGrams} g ({w.gainPercent?.toFixed(1)} %).</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
