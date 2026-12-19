import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { DbKitten, useUpdateKitten } from '@/hooks/useKittens';
import { KITTEN_STATUSES, KITTEN_STATUS_LABEL, KITTEN_STATUS_CLASS, KittenStatus, canKeepKitten, kittenStatus } from '@/lib/kittenStatus';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { KittenBuyerPicker } from './KittenBuyerPicker';

export function KittenStatusEditor({ kitten }: { kitten: DbKitten }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(kittenStatus(kitten.status));
  const [buyer, setBuyer] = useState(kitten.reserved_by ?? '');
  const update = useUpdateKitten();
  const current = kittenStatus(kitten.status);
  const canKeep = canKeepKitten(kitten.name, kitten.gender);
  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (update.isPending) return;
      if (next) { setStatus(current); setBuyer(kitten.reserved_by ?? ''); }
      setOpen(next);
    }}>
      <DialogTrigger asChild><Button variant="ghost" size="sm" className={`gap-1 text-xs ${KITTEN_STATUS_CLASS[current]}`} aria-label={`Endre status: ${KITTEN_STATUS_LABEL[current]}`}>{KITTEN_STATUS_LABEL[current]}<ChevronDown className="h-3 w-3" /></Button></DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
        <DialogHeader><DialogTitle>Status og interessert person</DialogTitle><DialogDescription>Velg status og eventuelt hvem som er interessert i kattungen.</DialogDescription></DialogHeader>
        <form className="space-y-4" onSubmit={(e) => {
          e.preventDefault();
          if (status === 'keeping' && !canKeep) { toast.error('Legg inn navn og kjønn før du velger «Beholder selv».'); return; }
          update.mutate({ id: kitten.id, litterId: kitten.litter_id, status, reservedBy: buyer.trim() }, {
            onSuccess: () => { setOpen(false); toast.success('Status og interessert person er lagret'); },
            onError: () => toast.error('Kunne ikke lagre. Prøv igjen.'),
          });
        }}>
          <div className="space-y-2"><Label htmlFor="kitten-status">Status</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as KittenStatus)}>
              <SelectTrigger id="kitten-status"><SelectValue /></SelectTrigger>
              <SelectContent>{KITTEN_STATUSES.map((s) => <SelectItem key={s} value={s} disabled={s === 'keeping' && !canKeep}>{KITTEN_STATUS_LABEL[s]}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <KittenBuyerPicker value={buyer} onChange={setBuyer} />
          <DialogFooter><Button type="button" variant="outline" disabled={update.isPending} onClick={() => setOpen(false)}>Avbryt</Button><Button type="submit" disabled={update.isPending}>{update.isPending ? 'Lagrer…' : 'Lagre'}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}