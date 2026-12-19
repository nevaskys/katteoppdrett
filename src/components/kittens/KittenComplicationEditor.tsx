import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PrivacyHint } from '@/components/PrivacyHint';
import { COMPLICATION_CONFIG, ComplicationType } from '@/components/litters/KittenComplicationTag';
import { DbKitten, useUpdateKittenComplication } from '@/hooks/useKittens';

export function KittenComplicationEditor({ kitten }: { kitten: DbKitten }) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<ComplicationType>(kitten.complication_type);
  const [description, setDescription] = useState(kitten.complication_notes ?? '');
  const save = useUpdateKittenComplication();
  const config = kitten.complication_type ? COMPLICATION_CONFIG[kitten.complication_type] : undefined;
  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (save.isPending) return;
      if (next) { setType(kitten.complication_type); setDescription(kitten.complication_notes ?? ''); }
      setOpen(next);
    }}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className={`gap-1 text-xs ${config?.color ?? 'text-muted-foreground'}`}>
          <AlertTriangle className="h-3 w-3" />{config?.label ?? 'Merk komplikasjon / død'}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Komplikasjon / død</DialogTitle>
          <DialogDescription>Velg merking og beskriv hva som skjedde med kattungen.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(e) => {
          e.preventDefault();
          save.mutate({ kittenId: kitten.id, complicationType: type, description }, {
            onSuccess: () => { setOpen(false); toast.success('Merkingen er lagret'); },
            onError: () => toast.error('Kunne ikke lagre merkingen. Prøv igjen.'),
          });
        }}>
          <div className="space-y-2">
            <Label htmlFor="complication-type">Merking</Label>
            <Select value={type ?? 'none'} onValueChange={(v) => setType(v === 'none' ? null : v as ComplicationType)}>
              <SelectTrigger id="complication-type"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Ingen merking</SelectItem>
                {Object.entries(COMPLICATION_CONFIG).map(([value, c]) => <SelectItem key={value} value={value}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="complication-description">Beskriv komplikasjonen</Label>
            <Textarea id="complication-description" rows={4} maxLength={4000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Hva skjedde med kattungen?" />
            <PrivacyHint />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={save.isPending} onClick={() => setOpen(false)}>Avbryt</Button>
            <Button type="submit" disabled={save.isPending}>{save.isPending ? 'Lagrer…' : 'Lagre'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}