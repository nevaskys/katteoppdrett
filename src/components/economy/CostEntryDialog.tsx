import { useRef, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PrivacyHint } from '@/components/PrivacyHint';
import { ReceiptPicker } from './ReceiptPicker';
import { useCats } from '@/hooks/useCats';
import { useLittersGrouped } from '@/hooks/useLittersNew';
import { useKittenNamesByLitters } from '@/hooks/useKittens';
import { CatSearchSelect } from './CatSearchSelect';
import { litterDate, newestFirst, norwegianDate } from '@/lib/economy';
import { COST_CATEGORIES, LEGACY_TRAVEL_CATEGORY, useAddCostEntry, useUpdateCostEntry, type CostEntry } from '@/hooks/useCostEntries';
import { parseCostAmount } from '@/lib/costEntry';

export interface CostEntryPreset {
  title?: string; amount?: string; date?: string; direction?: 'expense' | 'income'; category?: string;
  litterId?: string; catId?: string; kittenId?: string; relatedTo?: string; insurancePolicyId?: string;
}

/** `preset` prefills a new entry, for example a premium from an insurance; everything stays editable. */
export function CostEntryDialog({ entry, litterId = '', preset, onClose }: { entry?: CostEntry; litterId?: string; preset?: CostEntryPreset; onClose: () => void }) {
  const { data: cats = [] } = useCats();
  const { data: grouped } = useLittersGrouped();
  const add = useAddCostEntry();
  const update = useUpdateCostEntry();
  const pending = add.isPending || update.isPending;
  const [error, setError] = useState('');
  const [receipts, setReceipts] = useState(entry?.receiptImages ?? []);
  const [form, setForm] = useState({
    title: entry?.title ?? preset?.title ?? '', amount: entry ? String(entry.amount).replace('.', ',') : preset?.amount ?? '',
    date: entry?.date ?? preset?.date ?? '', direction: entry?.direction ?? preset?.direction ?? 'expense',
    category: entry?.category ?? preset?.category ?? 'annet', description: entry?.description ?? '',
    litterId: entry?.litterId ?? preset?.litterId ?? litterId, catId: entry?.catId ?? preset?.catId ?? '',
    relatedTo: entry?.relatedTo ?? preset?.relatedTo ?? '',
    kittenId: entry?.kittenId ?? preset?.kittenId ?? '',
  });
  const { data: kittensByLitter = {} } = useKittenNamesByLitters(form.litterId ? [form.litterId] : []);
  const kittens = kittensByLitter[form.litterId] ?? [];
  const litters = newestFirst(grouped?.all ?? [], (l) => litterDate(l), (l) => l.name);
  const categories = [
    ...COST_CATEGORIES.filter((c) => form.direction === 'income' || c !== 'inntekt'),
    ...(entry?.category === LEGACY_TRAVEL_CATEGORY ? [LEGACY_TRAVEL_CATEGORY] : []),
  ];
  const titleRef = useRef<HTMLInputElement>(null);
  const [saved, setSaved] = useState(0);
  const submit = async (addAnother = false) => {
    const amount = parseCostAmount(form.amount);
    if (!form.title.trim() || amount === null) {
      setError('Skriv hva posten gjelder og et beløp større enn 0 (maks to desimaler).');
      return;
    }
    const input = {
      title: form.title.trim(), amount, date: form.date || null, direction: form.direction,
      category: form.direction === 'income' ? 'inntekt' : form.category,
      description: form.description.trim() || null, litterId: form.litterId || null,
      catId: form.catId || null, relatedTo: form.relatedTo.trim() || null, receiptImages: receipts,
      kittenId: form.litterId ? form.kittenId || null : null,
    };
    setError('');
    try {
      if (entry) await update.mutateAsync({ id: entry.id, ...input });
      else await add.mutateAsync({ ...input, insurancePolicyId: preset?.insurancePolicyId ?? null });
      if (!addAnother) { onClose(); return; }
      // Keep date, type and links for the next payment; clear what belongs to the one just saved.
      setForm({ ...form, title: '', amount: '', description: '', relatedTo: '', kittenId: '' });
      setReceipts([]);
      setSaved((n) => n + 1);
      titleRef.current?.focus();
    } catch {
      setError('Kunne ikke lagre. Opplysningene står her fortsatt, så du kan prøve igjen.');
    }
  };
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !pending) onClose(); }}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{entry ? 'Rediger økonomipost' : 'Legg til en post'}</DialogTitle><DialogDescription>Beløp, tilknytning og notat kan endres senere.</DialogDescription></DialogHeader>
        <div className="space-y-3">
          <div><Label htmlFor="ce-title">Hva</Label><Input id="ce-title" ref={titleRef} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="F.eks. vaksine eller fôr" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label htmlFor="ce-amount">Beløp (kr)</Label><Input id="ce-amount" inputMode="decimal" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} /></div>
            <div><Label htmlFor="ce-date">Dato</Label><Input id="ce-date" type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label htmlFor="ce-direction">Retning</Label><Select value={form.direction} onValueChange={v => setForm({ ...form, direction: v as 'expense' | 'income' })}><SelectTrigger id="ce-direction"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="expense">Utgift</SelectItem><SelectItem value="income">Inntekt</SelectItem></SelectContent></Select></div>
            <div><Label htmlFor="ce-category">Kategori</Label><Select value={form.direction === 'income' ? 'inntekt' : form.category} disabled={form.direction === 'income'} onValueChange={v => setForm({ ...form, category: v })}><SelectTrigger id="ce-category"><SelectValue /></SelectTrigger><SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
          </div>
          <div><Label htmlFor="ce-cat">Knytt til katt</Label><CatSearchSelect id="ce-cat" cats={cats} value={form.catId} onChange={catId => setForm({ ...form, catId })} /></div>
          <div><Label htmlFor="ce-litter">Knytt til kull</Label><Select value={form.litterId || 'none'} onValueChange={v => { const litterId = v === 'none' ? '' : v; if (v && litterId !== form.litterId) setForm({ ...form, litterId, kittenId: '' }); }}><SelectTrigger id="ce-litter"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Ikke knyttet</SelectItem>{litters.map(l => <SelectItem key={l.id} value={l.id}>{l.name}{litterDate(l) ? ` · ${norwegianDate(litterDate(l)!)}` : ''}</SelectItem>)}</SelectContent></Select></div>
          {form.litterId && <div><Label htmlFor="ce-kitten">Knytt til kattunge</Label><Select value={form.kittenId || 'none'} onValueChange={v => { if (v) setForm({ ...form, kittenId: v === 'none' ? '' : v }); }}><SelectTrigger id="ce-kitten"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Hele kullet / ikke knyttet</SelectItem>{kittens.map((k, i) => <SelectItem key={k.id} value={k.id}>{k.name || `Kattunge ${i + 1}`}</SelectItem>)}</SelectContent></Select></div>}
          <div><Label htmlFor="ce-related">Annen tilknytning</Label><Input id="ce-related" value={form.relatedTo} onChange={e => setForm({ ...form, relatedTo: e.target.value })} placeholder="F.eks. utstilling, avtale eller utstyr" /></div>
          <div><Label>Kvittering</Label><ReceiptPicker images={receipts} onChange={setReceipts} /></div>
          <div><Label htmlFor="ce-desc">Kort notat</Label><Textarea id="ce-desc" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
          <PrivacyHint />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {saved > 0 && <p role="status" className="text-sm text-muted-foreground">{saved} {saved === 1 ? 'post' : 'poster'} lagret. Fyll inn neste, eller lukk vinduet.</p>}
          <Button onClick={() => submit()} disabled={pending} className="w-full">{pending ? 'Lagrer…' : 'Lagre'}</Button>
          {!entry && !preset && <Button variant="outline" onClick={() => submit(true)} disabled={pending} className="w-full">Lagre og legg til en til</Button>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
