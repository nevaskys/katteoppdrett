import { useState } from 'react';
import { parseISO } from 'date-fns';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCats } from '@/hooks/useCats';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Plus, Trash2, Pencil } from 'lucide-react';
import {
  MATING_RESULT_LABEL, matingEstimates, matingPartnerName, resolvePartnerCatId, summarizeMatings,
  type MatingResult, type MatingRow,
} from '@/lib/matingLog';

interface Props { catId: string; isMale: boolean }

interface FormState { id: string | null; date: string; dateTo: string; partner: string; result: MatingResult; notes: string }

const emptyForm: FormState = { id: null, date: '', dateTo: '', partner: '', result: 'pending', notes: '' };
const fmt = (d?: string | null) => (d ? parseISO(d).toLocaleDateString('nb-NO') : '');
const resultVariant: Record<MatingResult, 'default' | 'secondary' | 'outline'> = {
  pending: 'outline', pregnant: 'default', not_pregnant: 'secondary',
};

function MatingEstimateDates({ date, result }: { date: string | null; result: MatingResult }) {
  const dates = matingEstimates(date, result);
  if (!dates) return null;
  return (
    <div className="mt-3 rounded-lg bg-muted/50 p-3 space-y-3" role="region" aria-label="Beregnede datoer">
      <h3 className="text-sm font-medium">Beregnede datoer</h3>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        {[
          ['Rosa patter – tidligst', fmt(dates.pinkFrom), `Paringsdato + 15 dager (ofte 15–18 dager, til ${fmt(dates.pinkTo)})`],
          ['Estimert fødsel', fmt(dates.birth), 'Paringsdato + 65 dager'],
          ['Estimert 12 uker gamle', fmt(dates.twelveWeeks), 'Estimert fødsel + 84 dager (NRR-frist)'],
          ['Estimert 14 uker gamle', fmt(dates.fourteenWeeks), 'Estimert fødsel + 98 dager (levering)'],
        ].map(([label, value, calculation]) => (
          <div key={label} className="min-w-0">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-medium">{value}</dd>
            <dd className="text-xs text-muted-foreground">{calculation}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground">Regnet fra første paringsdato. Dette er anslag, ikke bekreftelse på drektighet. Rosa patter kan komme senere eller være lite synlige. Etter fødselen brukes faktisk fødselsdato for fristene på kullet.</p>
      <a className="text-xs text-muted-foreground underline" href="https://www.purina.com/articles/cat/health/pregnancy/spotting-the-signs-of-cat-pregnancy" target="_blank" rel="noopener noreferrer">Kilde: tegn på drektighet (Purina)</a>
    </div>
  );
}

export function CatMatingLog({ catId, isMale }: Props) {
  const qc = useQueryClient();
  const key = ['cat-matings', catId];
  const { data: cats = [] } = useCats();
  const [form, setForm] = useState<FormState | null>(null);

  const { data: rows = [], isLoading, isError } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('mating_attempts')
        .select('id, cat_id, partner_cat_id, partner_name, mating_date, mating_date_to, result, notes, cat:cats!mating_attempts_cat_id_fkey(name), partner:cats!mating_attempts_partner_cat_id_fkey(name)')
        .or(`cat_id.eq.${catId},partner_cat_id.eq.${catId}`)
        .order('mating_date', { ascending: false, nullsFirst: true });
      if (error) throw error;
      return (data ?? []) as unknown as MatingRow[];
    },
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['cat-matings'] });

  const save = useMutation({
    mutationFn: async (f: FormState) => {
      const existing = f.id ? rows.find((r) => r.id === f.id) : null;
      // Sett fra partnerens side eier den andre katten oppføringen; da endres ikke hvem som er partner.
      const fromPartnerSide = !!existing && existing.cat_id !== catId;
      const base = {
        mating_date: f.date || null,
        mating_date_to: f.dateTo || null,
        result: f.result,
        notes: f.notes.trim() || null,
      };
      const partnerFields = fromPartnerSide ? {} : {
        partner_name: f.partner.trim(),
        partner_cat_id: resolvePartnerCatId(f.partner, cats, catId),
      };
      if (f.id) {
        const { error } = await supabase.from('mating_attempts').update({ ...base, ...partnerFields }).eq('id', f.id);
        if (error) throw error;
      } else {
        const { data: u } = await supabase.auth.getUser();
        if (!u.user) throw new Error('not signed in');
        const { error } = await supabase.from('mating_attempts').insert({
          ...base, partner_name: f.partner.trim(), partner_cat_id: resolvePartnerCatId(f.partner, cats, catId),
          user_id: u.user.id, cat_id: catId,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => { invalidate(); setForm(null); toast.success('Paring lagret'); },
    onError: () => toast.error('Kunne ikke lagre paringen'),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('mating_attempts').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { invalidate(); toast.success('Paring slettet'); },
    onError: () => toast.error('Kunne ikke slette paringen'),
  });

  const summary = summarizeMatings(rows);
  const partnerOptions = cats.filter((c) => c.id !== catId && c.gender === (isMale ? 'female' : 'male'));
  const editing = form?.id ? rows.find((r) => r.id === form.id) : null;
  const partnerLocked = !!editing && editing.cat_id !== catId;

  const openEdit = (r: MatingRow) => setForm({
    id: r.id, date: r.mating_date ?? '', dateTo: r.mating_date_to ?? '',
    partner: matingPartnerName(r, catId), result: r.result, notes: r.notes ?? '',
  });

  return (
    <section className="border-t border-border pt-6" aria-label="Paringslogg">
      <div className="flex items-center justify-between gap-3 mb-1">
        <h2 className="text-lg font-semibold">Paringslogg</h2>
        <Button size="sm" variant="outline" onClick={() => setForm(emptyForm)} className="min-h-[44px] sm:min-h-0">
          <Plus className="h-4 w-4 mr-1" /> Ny paring
        </Button>
      </div>
      <p className="text-xs text-muted-foreground mb-4">Alle paringsforsøk, også de som ikke ga drektighet. Telles ikke som fødte kull.</p>

      {isLoading ? null : isError ? (
        <p className="text-sm text-destructive">Kunne ikke hente paringsloggen.</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Ingen paringer registrert.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4 text-center">
            <div className="rounded-lg bg-muted p-3"><div className="text-2xl font-bold">{summary.attempts}</div><div className="text-xs text-muted-foreground">Paringer</div></div>
            <div className="rounded-lg bg-muted p-3"><div className="text-2xl font-bold">{summary.pregnant}</div><div className="text-xs text-muted-foreground">Drektig</div></div>
            <div className="rounded-lg bg-muted p-3"><div className="text-2xl font-bold">{summary.notPregnant}</div><div className="text-xs text-muted-foreground">Ikke drektig</div></div>
            <div className="rounded-lg bg-muted p-3"><div className="text-2xl font-bold">{summary.pending}</div><div className="text-xs text-muted-foreground">Avventer</div></div>
          </div>
          <ul className="divide-y divide-border">
            {rows.map((r) => {
              const partner = matingPartnerName(r, catId);
              const dates = [fmt(r.mating_date), fmt(r.mating_date_to)].filter(Boolean).join(' – ');
              return (
                <li key={r.id} className="flex items-start gap-2 py-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium break-words">{partner ? `Med ${partner}` : 'Ukjent partner'}</span>
                      <Badge variant={resultVariant[r.result]}>{MATING_RESULT_LABEL[r.result]}</Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">{dates || 'Uten dato'}</div>
                    {r.notes && <p className="text-sm text-muted-foreground whitespace-pre-wrap mt-1 break-words">{r.notes}</p>}
                    {!isMale && <MatingEstimateDates date={r.mating_date} result={r.result} />}
                  </div>
                  <Button variant="ghost" size="icon" aria-label="Rediger paring" onClick={() => openEdit(r)} className="shrink-0 h-11 w-11">
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" aria-label="Slett paring" disabled={remove.isPending}
                    onClick={() => { if (window.confirm('Slette denne paringen?')) remove.mutate(r.id); }} className="shrink-0 h-11 w-11">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <Dialog open={!!form} onOpenChange={(open) => !open && setForm(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{form?.id ? 'Rediger paring' : 'Ny paring'}</DialogTitle>
          </DialogHeader>
          {form && (
            <form
              className="space-y-4"
              onSubmit={(e) => { e.preventDefault(); save.mutate(form); }}
            >
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="mating-date">Dato</Label>
                  <Input id="mating-date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="mating-date-to">Til dato (valgfritt)</Label>
                  <Input id="mating-date-to" type="date" value={form.dateTo} onChange={(e) => setForm({ ...form, dateTo: e.target.value })} />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="mating-partner">Partner</Label>
                <Input id="mating-partner" list="mating-partner-options" value={form.partner} disabled={partnerLocked}
                  placeholder={isMale ? 'Navn på hunnkatten' : 'Navn på hannkatten'}
                  onChange={(e) => setForm({ ...form, partner: e.target.value })} />
                <datalist id="mating-partner-options">
                  {partnerOptions.map((c) => <option key={c.id} value={c.name} />)}
                </datalist>
                <p className="text-xs text-muted-foreground">Velg en av dine egne katter, eller skriv navnet på en katt utenfor oppdrettet.</p>
              </div>
              <div className="space-y-1">
                <Label htmlFor="mating-result">Resultat</Label>
                <Select value={form.result} onValueChange={(v) => setForm({ ...form, result: v as MatingResult })}>
                  <SelectTrigger id="mating-result"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.keys(MATING_RESULT_LABEL) as MatingResult[]).map((k) => (
                      <SelectItem key={k} value={k}>{MATING_RESULT_LABEL[k]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="mating-notes">Notater</Label>
                <Textarea id="mating-notes" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              {!isMale && <MatingEstimateDates date={form.date} result={form.result} />}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setForm(null)}>Avbryt</Button>
                <Button type="submit" disabled={save.isPending}>Lagre</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
