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
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface NoteForm { id?: string; date: string; note: string }

/** Dated notes for one kitten: who showed interest, when it started eating, and so on. */
export function KittenNotesLog({ kittenId }: { kittenId: string }) {
  const qc = useQueryClient();
  const key = ['kitten-notes', kittenId];
  const [form, setForm] = useState<NoteForm | null>(null);
  const { data: rows = [], isLoading, isError, refetch } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from('kitten_notes')
        .select('id, note_date, note').eq('kitten_id', kittenId)
        .order('note_date', { ascending: false }).order('created_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const save = useMutation({
    mutationFn: async (f: NoteForm) => {
      const payload = { note_date: f.date, note: f.note.trim() };
      const { error } = f.id
        ? await supabase.from('kitten_notes').update(payload).eq('id', f.id).eq('kitten_id', kittenId)
        : await supabase.from('kitten_notes').insert({ ...payload, kitten_id: kittenId });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); setForm(null); toast.success('Notatet er lagret'); },
    onError: () => toast.error('Kunne ikke lagre notatet. Prøv igjen.'),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('kitten_notes').delete().eq('id', id).eq('kitten_id', kittenId);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success('Notatet er slettet'); },
    onError: () => toast.error('Kunne ikke slette notatet.'),
  });

  return (
    <section className="rounded-lg border bg-card p-4 sm:p-6" aria-label="Notater">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Notater</h2>
        <Button variant="outline" size="sm" className="min-h-11" onClick={() => setForm({ date: format(new Date(), 'yyyy-MM-dd'), note: '' })}>
          <Plus className="mr-1 h-4 w-4" />Nytt notat
        </Button>
      </div>
      {isLoading ? <p role="status" className="text-sm text-muted-foreground">Henter notater…</p> : isError ? (
        <div className="flex flex-wrap items-center gap-2"><p className="text-sm text-destructive">Kunne ikke hente notatene.</p><Button variant="outline" onClick={() => refetch()}>Prøv igjen</Button></div>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Ingen notater ennå. Skriv for eksempel hvem som har meldt interesse, eller når kattungen begynte å spise.</p>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((r) => (
            <li key={r.id} className="flex items-start gap-1 py-3">
              <div className="min-w-0 flex-1">
                <time className="text-sm text-muted-foreground" dateTime={r.note_date}>{format(new Date(`${r.note_date}T12:00:00`), 'dd.MM.yyyy')}</time>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm">{r.note}</p>
              </div>
              <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0" aria-label="Rediger notat" onClick={() => setForm({ id: r.id, date: r.note_date, note: r.note })}><Pencil className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0" aria-label="Slett notat" disabled={remove.isPending} onClick={() => { if (window.confirm('Slette dette notatet?')) remove.mutate(r.id); }}><Trash2 className="h-4 w-4" /></Button>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={form !== null} onOpenChange={(open) => { if (!open && !save.isPending) setForm(null); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{form?.id ? 'Rediger notat' : 'Nytt notat'}</DialogTitle></DialogHeader>
          {form && (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (form.note.trim()) save.mutate(form); }}>
              <div className="space-y-1"><Label htmlFor="kitten-note-date">Dato</Label><Input id="kitten-note-date" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
              <div className="space-y-1"><Label htmlFor="kitten-note-text">Notat</Label><Textarea id="kitten-note-text" rows={5} required maxLength={4000} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
              <PrivacyHint />
              <DialogFooter><Button type="button" variant="outline" disabled={save.isPending} onClick={() => setForm(null)}>Avbryt</Button><Button type="submit" disabled={save.isPending}>{save.isPending ? 'Lagrer…' : 'Lagre'}</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
