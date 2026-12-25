import { useFosterAccess } from '@/hooks/useFosterAccess';
import { useEnteredBy } from '@/hooks/useFoster';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const categories = { note: 'Notat', deworming: 'Ormkur', vaccination: 'Vaksine', care: 'Annen oppfølging' };
type Category = keyof typeof categories;
const categoryOf = (value: string): Category => value in categories ? value as Category : 'note';
interface NoteForm { id?: string; date: string; note: string; category: Category }

/** Dated notes for one kitten: who showed interest, when it started eating, and so on. */
export function KittenNotesLog({ kittenId, compact = false }: { kittenId: string; compact?: boolean }) {
  const qc = useQueryClient();
  const key = ['kitten-notes', kittenId];
  const [form, setForm] = useState<NoteForm | null>(null);
  const { isFoster } = useFosterAccess();
  const enteredBy = useEnteredBy();
  const { data: rows = [], isLoading, isError, refetch } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from('kitten_notes')
        .select('id, note_date, note, category, created_by').eq('kitten_id', kittenId)
        .order('note_date', { ascending: false }).order('created_at', { ascending: false }).order('id', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const save = useMutation({
    mutationFn: async (f: NoteForm) => {
      const payload = { note_date: f.date, note: f.note.trim() || categories[f.category], category: f.category };
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');
      const { error } = f.id
        ? await supabase.from('kitten_notes').update(payload).eq('id', f.id).eq('kitten_id', kittenId)
        : await supabase.from('kitten_notes').insert({ ...payload, kitten_id: kittenId, user_id: user.id });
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
    <section className={compact ? 'px-3 pb-3 sm:pl-20' : 'rounded-lg border bg-card p-4 sm:p-6'} aria-label="Ormkur, vaksine og notater">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        {!compact && <h2 className="text-lg font-semibold">Ormkur, vaksine og notater</h2>}
        <Button variant="outline" size="sm" className="min-h-11" onClick={() => setForm({ date: format(new Date(), 'yyyy-MM-dd'), note: '', category: compact ? 'deworming' : 'note' })}>
          <Plus className="mr-1 h-4 w-4" />{compact ? 'Noter ormkur / vaksine' : 'Nytt notat'}
        </Button>
      </div>
      {isLoading ? <p role="status" className="text-sm text-muted-foreground">Henter notater…</p> : isError ? (
        <div className="flex flex-wrap items-center gap-2"><p className="text-sm text-destructive">Kunne ikke hente notatene.</p><Button variant="outline" onClick={() => refetch()}>Prøv igjen</Button></div>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{compact ? 'Ingen ormkur, vaksine eller notater registrert.' : 'Registrer ormkur, vaksine eller andre daterte notater om kattungen.'}</p>
      ) : (
        <ul className="divide-y divide-border">
          {(compact ? rows.filter((r, i, all) => r.category === 'vaccination' || all.findIndex((n) => n.category === r.category) === i) : rows).map((r) => (
            <li key={r.id} className="flex items-start gap-1 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm"><strong>{categories[categoryOf(r.category)]}</strong> · <time className="text-muted-foreground" dateTime={r.note_date}>{format(new Date(`${r.note_date}T12:00:00`), 'dd.MM.yyyy')}</time></p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm">{r.note}</p>
                {enteredBy(r.created_by) && <p className="mt-1 text-xs text-muted-foreground">{enteredBy(r.created_by)}</p>}
              </div>
              <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0" aria-label="Rediger notat" onClick={() => setForm({ id: r.id, date: r.note_date, note: r.note, category: categoryOf(r.category) })}><Pencil className="h-4 w-4" /></Button>
              {!compact && !isFoster && <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0" aria-label="Slett notat" disabled={remove.isPending} onClick={() => { if (window.confirm('Slette dette notatet?')) remove.mutate(r.id); }}><Trash2 className="h-4 w-4" /></Button>}
            </li>
          ))}
        </ul>
      )}
      <Dialog open={form !== null} onOpenChange={(open) => { if (!open && !save.isPending) setForm(null); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{form?.id ? 'Rediger notat' : 'Nytt notat'}</DialogTitle></DialogHeader>
          {form && (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (form.note.trim() || form.category !== 'note') save.mutate(form); }}>
              <div className="space-y-1"><Label htmlFor="kitten-note-category">Type registrering</Label><Select value={form.category} onValueChange={(v: Category) => setForm({ ...form, category: v })}><SelectTrigger id="kitten-note-category"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(categories).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-1"><Label htmlFor="kitten-note-date">Dato</Label><Input id="kitten-note-date" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
              <div className="space-y-1"><Label htmlFor="kitten-note-text">{form.category === 'note' ? 'Notat' : 'Beskrivelse (valgfritt)'}</Label><Textarea id="kitten-note-text" rows={3} required={form.category === 'note'} placeholder="For eksempel preparat eller hva som ble gjort" maxLength={4000} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
              <PrivacyHint shared />
              <DialogFooter><Button type="button" variant="outline" disabled={save.isPending} onClick={() => setForm(null)}>Avbryt</Button><Button type="submit" disabled={save.isPending}>{save.isPending ? 'Lagrer…' : 'Lagre'}</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
