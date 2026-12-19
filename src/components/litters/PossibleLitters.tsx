import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MatingEstimateDates } from '@/components/CatMatingLog';
import { MATING_RESULT_LABEL, matingPartnerName, possibleLitterMatings, type MatingRow } from '@/lib/matingLog';
import { parseISO } from 'date-fns';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Waitlist } from '@/components/litters/Waitlist';

export function PossibleLitters({ cats, litters, actions }: { cats: { id: string; name: string; gender: string }[]; litters: { id: string; name: string }[]; actions?: ReactNode }) {
  const [panel, setPanel] = useState<'possible' | 'waitlist' | null>(null);
  const open = panel === 'possible';
  const toggle = (next: 'possible' | 'waitlist') => setPanel(panel === next ? null : next);
  const { data: rows = [], isLoading, isError } = useQuery({
    queryKey: ['cat-matings', 'possible-litters'],
    enabled: open,
    queryFn: async () => {
      const { data, error } = await supabase.from('mating_attempts')
        .select('id, cat_id, partner_cat_id, partner_name, mating_date, mating_date_to, result, notes, cat:cats!mating_attempts_cat_id_fkey(name), partner:cats!mating_attempts_partner_cat_id_fkey(name)')
        .order('mating_date', { ascending: false, nullsFirst: false });
      if (error) throw error;
      return (data ?? []) as unknown as MatingRow[];
    },
  });
  const attempts = possibleLitterMatings(rows, cats);
  return (
    <section aria-label="Kommende kull og interesseliste" className="stat-card">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-11" aria-expanded={open} aria-controls="possible-litters" onClick={() => toggle('possible')}>
          {open ? <ChevronDown className="mr-2 h-4 w-4" /> : <ChevronRight className="mr-2 h-4 w-4" />}
          Mulige kommende kull
        </Button>
        <Button variant="outline" className="min-h-11" aria-expanded={panel === 'waitlist'} aria-controls="waitlist" onClick={() => toggle('waitlist')}>
          {panel === 'waitlist' ? <ChevronDown className="mr-2 h-4 w-4" /> : <ChevronRight className="mr-2 h-4 w-4" />}
          Interesseliste
        </Button>
        {actions}
      </div>
      {open && <div id="possible-litters" className="mt-4 space-y-4">
        <p className="text-sm text-muted-foreground">Paringer med dine hunnkatter som avventer svar eller er registrert drektige. De er ikke registrerte kull og telles ikke som fødte kull. Oppdater resultatet i kattens paringslogg.</p>
        {isLoading ? <p role="status">Henter paringer …</p> : isError ? <p className="text-destructive">Kunne ikke hente paringene. Lukk og åpne oversikten for å prøve igjen.</p> : attempts.length === 0 ? <p>Ingen mulige kommende kull fra paringsloggen.</p> :
          <ul className="divide-y divide-border">
            {attempts.map(({ row, motherId }) => <li key={row.id} className="py-4">
              <div className="flex flex-wrap items-center gap-2">
                <Link to={`/cats/${motherId}`} className="font-medium text-primary underline break-words">{cats.find((cat) => cat.id === motherId)?.name}</Link>
                <span className="break-words">× {matingPartnerName(row, motherId) || 'Ukjent partner'}</span>
                <Badge variant={row.result === 'pregnant' ? 'default' : 'outline'}>{MATING_RESULT_LABEL[row.result]}</Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-1">{row.mating_date ? `Første paring: ${parseISO(row.mating_date).toLocaleDateString('nb-NO')}` : 'Paringsdato ikke registrert'}</p>
              {row.notes && <p className="text-sm whitespace-pre-wrap break-words mt-2">{row.notes}</p>}
              <MatingEstimateDates date={row.mating_date} result={row.result} />
              <Button asChild variant="outline" className="mt-3 min-h-11"><Link to={`/cats/${motherId}`}>Åpne paringsloggen</Link></Button>
            </li>)}
          </ul>}
      </div>}
      {panel === 'waitlist' && <div id="waitlist" className="mt-4"><Waitlist litters={litters} /></div>}
    </section>
  );
}