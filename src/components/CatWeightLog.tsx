import { useState } from 'react';
import { format } from 'date-fns';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Scale, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { catWeightPayload } from '@/lib/catWeight';

interface EntryForm { id?: string; date: string; weight: string; notes: string }

export function CatWeightLog({ catId }: { catId: string }) {
  const qc = useQueryClient();
  const key = ['cat-weight-entries', catId];
  const [form, setForm] = useState<EntryForm | null>(null);
  const { data: rows = [], isLoading, isError, refetch } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from('cat_weight_entries')
        .select('id, entry_date, weight_kg, notes').eq('cat_id', catId)
        .order('entry_date', { ascending: false }).order('created_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const save = useMutation({
    mutationFn: async (f: EntryForm) => {
      const payload = catWeightPayload(f.date, f.weight, f.notes);
      if (f.id) {
        const { error } = await supabase.from('cat_weight_entries').update(payload).eq('id', f.id).eq('cat_id', catId);
        if (error) throw error;
      } else {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Du må være logget inn.');
        const { error } = await supabase.from('cat_weight_entries').insert({ ...payload, cat_id: catId, user_id: user.id });
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); setForm(null); toast.success('Vekt og notat lagret'); },
    onError: () => toast.error('Kunne ikke lagre registreringen. Prøv igjen.'),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('cat_weight_entries').delete().eq('id', id).eq('cat_id', catId);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success('Registrering slettet'); },
    onError: () => toast.error('Kunne ikke slette registreringen.'),
  });
  const latestWeight = rows.find((r) => r.weight_kg !== null);
  const kgLabel = (kg: number) => `${kg.toLocaleString('nb-NO', { maximumFractionDigits: 3 })} kg`;

  return (
    <section className="border-t border-border pt-6" aria-label="Vekt og notater">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-lg font-semibold flex items-center gap-2"><Scale className="h-5 w-5 text-muted-foreground" />Vekt og notater</h2>
        <Button variant="outline" size="sm" className="min-h-11" onClick={() => setForm({ date: format(new Date(), 'yyyy-MM-dd'), weight: '', notes: '' })}>
          <Plus className="h-4 w-4 mr-1" />Ny registrering
        </Button>
      </div>
      {isLoading ? <p className="text-sm text-muted-foreground">Henter registreringer…</p> : isError ? (
        <div className="flex items-center gap-2"><p className="text-sm text-destructive">Kunne ikke hente vektloggen.</p><Button variant="outline" onClick={() => refetch()}>Prøv igjen</Button></div>
      ) : rows.length === 0 ? <p className="text-sm text-muted-foreground">Ingen vekt eller notater registrert.</p> : (
        <>
          {latestWeight?.weight_kg != null && <p className="mb-3 text-sm text-muted-foreground">Siste vekt: <strong className="text-foreground">{kgLabel(latestWeight.weight_kg)}</strong></p>}
          <ul className="divide-y divide-border">
            {rows.map((r) => (
              <li key={r.id} className="flex items-start gap-1 py-3">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <time className="text-sm text-muted-foreground" dateTime={r.entry_date}>{format(new Date(`${r.entry_date}T12:00:00`), 'dd.MM.yyyy')}</time>
                    {r.weight_kg !== null && <span className="font-semibold">{kgLabel(r.weight_kg)}</span>}
                  </div>
                  {r.notes && <p className="text-sm whitespace-pre-wrap break-words mt-1">{r.notes}</p>}
                </div>
                <Button variant="ghost" size="icon" className="shrink-0 h-11 w-11" title="Rediger registrering" aria-label="Rediger vekt og notat" onClick={() => setForm({ id: r.id, date: r.entry_date, weight: r.weight_kg?.toString().replace('.', ',') ?? '', notes: r.notes ?? '' })}><Pencil className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" className="shrink-0 h-11 w-11" title="Slett registrering" aria-label="Slett vekt og notat" disabled={remove.isPending} onClick={() => { if (window.confirm('Slette denne registreringen?')) remove.mutate(r.id); }}><Trash2 className="h-4 w-4" /></Button>
              </li>
            ))}
          </ul>
        </>
      )}
      <Dialog open={form !== null} onOpenChange={(open) => { if (!open && !save.isPending) setForm(null); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{form?.id ? 'Rediger vekt og notat' : 'Ny vekt og notat'}</DialogTitle></DialogHeader>
          {form && <form className="space-y-4" onSubmit={(e) => {
            e.preventDefault();
            try { catWeightPayload(form.date, form.weight, form.notes); } catch (error) { toast.error(error instanceof Error ? error.message : 'Kontroller feltene.'); return; }
            save.mutate(form);
          }}>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label htmlFor="cat-weight-date">Dato</Label><Input id="cat-weight-date" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
              <div className="space-y-1"><Label htmlFor="cat-weight-value">Vekt (kg)</Label><Input id="cat-weight-value" inputMode="decimal" placeholder="f.eks. 5,25" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} /></div>
            </div>
            <div className="space-y-1"><Label htmlFor="cat-weight-notes">Notater</Label><Textarea id="cat-weight-notes" rows={4} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            <DialogFooter><Button type="button" variant="outline" disabled={save.isPending} onClick={() => setForm(null)}>Avbryt</Button><Button type="submit" disabled={save.isPending}>{save.isPending ? 'Lagrer…' : 'Lagre'}</Button></DialogFooter>
          </form>}
        </DialogContent>
      </Dialog>
    </section>
  );
}