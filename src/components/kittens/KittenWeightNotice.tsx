import { useWeightContexts } from '@/hooks/useWeightSettings';
import { AlertTriangle } from 'lucide-react';
import type { DbKitten } from '@/hooks/useKittens';
import { kittenOverviewWeight } from '@/lib/kittenOverviewWeight';
import { cn } from '@/lib/utils';
import { WeightAlertList } from './WeightAlertList';

export function KittenWeightNotice({ kitten, birthDate, siblings = [] }: { kitten: DbKitten; birthDate: string | null; siblings?: DbKitten[] }) {
  const contexts = useWeightContexts([kitten.litter_id]);
  const ctx = contexts.data?.[kitten.litter_id];
  const warning = kittenOverviewWeight(kitten, birthDate, new Date(), ctx?.settings, ctx?.birthTimes[kitten.id], siblings.filter(k=>k.id!==kitten.id));
  if (!warning) return null;
  return (
    <div role="status" className={cn('mt-2 flex items-start gap-2 rounded-md border p-2 text-sm', warning.level === 'red' ? 'border-destructive/30 bg-destructive/5' : 'border-primary/30 bg-primary/5')}>
      <AlertTriangle className={cn('mt-0.5 h-4 w-4 shrink-0', warning.level === 'red' && 'text-destructive')} />
      <div className="min-w-0"><p className="mb-1 font-semibold">Vektvarsel</p><WeightAlertList alerts={warning.alerts} /></div>
    </div>
  );
}
