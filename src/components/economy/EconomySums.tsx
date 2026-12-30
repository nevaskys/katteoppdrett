import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatKr } from '@/hooks/useCostEntries';
import { cn } from '@/lib/utils';

/** Marks that the list was opened from the overview, so «Tilbake» can return to it as it was. */
const FROM_OVERVIEW = { fromOverview: true };

/** A link to the entries behind a number; plain content when there is nothing that matches to open. */
export function Drill({ to, label, className, children }: { to: string | null; label: string; className?: string; children: React.ReactNode }) {
  if (!to) return <div className={className}>{children}</div>;
  return (
    <Link to={to} state={FROM_OVERVIEW} aria-label={label} className={cn('rounded-md hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', className)}>
      {children}
    </Link>
  );
}

export function SumCard({ title, amount, tone, to, className }: { title: string; amount: number; tone: 'in' | 'out'; to: string | null; className?: string }) {
  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardContent className="p-0">
        <Drill to={to} label={`Vis poster for ${title.toLowerCase()}: ${formatKr(amount)}`} className="block h-full p-3 sm:p-4">
          <span className="block text-xs text-muted-foreground">{title}</span>
          <span className={cn('block text-base sm:text-lg xl:text-2xl font-semibold whitespace-nowrap', tone === 'in' ? 'text-emerald-700' : 'text-rose-700')}>{formatKr(amount)}</span>
        </Drill>
      </CardContent>
    </Card>
  );
}

export interface SumRow {
  key: string;
  label: string;
  /** When set, the name opens this page instead of the entry list. */
  page?: string;
  ut: number;
  inn: number;
  all: string | null;
  expense: string | null;
  income: string | null;
}

/** Rows such as months, litters or cats: the name opens all their entries (or its own page), each amount only that side. */
export function SumRows({ title, rows }: { title: string; rows: SumRow[] }) {
  if (!rows.length) return null;
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-base">{title}</CardTitle></CardHeader>
      <CardContent>
        <ul className="divide-y">
          {rows.map((row) => (
            <li key={row.key} className="flex flex-wrap items-center justify-between gap-x-3 text-sm">
              {row.page ? (
                <Link to={row.page} aria-label={`Åpne ${row.label}`} className="flex flex-1 min-w-[8rem] items-center gap-1 rounded-md py-2.5 font-medium break-words hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {row.label}
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              ) : (
                <Drill to={row.all} label={`Vis alle poster for ${row.label}`} className="flex-1 min-w-[8rem] py-2.5 font-medium break-words">{row.label}</Drill>
              )}
              <span className="flex items-center gap-1 tabular-nums ml-auto">
                <Drill to={row.expense} label={`Vis utgifter for ${row.label}`} className="px-1.5 py-2.5 text-rose-700">-{formatKr(row.ut)}</Drill>
                <Drill to={row.income} label={`Vis inntekter for ${row.label}`} className="px-1.5 py-2.5 text-emerald-700">+{formatKr(row.inn)}</Drill>
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
