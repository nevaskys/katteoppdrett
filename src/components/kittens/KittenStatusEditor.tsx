import { RetentionCancelled } from '@/lib/retainedKittenDecision';
import { useFosterAccess } from '@/hooks/useFosterAccess';
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { DbKitten, useUpdateKitten } from '@/hooks/useKittens';
import { canKeepKitten } from '@/lib/kittenStatus';
import { announceKittenSave } from '@/lib/keptKitten';
import { KITTEN_STATUS_CHOICES, CHOICE_LABEL, CHOICE_CLASS, KittenStatusChoice, statusChoice, statusChoicePayload } from '@/lib/kittenStatusChoice';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { KittenBuyerPicker } from './KittenBuyerPicker';
import { Textarea } from '@/components/ui/textarea';
import { PrivacyHint } from '@/components/PrivacyHint';

export type StatusKitten = Pick<DbKitten, 'id' | 'litter_id' | 'name' | 'gender' | 'status' | 'reserved_by' | 'complication_type' | 'complication_notes'>;

export function KittenStatusEditor({ kitten }: { kitten: StatusKitten }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(statusChoice(kitten));
  const [description, setDescription] = useState(kitten.complication_notes ?? '');
  const [buyer, setBuyer] = useState(kitten.reserved_by ?? '');
  const update = useUpdateKitten();
  const { isFoster } = useFosterAccess();
  const current = statusChoice(kitten);
  const canKeep = canKeepKitten(kitten.name, kitten.gender);
  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (update.isPending) return;
      if (next) { setStatus(current); setBuyer(kitten.reserved_by ?? ''); setDescription(kitten.complication_notes ?? ''); }
      setOpen(next);
    }}>
      <DialogTrigger asChild><Button variant="ghost" size="sm" className={`min-h-11 gap-1 text-xs ${CHOICE_CLASS[current]}`} aria-label={`Endre status: ${CHOICE_LABEL[current]}`}>{CHOICE_LABEL[current]}<ChevronDown className="h-3 w-3" /></Button></DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
        <DialogHeader><DialogTitle>{isFoster ? 'Status' : 'Status og interessert person'}</DialogTitle><DialogDescription>Velg status, komplikasjon eller død i samme meny.{isFoster ? '' : ' Du kan også velge interessert person eller kjøper.'}</DialogDescription></DialogHeader>
        <form className="space-y-4" onSubmit={(e) => {
          e.preventDefault();
          if (status === 'keeping' && !canKeep) { toast.error('Legg inn navn og kjønn før du velger «Beholder selv».'); return; }
          update.mutate({ id: kitten.id, litterId: kitten.litter_id, ...statusChoicePayload(status, kitten.status), complicationNotes: description, ...(isFoster ? {} : { reservedBy: buyer.trim() }) }, {
            onSuccess: ({ catId }) => { setOpen(false); announceKittenSave(catId, isFoster ? 'Status er lagret' : 'Status og interessert person er lagret', isFoster); },
            onError: error => { if(!(error instanceof RetentionCancelled))toast.error('Kunne ikke lagre. Prøv igjen.'); },
          });
        }}>
          <div className="space-y-2"><Label htmlFor={`kitten-status-${kitten.id}`}>Status</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as KittenStatusChoice)}>
              <SelectTrigger id={`kitten-status-${kitten.id}`}><SelectValue /></SelectTrigger>
              <SelectContent>{KITTEN_STATUS_CHOICES.map((s) => <SelectItem key={s} value={s} disabled={s === 'keeping' && !canKeep}>{CHOICE_LABEL[s]}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {(status === 'deceased' || status === 'stillborn' || status === 'complications' || description) && <div className="space-y-2"><Label htmlFor="status-complication-description">Beskrivelse av komplikasjon / død</Label><Textarea id="status-complication-description" rows={3} maxLength={4000} value={description} onChange={(e) => setDescription(e.target.value)} /><PrivacyHint shared /></div>}
          <KittenBuyerPicker value={buyer} onChange={setBuyer} />
          <DialogFooter><Button type="button" variant="outline" disabled={update.isPending} onClick={() => setOpen(false)}>Avbryt</Button><Button type="submit" disabled={update.isPending}>{update.isPending ? 'Lagrer…' : 'Lagre'}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}