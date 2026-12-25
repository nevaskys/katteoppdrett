import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Wallet, ArrowRight, Camera, Pencil } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useCostEntries, formatKr, type CostEntry } from '@/hooks/useCostEntries';
import { ReceiptThumbs } from '@/components/economy/ReceiptPicker';
import { CostEntryDialog } from '@/components/economy/CostEntryDialog';
import { sumEntries } from '@/lib/economy';
import { cn } from '@/lib/utils';

interface Props {
  litterId: string;
  litterName: string;
}

export function LitterCosts({ litterId }: Props) {
  const { data: entries = [] } = useCostEntries();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CostEntry | undefined>();
  const mine = entries.filter((e) => e.litterId === litterId);

  const { ut, inn, diff, unpaidIn, unpaidOut } = sumEntries(mine);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-primary" />
            Økonomi
          </span>
          <span className="flex items-center gap-3">
            <Button size="sm" variant="outline" onClick={() => { setEditing(undefined); setOpen(true); }}>
              <Camera className="h-4 w-4 mr-1" /> Kvittering
            </Button>
            <Link
              to="/economy"
              className="text-xs font-normal text-muted-foreground hover:text-foreground flex items-center gap-1"
            >
              All økonomi <ArrowRight className="h-3 w-3" />
            </Link>
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {mine.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ingen utgifter registrert på dette kullet ennå.</p>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2 text-center">
              {([
                ['Utgifter', ut, 'text-rose-700', '&direction=expense'],
                ['Inntekter', inn, 'text-emerald-700', '&direction=income'],
                ['Til overs', diff, diff >= 0 ? 'text-emerald-700' : 'text-rose-700', ''],
              ] as const).map(([label, sum, tone, query]) => (
                <Link key={label} to={`/economy?view=poster&litter=${litterId}${query}`} aria-label={`Vis poster for ${label.toLowerCase()}: ${formatKr(sum)}`} className="rounded-lg bg-muted/60 p-2 hover:bg-accent">
                  <p className="text-[11px] text-muted-foreground">{label}</p>
                  <p className={cn('text-sm font-semibold', tone)}>{formatKr(sum)}</p>
                </Link>
              ))}
            </div>
            {(unpaidIn > 0 || unpaidOut > 0) && (
              <Link to={`/economy?view=poster&litter=${litterId}&unpaid=1`} className="block text-xs text-muted-foreground underline underline-offset-2">
                Ikke betalt: å betale {formatKr(unpaidOut)} · å få inn {formatKr(unpaidIn)}
              </Link>
            )}
            <div className="divide-y">
              {mine.map((e) => (
                <div key={e.id} className="flex items-start justify-between gap-2 py-1.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate">
                      {e.title}
                      <span className="text-xs text-muted-foreground"> · {e.category}{e.isUnpaid ? ' · ikke betalt' : ''}</span>
                    </p>
                    {e.relatedTo && <p className="text-xs text-muted-foreground">{e.relatedTo}</p>}
                    {e.description && <p className="text-xs text-muted-foreground whitespace-pre-wrap break-words">{e.description}</p>}
                    <ReceiptThumbs images={e.receiptImages} />
                  </div>
                  <span
                    className={cn(
                      'tabular-nums whitespace-nowrap',
                      e.direction === 'income' ? 'text-emerald-700' : 'text-rose-700',
                    )}
                  >
                    {e.direction === 'income' ? '+' : '-'}
                    {formatKr(e.amount)}
                  </span>
                  <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0" aria-label={`Rediger ${e.title}`} onClick={() => { setEditing(e); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>

      {open && <CostEntryDialog entry={editing} litterId={litterId} onClose={() => setOpen(false)} />}
    </Card>
  );
}
