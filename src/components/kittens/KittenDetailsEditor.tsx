import { RetentionCancelled } from '@/lib/retainedKittenDecision';
import { useFosterAccess } from '@/hooks/useFosterAccess';
import { PrivacyHint } from '@/components/PrivacyHint';
import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DbKitten, useUpdateKitten } from '@/hooks/useKittens';
import { KittenBuyerPicker } from './KittenBuyerPicker';
import { ColorCodeSelect } from './ColorCodeSelect';
import { canKeepKitten } from '@/lib/kittenStatus';
import { announceKittenSave } from '@/lib/keptKitten';
import { KITTEN_STATUS_CHOICES, CHOICE_LABEL, KittenStatusChoice, statusChoice, statusChoicePayload } from '@/lib/kittenStatusChoice';

const formOf = (k: DbKitten) => ({
  name: k.name ?? '',
  gender: (k.gender ?? '') as '' | 'male' | 'female',
  color: k.color ?? '',
  colorCode: k.color_code ?? null,
  birthWeight: k.birth_weight != null ? String(k.birth_weight) : '',
  emsCode: k.ems_code ?? '',
  status: statusChoice(k),
  reservedBy: k.reserved_by ?? '',
  notes: k.notes ?? '',
});

/** Edits one kitten's name, sex, colour code, birth weight, coat colour, status, buyer and notes. */
export function KittenDetailsEditor({ kitten }: { kitten: DbKitten }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(() => formOf(kitten));
  const update = useUpdateKitten();
  const { isFoster } = useFosterAccess();
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const canKeep = canKeepKitten(form.name, form.gender);

  const save = () => {
    if (form.status === 'keeping' && !canKeep) {
      toast.error('Legg inn navn og kjønn før du velger «Beholder selv».');
      return;
    }
    update.mutate(
      {
        id: kitten.id,
        litterId: kitten.litter_id,
        name: form.name.trim(),
        gender: form.gender || null,
        color: form.color.trim(),
        colorCode: form.colorCode,
        birthWeight: form.birthWeight === '' ? null : parseInt(form.birthWeight),
        emsCode: form.emsCode.trim(),
        ...statusChoicePayload(form.status, kitten.status),
        ...(isFoster ? {} : { reservedBy: form.reservedBy.trim() }),
        notes: form.notes.trim(),
      },
      {
        onSuccess: ({ catId }) => { announceKittenSave(catId, 'Kattungen er lagret', isFoster); setOpen(false); },
        onError: error => { if(!(error instanceof RetentionCancelled))toast.error('Kunne ikke lagre. Prøv igjen.'); },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (next) setForm(formOf(kitten)); setOpen(next); }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="min-h-11"><Pencil className="mr-1 h-4 w-4" />Rediger</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Rediger kattunge</DialogTitle></DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="kitten-name">Navn</Label>
            <Input id="kitten-name" value={form.name} onChange={(e) => set({ name: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kitten-gender">Kjønn</Label>
            <Select value={form.gender || 'unknown'} onValueChange={(v) => set({ gender: v === 'unknown' ? '' : (v as 'male' | 'female') })}>
              <SelectTrigger id="kitten-gender"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="unknown">Ukjent</SelectItem>
                <SelectItem value="female">♀ Hunn</SelectItem>
                <SelectItem value="male">♂ Hann</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="kitten-status">Status</Label>
            <Select value={form.status} onValueChange={(v) => set({ status: v as KittenStatusChoice })}>
              <SelectTrigger id="kitten-status"><SelectValue /></SelectTrigger>
              <SelectContent>
                {KITTEN_STATUS_CHOICES.map((s) => (
                  <SelectItem key={s} value={s} disabled={s === 'keeping' && !canKeep}>{CHOICE_LABEL[s]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {form.status === 'keeping' && !isFoster && (
            <p className="text-xs text-muted-foreground sm:col-span-2">Vi kontrollerer først om kattungen finnes blant dine egne katter. Du bekrefter eventuell sammenkobling.</p>
          )}
          <div className="space-y-2">
            <Label htmlFor="kitten-color-code">Fargekode</Label>
            <ColorCodeSelect id="kitten-color-code" value={form.colorCode} onChange={(colorCode) => set({ colorCode })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kitten-birth-weight">Fødselsvekt (gram)</Label>
            <Input id="kitten-birth-weight" type="number" inputMode="numeric" value={form.birthWeight} onChange={(e) => set({ birthWeight: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kitten-color">Pelsfarge</Label>
            <Input id="kitten-color" value={form.color} onChange={(e) => set({ color: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kitten-ems">EMS-kode</Label>
            <Input id="kitten-ems" value={form.emsCode} onChange={(e) => set({ emsCode: e.target.value })} placeholder="F.eks. NEM a 09" />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <KittenBuyerPicker value={form.reservedBy} onChange={(reservedBy) => set({ reservedBy })} />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="kitten-notes">Notater</Label>
            <Textarea id="kitten-notes" rows={3} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
            <PrivacyHint shared />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Avbryt</Button>
          <Button onClick={save} disabled={update.isPending}>{update.isPending ? 'Lagrer…' : 'Lagre'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
