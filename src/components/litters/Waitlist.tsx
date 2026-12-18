import { useState } from 'react';
import { format } from 'date-fns';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PrivacyHint } from '@/components/PrivacyHint';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface EntryForm { id?: string; name: string; contact: string; wishes: string; date: string; litterId: string }

const NO_LITTER = 'none';

const KEY = ['waitlist'];

/** The breeder's waiting list: people who want a kitten, in the order they signed up. */
export function Waitlist({ litters }: { litters: { id: string; name: string }[] }) {
  const qc = useQueryClient();
  const [form, setForm] = useState<EntryForm | null>(null);
  const { data: rows = [], isLoading, isError, refetch } = useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from('waitlist_entries')
        .select('id, name, contact, wishes, joined_date, litter_id')
        .order('joined_date', { ascending: true }).order('created_at', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
  const save = useMutation({
    mutationFn: async (f: EntryForm) => {
      const payload = { name: f.name.trim(), contact: f.contact.trim() || null, wishes: f.wishes.trim() || null, joined_date: f.date, litter_id: f.litterId === NO_LITTER ? null : f.litterId };
      const { error } = f.id
        ? await supabase.from('waitlist_entries').update(payload).eq('id', f.id)
        : await supabase.from('waitlist_entries').insert(payload);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEY }); setForm(null); toast.success('Interesselisten er oppdatert'); },
    onError: () => toast.error('Kunne ikke lagre. Prøv igjen.'),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('waitlist_entries').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEY }); toast.success('Fjernet fra interesselisten'); },
    onError: () => toast.error('Kunne ikke fjerne personen.'),
  });

  const litterName = (id: string) => litters.find((l) => l.id === id)?.name;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Personer som venter på kattunge, i den rekkefølgen de meldte seg.</p>
        <Button variant="outline" className="min-h-11" onClick={() => setForm({ name: '', contact: '', wishes: '', date: format(new Date(), 'yyyy-MM-dd'), litterId: NO_LITTER })}>
          <Plus className="mr-1 h-4 w-4" />Legg til person
        </Button>
      </div>
      {isLoading ? <p role="status">Henter interesselisten …</p> : isError ? (
        <div className="flex flex-wrap items-center gap-2"><p className="text-destructive">Kunne ikke hente interesselisten.</p><Button variant="outline" onClick={() => refetch()}>Prøv igjen</Button></div>
      ) : rows.length === 0 ? <p>Ingen på interesselisten ennå.</p> : (
        <ol className="divide-y divide-border">
          {rows.map((r, i) => (
            <li key={r.id} className="flex items-start gap-2 py-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-medium text-accent-foreground">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="break-words font-medium">{r.name}</p>
                {r.contact && <p className="break-words text-sm text-muted-foreground">{r.contact}</p>}
                {r.wishes && <p className="mt-1 whitespace-pre-wrap break-words text-sm">{r.wishes}</p>}
                <p className="mt-1 text-xs text-muted-foreground">
                  Meldt {format(new Date(`${r.joined_date}T12:00:00`), 'dd.MM.yyyy')}
                  {r.litter_id && litterName(r.litter_id) ? ` · Venter på kull ${litterName(r.litter_id)}` : ''}
                </p>
              </div>
              <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0" aria-label={`Rediger ${r.name}`} onClick={() => setForm({ id: r.id, name: r.name, contact: r.contact ?? '', wishes: r.wishes ?? '', date: r.joined_date, litterId: r.litter_id ?? NO_LITTER })}><Pencil className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0" aria-label={`Fjern ${r.name}`} disabled={remove.isPending} onClick={() => { if (window.confirm(`Fjerne ${r.name} fra interesselisten?`)) remove.mutate(r.id); }}><Trash2 className="h-4 w-4" /></Button>
            </li>
          ))}
        </ol>
      )}
      <Dialog open={form !== null} onOpenChange={(open) => { if (!open && !save.isPending) setForm(null); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{form?.id ? 'Rediger person' : 'Legg til på interesselisten'}</DialogTitle></DialogHeader>
          {form && (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (form.name.trim()) save.mutate(form); }}>
              <div className="space-y-1"><Label htmlFor="waitlist-name">Navn</Label><Input id="waitlist-name" required maxLength={200} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="space-y-1"><Label htmlFor="waitlist-contact">Kontaktinfo (valgfritt)</Label><Input id="waitlist-contact" maxLength={200} placeholder="Telefon eller e-post" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} /></div>
              <div className="space-y-1"><Label htmlFor="waitlist-wishes">Ønsker og notater (valgfritt)</Label><Textarea id="waitlist-wishes" rows={4} maxLength={2000} placeholder="F.eks. hunn, til avl eller kos" value={form.wishes} onChange={(e) => setForm({ ...form, wishes: e.target.value })} /></div>
              <PrivacyHint />
              <div className="space-y-1">
                <Label htmlFor="waitlist-litter">Venter på kull (valgfritt)</Label>
                <Select value={form.litterId} onValueChange={(litterId) => setForm({ ...form, litterId })}>
                  <SelectTrigger id="waitlist-litter" className="min-h-11"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_LITTER}>Ikke bestemt</SelectItem>
                    {litters.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1"><Label htmlFor="waitlist-date">Meldte seg</Label><Input id="waitlist-date" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
              <DialogFooter><Button type="button" variant="outline" disabled={save.isPending} onClick={() => setForm(null)}>Avbryt</Button><Button type="submit" disabled={save.isPending}>{save.isPending ? 'Lagrer…' : 'Lagre'}</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
