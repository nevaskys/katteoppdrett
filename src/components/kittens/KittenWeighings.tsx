import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useKittensByLitter } from '@/hooks/useKittens';
import { useFosterAccess } from '@/hooks/useFosterAccess';
import { supabase } from '@/integrations/supabase/client';
import { Json } from '@/integrations/supabase/types';
import { changeWeightReading, mergeManualWeight, weightReadings, LoggedWeight, ReadingTarget } from '@/lib/weightNote';
import { kittenWeightAge } from '@/lib/kittenWeightSeries';

interface Form { date: string; weight: string; time: string; target?: ReadingTarget; birth?: boolean }
export function KittenWeighings({ kittenId, litterId, name, birthDate }: { kittenId: string; litterId: string; name: string; birthDate?: string | null }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form | null>(null);
  const { data: kittens = [], isLoading, isError } = useKittensByLitter(litterId);
  const kitten = kittens.find(k => k.id === kittenId);
  const { isFoster } = useFosterAccess();
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: async ({ draft, remove = false }: { draft: Form; remove?: boolean }) => {
      if (remove && isFoster) throw new Error('Fôrverter kan ikke slette veiinger.');
      const { data: current, error } = await supabase.from('kittens').select('weight_log, birth_weight, updated_at').eq('id', kittenId).eq('litter_id', litterId).single();
      if (error) throw new Error('Kunne ikke hente siste vektlogg. Prøv igjen.');
      const weight = Number(draft.weight);
      if (!remove && (!draft.date || !Number.isFinite(weight) || weight <= 0)) throw new Error('Oppgi dato og en vekt større enn null.');
      const log = (current.weight_log ?? []) as unknown as LoggedWeight[];
      let values: { weight_log?: Json; birth_weight?: number | null };
      if (draft.birth) {
        if (current.birth_weight !== kitten?.birth_weight) throw new Error('Fødselsvekten er endret. Lukk og åpne igjen.');
        values = { birth_weight: remove ? null : weight };
      } else {
        const replacement = { date: draft.date, weight, ...(draft.time ? { time: draft.time } : {}) };
        const updated = draft.target ? changeWeightReading(log, draft.target, remove ? undefined : replacement) : mergeManualWeight(log, draft.date, weight, draft.time || undefined);
        values = { weight_log: updated as unknown as Json };
      }
      const { data: changed, error: writeError } = await supabase.from('kittens').update(values).eq('id', kittenId).eq('litter_id', litterId).eq('updated_at', current.updated_at).select('id').maybeSingle();
      if (writeError) throw new Error('Kunne ikke lagre veiingen. Prøv igjen.');
      if (!changed) throw new Error('Vektloggen ble endret av noen andre. Prøv igjen.');
    },
    onSuccess: async (_, action) => { await qc.invalidateQueries({ queryKey: ['kittens'] }); setForm(null); toast.success(action.remove ? 'Veiing slettet' : 'Veiing lagret'); },
    onError: (error: Error) => toast.error(error.message),
  });
  const rows = (kitten?.weight_log ?? []).flatMap(e => weightReadings(e).map((reading, index) => ({ date: e.date, index, reading })));
  const remove = (draft: Form) => { if (window.confirm('Slette bare denne veiingen? Andre veiinger beholdes.')) save.mutate({ draft, remove: true }); };
  return <>
    <Button type="button" variant="outline" size="sm" className="min-h-11 h-auto max-w-full whitespace-normal py-2 text-left" onClick={() => { setForm(null); setOpen(true); }}>Rediger veiinger: {name}</Button>
    <Dialog open={open} onOpenChange={value => { if (!save.isPending) setOpen(value); }}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Veiinger for {name}</DialogTitle><DialogDescription>Legg til eller rett én veiing om gangen. Andre veiinger beholdes.</DialogDescription></DialogHeader>
        {isLoading ? <p>Henter veiinger…</p> : isError || !kitten ? <p>Kunne ikke hente veiingene. Lukk og prøv igjen.</p> : <>
          <Button type="button" variant="outline" disabled={save.isPending} onClick={() => setForm({ date: format(new Date(), 'yyyy-MM-dd'), weight: '', time: '' })}><Plus className="mr-2 h-4 w-4" />Legg til veiing</Button>
          {form && <form className="space-y-3 rounded-md border p-3" onSubmit={e => { e.preventDefault(); save.mutate({ draft: form }); }}>
            <h3 className="font-medium">{form.birth ? 'Rediger fødselsvekt' : form.target ? 'Rediger veiing' : 'Ny veiing'}</h3>
            {!form.birth && <div className="grid grid-cols-2 gap-3"><div><Label htmlFor={`weigh-date-${kittenId}`}>Dato</Label><Input id={`weigh-date-${kittenId}`} type="date" required value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div><div><Label htmlFor={`weigh-time-${kittenId}`}>Klokkeslett (valgfritt)</Label><Input id={`weigh-time-${kittenId}`} type="time" value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} /></div></div>}
            <Label htmlFor={`weigh-value-${kittenId}`}>Vekt (gram)</Label><Input id={`weigh-value-${kittenId}`} type="number" min="1" required value={form.weight} onChange={e => setForm({ ...form, weight: e.target.value })} />
            <div className="flex flex-wrap gap-2"><Button type="submit" disabled={save.isPending}>Lagre veiing</Button><Button type="button" variant="outline" disabled={save.isPending} onClick={() => setForm(null)}>Avbryt</Button></div>
          </form>}
          <ul className="divide-y">
            <li className="flex items-center gap-2 py-2"><span className="flex-1">Fødselsvekt: {kitten.birth_weight != null ? `${kitten.birth_weight} g` : 'Ikke registrert'}</span><Button type="button" variant="ghost" size="icon" className="h-11 w-11" aria-label="Rediger fødselsvekt" disabled={save.isPending} onClick={() => setForm({ birth: true, date: birthDate || format(new Date(), 'yyyy-MM-dd'), weight: String(kitten.birth_weight ?? ''), time: '' })}><Pencil className="h-4 w-4" /></Button>{!isFoster && kitten.birth_weight != null && <Button type="button" variant="ghost" size="icon" className="h-11 w-11" aria-label="Slett fødselsvekt" disabled={save.isPending} onClick={() => remove({ birth: true, date: birthDate || '', weight: String(kitten.birth_weight), time: '' })}><Trash2 className="h-4 w-4" /></Button>}</li>
            {rows.map((target, i) => <li key={`${target.date}-${target.index}`} className="flex items-center gap-1 py-2">
              <span className="min-w-0 flex-1"><span className="block">{format(parseISO(target.date), 'dd.MM.yyyy')}{target.reading.time ? ` kl. ${target.reading.time}` : ''}</span>{kittenWeightAge(target.date, birthDate, rows[i - 1]?.date) && <span className="block text-xs text-muted-foreground">{kittenWeightAge(target.date, birthDate, rows[i - 1]?.date)}</span>}<strong>{target.reading.weight} g</strong></span>
              <Button type="button" variant="ghost" size="icon" className="h-11 w-11" disabled={save.isPending} aria-label={`Rediger veiing ${target.date}${target.reading.time ? ` ${target.reading.time}` : ''} nr. ${target.index + 1}`} onClick={() => setForm({ target, date: target.date, weight: String(target.reading.weight), time: target.reading.time ?? '' })}><Pencil className="h-4 w-4" /></Button>
              {!isFoster && <Button type="button" variant="ghost" size="icon" className="h-11 w-11" disabled={save.isPending} aria-label={`Slett veiing ${target.date}${target.reading.time ? ` ${target.reading.time}` : ''} nr. ${target.index + 1}`} onClick={() => remove({ target, date: target.date, weight: String(target.reading.weight), time: target.reading.time ?? '' })}><Trash2 className="h-4 w-4" /></Button>}
            </li>)}
          </ul>
        </>}
      </DialogContent>
    </Dialog>
  </>;
}
