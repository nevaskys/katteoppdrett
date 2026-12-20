import { format, parseISO } from 'date-fns';
import { AlertTriangle } from 'lucide-react';
import type { DbKitten } from '@/hooks/useKittens';
import { kittenOverviewWeight } from '@/lib/kittenOverviewWeight';
import { cn } from '@/lib/utils';

export function KittenWeightNotice({ kitten, birthDate }: { kitten: DbKitten; birthDate: string | null }) {
  const warning = kittenOverviewWeight(kitten, birthDate);
  if (!warning) return null;
  return (
    <div role="status" className={cn('mt-2 flex items-start gap-2 rounded-md border p-2 text-sm', warning.level === 'red' ? 'border-destructive/30 bg-destructive/5 text-destructive' : 'border-primary/30 bg-primary/5 text-foreground')}>
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div><p className="font-medium">Vektvarsel · {format(parseISO(warning.date), 'dd.MM')}</p>
        <p>{warning.message}</p>
        <p className="mt-1 text-xs">Endring siste registrerte døgn: {warning.gainGrams! > 0 ? '+' : ''}{warning.gainGrams} g ({warning.gainPercent?.toFixed(1)} %).</p>
      </div>
    </div>
  );
}