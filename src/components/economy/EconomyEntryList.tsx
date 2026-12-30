import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ReceiptThumbs } from '@/components/economy/ReceiptPicker';
import { LEGACY_TRAVEL_CATEGORY, formatKr, useDeleteCostEntry, useUpdateCostEntry, type CostEntry } from '@/hooks/useCostEntries';
import { capitalize, norwegianDate } from '@/lib/economy';
import { cn } from '@/lib/utils';

export interface EntryNames {
  cat: (id: string) => string;
  kitten: (id: string) => string;
  litter: (id: string) => string;
}

export function EconomyEntryList({ entries, names, isLoading, onEdit }: {
  entries: CostEntry[];
  names: EntryNames;
  isLoading: boolean;
  onEdit: (entry: CostEntry) => void;
}) {
  const deleteEntry = useDeleteCostEntry();
  const updateEntry = useUpdateCostEntry();
  const [visibleCount, setVisibleCount] = useState(100);
  const linkClass = 'underline underline-offset-2 hover:text-foreground';

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{entries.length} {entries.length === 1 ? 'post' : 'poster'}</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Laster…</p>
        ) : entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ingen poster med dette utvalget.</p>
        ) : (
          <ul className="divide-y">
            {entries.slice(0, visibleCount).map((e) => (
              <li key={e.id} className="flex items-start gap-2 py-2">
                <div className="flex-1 min-w-0">
                  <button type="button" onClick={() => onEdit(e)} className="block w-full text-left rounded hover:bg-accent/50">
                    <span className="block text-sm font-medium break-words">{e.title}</span>
                    <span className="block text-xs text-muted-foreground break-words">
                      {[e.date ? norwegianDate(e.date) : e.dateLabel || 'Uten dato', e.category, e.relatedTo].filter(Boolean).join(' · ')}
                    </span>
                    {e.description && <span className="block text-xs text-muted-foreground whitespace-pre-wrap break-words mt-1">{e.description}</span>}
                  </button>
                  {(e.catId || e.kittenId || e.litterId) && (
                    <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground mt-1">
                      {e.catId && <Link to={`/cats/${e.catId}`} className={linkClass}>{names.cat(e.catId)}</Link>}
                      {e.kittenId && e.litterId && <Link to={`/litters/${e.litterId}/kittens`} className={linkClass}>{names.kitten(e.kittenId)}</Link>}
                      {e.litterId && <Link to={`/litters/${e.litterId}`} className={linkClass}>{names.litter(e.litterId)}</Link>}
                    </p>
                  )}
                  {e.category === LEGACY_TRAVEL_CATEGORY && (
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span className="text-xs text-muted-foreground">Flytt til:</span>
                      {(['reise', 'utstilling'] as const).map((category) => (
                        <Button key={category} variant="outline" size="sm" disabled={updateEntry.isPending} aria-label={`Flytt ${e.title} til ${category}`} onClick={() => updateEntry.mutate({ id: e.id, category })}>
                          {capitalize(category)}
                        </Button>
                      ))}
                    </div>
                  )}
                  <ReceiptThumbs images={e.receiptImages} />
                </div>
                <span className={cn('text-sm tabular-nums whitespace-nowrap', e.direction === 'income' ? 'text-emerald-700' : 'text-rose-700')}>
                  {e.direction === 'income' ? '+' : '-'}{formatKr(e.amount)}
                </span>
                <div className="flex flex-col sm:flex-row items-center shrink-0">
                  <Button variant="ghost" size="icon" className="h-10 w-10" aria-label={`Rediger ${e.title}`} onClick={() => onEdit(e)}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteEntry.mutate(e.id)} aria-label={`Slett ${e.title}`}><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {entries.length > visibleCount && (
          <Button variant="outline" className="mt-3 w-full" onClick={() => setVisibleCount((count) => count + 100)}>
            Vis flere poster ({entries.length - visibleCount} igjen)
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
