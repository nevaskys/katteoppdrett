import { useFosterAccess } from '@/hooks/useFosterAccess';
import { useEnteredBy } from '@/hooks/useFoster';
import { useState } from 'react';
import { format } from 'date-fns';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PrivacyHint } from '@/components/PrivacyHint';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  BehaviourEntry, BehaviourForm, BehaviourKind, behaviourFormError, behaviourPayload, daysSincePreviousHeat, heatDays, signsFor,
} from '@/lib/catBehaviour';

const day = (iso: string) => format(new Date(`${iso}T12:00:00`), 'dd.MM.yyyy');

/** Heat periods for females and behaviour observations (such as marking) for both sexes. */
export function CatBehaviourLog({ catId, isMale }: { catId: string; isMale: boolean }) {
  const qc = useQueryClient();
  const key = ['cat-behaviour', catId];
  const title = isMale ? 'Adferd' : 'Løpetid og adferd';
  const [form, setForm] = useState<BehaviourForm | null>(null);
  const { isFoster } = useFosterAccess();
  const enteredBy = useEnteredBy();
  const { data: rows = [], isLoading, isError, refetch } = useQuery({
    queryKey: key,
    queryFn: async (): Promise<BehaviourEntry[]> => {
      const { data, error } = await supabase.from('cat_behaviour_entries')
        .select('id, kind, start_date, end_date, observed_time, signs, notes, created_by').eq('cat_id', catId)
        .order('start_date', { ascending: false }).order('created_at', { ascending: false }).order('id').limit(500);
      if (error) throw error;
      return data ?? [];
    },
  });
  const save = useMutation({
    mutationFn: async (f: BehaviourForm) => {
      const payload = behaviourPayload(f, isMale);
      const { error } = f.id
        ? await supabase.from('cat_behaviour_entries').update(payload).eq('id', f.id).eq('cat_id', catId)
        : await supabase.from('cat_behaviour_entries').insert({ ...payload, cat_id: catId });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); setForm(null); toast.success('Registreringen er lagret'); },
    onError: () => toast.error('Kunne ikke lagre registreringen. Prøv igjen.'),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('cat_behaviour_entries').delete().eq('id', id).eq('cat_id', catId);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); toast.success('Registreringen er slettet'); },
    onError: () => toast.error('Kunne ikke slette registreringen.'),
  });

  const since = daysSincePreviousHeat(rows);
  const lastHeat = rows.find((r) => r.kind === 'heat');
  const choices = form ? [...new Set([...signsFor(form.kind, isMale), ...form.signs])] : [];
  const setKind = (kind: BehaviourKind) => form && setForm({ ...form, kind, signs: form.signs.filter((s) => signsFor(kind, isMale).includes(s)) });

  return (
    <section className="border-t border-border pt-6" aria-label={title}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold"><Activity className="h-5 w-5 text-muted-foreground" />{title}</h2>
        <Button variant="outline" size="sm" className="min-h-11" onClick={() => setForm({ kind: isMale ? 'behaviour' : 'heat', start: format(new Date(), 'yyyy-MM-dd'), end: '', time: '', signs: [], notes: '' })}>
          <Plus className="mr-1 h-4 w-4" />{isMale ? 'Ny observasjon' : 'Ny løpetid / observasjon'}
        </Button>
      </div>
      {isLoading ? <p role="status" className="text-sm text-muted-foreground">Henter registreringer…</p> : isError ? (
        <div className="flex flex-wrap items-center gap-2"><p className="text-sm text-destructive">Kunne ikke hente registreringene.</p><Button variant="outline" onClick={() => refetch()}>Prøv igjen</Button></div>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{isMale ? 'Noter adferd som markering, roping eller uro.' : 'Noter løpetider med tegn og tidspunkt, og annen adferd som markering.'}</p>
      ) : (
        <>
          {lastHeat && <p className="mb-3 text-sm text-muted-foreground">Siste løpetid startet <strong className="text-foreground">{day(lastHeat.start_date)}</strong>{since[lastHeat.id] ? ` · ${since[lastHeat.id]} dager etter forrige` : ''}</p>}
          <ul className="divide-y divide-border">
            {rows.map((r) => {
              const length = heatDays(r);
              return (
                <li key={r.id} className="flex items-start gap-1 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      {!isMale && <Badge variant={r.kind === 'heat' ? 'default' : 'secondary'}>{r.kind === 'heat' ? 'Løpetid' : 'Adferd'}</Badge>}
                      <span className="text-sm text-muted-foreground">
                        {day(r.start_date)}{r.end_date && r.end_date !== r.start_date ? ` – ${day(r.end_date)}` : ''}{r.observed_time ? ` kl. ${r.observed_time.slice(0, 5)}` : ''}
                      </span>
                    </div>
                    {r.kind === 'heat' && (length || since[r.id]) && (
                      <p className="mt-1 text-xs text-muted-foreground">{[length && `Varte ${length} ${length === 1 ? 'dag' : 'dager'}`, since[r.id] && `${since[r.id]} dager etter forrige løpetid`].filter(Boolean).join(' · ')}</p>
                    )}
                    {r.signs.length > 0 && <p className="mt-1 text-sm">{r.signs.join(' · ')}</p>}
                    {r.notes && <p className="mt-1 whitespace-pre-wrap break-words text-sm">{r.notes}</p>}
                    {enteredBy(r.created_by) && <p className="mt-1 text-xs text-muted-foreground">{enteredBy(r.created_by)}</p>}
                  </div>
                  <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0" aria-label="Rediger registrering av løpetid eller adferd" onClick={() => setForm({ id: r.id, kind: r.kind === 'heat' ? 'heat' : 'behaviour', start: r.start_date, end: r.end_date ?? '', time: r.observed_time?.slice(0, 5) ?? '', signs: r.signs, notes: r.notes ?? '' })}><Pencil className="h-4 w-4" /></Button>
                  {!isFoster && <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0" aria-label="Slett registrering av løpetid eller adferd" disabled={remove.isPending} onClick={() => { if (window.confirm('Slette denne registreringen?')) remove.mutate(r.id); }}><Trash2 className="h-4 w-4" /></Button>}
                </li>
              );
            })}
          </ul>
        </>
      )}
      <Dialog open={form !== null} onOpenChange={(open) => { if (!open && !save.isPending) setForm(null); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{form?.id ? 'Rediger registrering' : isMale ? 'Ny observasjon' : 'Ny løpetid / observasjon'}</DialogTitle></DialogHeader>
          {form && (
            <form className="space-y-4" onSubmit={(e) => {
              e.preventDefault();
              const problem = behaviourFormError(form);
              if (problem) { toast.error(problem); return; }
              save.mutate(form);
            }}>
              {!isMale && (
                <div className="space-y-1">
                  <Label htmlFor="behaviour-kind">Type</Label>
                  <Select value={form.kind} onValueChange={(v: BehaviourKind) => setKind(v)}>
                    <SelectTrigger id="behaviour-kind"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="heat">Løpetid</SelectItem><SelectItem value="behaviour">Annen adferd</SelectItem></SelectContent>
                  </Select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label htmlFor="behaviour-start">{form.kind === 'heat' ? 'Første tegn' : 'Dato'}</Label><Input id="behaviour-start" type="date" required value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></div>
                <div className="space-y-1"><Label htmlFor="behaviour-time">Klokkeslett (valgfritt)</Label><Input id="behaviour-time" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></div>
                {form.kind === 'heat' && <div className="col-span-2 space-y-1"><Label htmlFor="behaviour-end">Løpetiden var over (valgfritt)</Label><Input id="behaviour-end" type="date" min={form.start} value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} /></div>}
              </div>
              <fieldset>
                <legend className="mb-1 text-sm font-medium">{form.kind === 'heat' ? 'Tegn til løpetid' : 'Observasjoner'}</legend>
                <div className="grid sm:grid-cols-2">
                  {choices.map((sign) => (
                    <label key={sign} className="flex min-h-11 cursor-pointer items-center gap-3">
                      <Checkbox checked={form.signs.includes(sign)} onCheckedChange={(v) => setForm({ ...form, signs: v === true ? [...form.signs, sign] : form.signs.filter((s) => s !== sign) })} />
                      <span className="text-sm">{sign}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="space-y-1"><Label htmlFor="behaviour-notes">Notat</Label><Textarea id="behaviour-notes" rows={3} maxLength={4000} placeholder="For eksempel hvor hun markerte, eller hvor tydelig tegnene var" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
              <PrivacyHint shared />
              <DialogFooter><Button type="button" variant="outline" disabled={save.isPending} onClick={() => setForm(null)}>Avbryt</Button><Button type="submit" disabled={save.isPending}>{save.isPending ? 'Lagrer…' : 'Lagre'}</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
