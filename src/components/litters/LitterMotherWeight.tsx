import { useState } from 'react';
import { format } from 'date-fns';
import { Scale } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PrivacyHint } from '@/components/PrivacyHint';
import { MotherWeightLog } from './MotherWeightLog';
import { useUpdateLitterNew } from '@/hooks/useLittersNew';
import { Litter, MotherWeightEntry } from '@/types/litter';

export function LitterMotherWeight({ litter }: { litter: Litter }) {
  const [draft, setDraft] = useState<MotherWeightEntry[] | null>(null);
  const update = useUpdateLitterNew();
  const entries = [...(litter.motherWeightLog ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const latest = entries[0];

  return (
    <section className="bg-card border rounded-lg p-4 min-w-0" aria-label="Vekt på mor">
      <h2 className="text-lg font-semibold flex items-center gap-2"><Scale className="h-5 w-5 text-muted-foreground" />Vekt på mor</h2>
      <p className="text-sm text-muted-foreground mt-1">Følg vekten under drektighet og dieperioden.</p>
      {latest ? (
        <div className="my-3">
          <p className="text-2xl font-semibold">{latest.weight.toLocaleString('nb-NO')} g</p>
          <p className="text-sm text-muted-foreground">Siste veiing: {format(new Date(`${latest.date}T12:00:00`), 'dd.MM.yyyy')}</p>
          <p className="text-xs text-muted-foreground mt-1">{entries.length} {entries.length === 1 ? 'registrering' : 'registreringer'}</p>
        </div>
      ) : <p className="my-3 text-sm text-muted-foreground">Ingen vektregistreringer ennå</p>}
      <Button variant="outline" className="min-h-11" onClick={() => setDraft(entries)}>Registrer vekt på mor</Button>
      <Dialog open={draft !== null} onOpenChange={(open) => { if (!open && !update.isPending) setDraft(null); }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Vekt på mor</DialogTitle>
            <DialogDescription>Legg til veiinger med dato under drektighet og dieperioden. Trykk Lagre for å lagre vektloggen på dette kullet.</DialogDescription>
          </DialogHeader>
          {draft && <fieldset disabled={update.isPending} className="min-w-0"><MotherWeightLog entries={draft} onChange={setDraft} /></fieldset>}
          <PrivacyHint />
          <DialogFooter>
            <Button variant="outline" disabled={update.isPending} onClick={() => setDraft(null)}>Avbryt</Button>
            <Button disabled={update.isPending} onClick={() => {
              if (!draft) return;
              update.mutate({ id: litter.id, motherWeightLog: draft }, {
                onSuccess: () => { setDraft(null); toast.success('Vekt på mor lagret'); },
                onError: () => toast.error('Kunne ikke lagre vekt på mor. Prøv igjen.'),
              });
            }}>{update.isPending ? 'Lagrer…' : 'Lagre'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}