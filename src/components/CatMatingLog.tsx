import { ReproductionFields } from '@/components/litters/ReproductionFields';
import { emptyReproduction, type Reproduction, reproductionLabel, followsPregnancy, parseReproduction } from '@/lib/reproduction';
import { useEffect, useRef, useState } from 'react';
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
import { Link, useLocation } from 'react-router-dom';
import { Plus, Trash2, Pencil, ChevronRight } from 'lucide-react';
import {
  MATING_RESULT_LABEL, matingEstimates, matingOutcomePatch, matingOutcomeValue, matingPartnerName, mergeLitterMatings, resolvePartnerCatId,
  type LitterMating, type MatingOutcome, type MatingResult, type MatingRow,
} from '@/lib/matingLog';

interface Props { catId: string; isMale: boolean }

interface FormState { id: string | null; date: string; dateTo: string; partner: string; result: MatingResult; notes: string; reproduction: Reproduction | null }

const emptyForm: FormState = { id: null, date: '', dateTo: '', partner: '', result: 'pending', notes: '', reproduction: null };
const fmt = (d?: string | null) => (d ? parseISO(d).toLocaleDateString('nb-NO') : '');
export function MatingEstimateDates({ date, result }: { date: string | null; result: MatingResult }) {
  const dates = matingEstimates(date, result);
  if (!dates) return null;
  return (
    <div className="mt-3 rounded-lg bg-muted/50 p-3 space-y-3" role="region" aria-label="Beregnede datoer">
      <h3 className="text-sm font-medium">Beregnede datoer</h3>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        {[
          ['Rosa patter – tidligst', fmt(dates.pinkFrom), 'Første paringsdato + 20 dager'],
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
  const { hash } = useLocation();
  const sectionRef = useRef<HTMLElement>(null);
  const qc = useQueryClient();
  const key = ['cat-matings', catId];
  const { data: cats = [] } = useCats();
  const [form, setForm] = useState<FormState | null>(null);

  const { data: rows = [], isLoading, isError } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('mating_attempts')
        .select('id, cat_id, partner_cat_id, partner_name, mating_date, mating_date_to, result, notes, reproduction, cat:cats!mating_attempts_cat_id_fkey(name), partner:cats!mating_attempts_partner_cat_id_fkey(name)')
        .or(`cat_id.eq.${catId},partner_cat_id.eq.${catId}`)
        .order('mating_date', { ascending: false, nullsFirst: true });
      if (error) throw error;
      return (data ?? []) as unknown as MatingRow[];
    },
  });

  // Paringer som ga kull er ofte bare registrert som kull; de hentes hit så de regnes med.
  const { data: litterMatings = [], isLoading: littersLoading, isError: littersError } = useQuery({
    queryKey: ['cat-litters', catId, 'matings'],
    queryFn: async (): Promise<LitterMating[]> => {
      const [own, stud] = await Promise.all([
        supabase.from('litters')
          .select('id, name, reproduction, birth_date, mating_date, mating_date_from, mating_date_to, mother_id, father_id, external_father_name, mother:mother_id(name), father:father_id(name)')
          .or(`mother_id.eq.${catId},father_id.eq.${catId}`).order('id'),
        supabase.from('stud_litters').select('id, mother_name, birth_date').eq('sire_id', catId).order('id'),
      ]);
      if (own.error) throw own.error;
      if (stud.error) throw stud.error;
      return [
        ...(own.data ?? []).map((l: any) => {
          const asMother = l.mother_id === catId;
          return {
            id: l.id, litterId: l.id, name: l.name,
            partnerCatId: (asMother ? l.father_id : l.mother_id) ?? null,
            partnerName: (asMother ? l.father?.name || l.external_father_name : l.mother?.name) || '',
            dateFrom: l.mating_date_from || l.mating_date || null,
            dateTo: l.mating_date_to || null,
            birthDate: l.birth_date,
            asMother, reproduction: l.reproduction,
          };
        }),
        ...(stud.data ?? []).map((l) => ({
          id: `stud-${l.id}`, litterId: null, name: 'Kull hos annen oppdretter', partnerCatId: null,
          partnerName: l.mother_name, dateFrom: null, dateTo: null, birthDate: l.birth_date,
        })),
      ];
    },
  });

  useEffect(() => {
    if (hash === '#paringslogg' && !isLoading && !littersLoading) {
      sectionRef.current?.scrollIntoView({ block: 'start' });
    }
  }, [hash, catId, isLoading, littersLoading]);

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
        reproduction: f.reproduction ? JSON.parse(JSON.stringify(f.reproduction)) : null,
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

  const changeResult = useMutation({
    mutationFn: async ({ row, value }: { row: MatingRow; value: MatingOutcome }) => {
      const patch = matingOutcomePatch(value, row.reproduction);
      const { error } = await supabase.from('mating_attempts').update({ result: patch.result, reproduction: patch.reproduction ? JSON.parse(JSON.stringify(patch.reproduction)) : null }).eq('id', row.id);
      if (error) throw error;
    },
    onSuccess: () => { invalidate(); toast.success('Resultat oppdatert'); },
    onError: () => toast.error('Kunne ikke oppdatere resultatet'),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('mating_attempts').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { invalidate(); toast.success('Paring slettet'); },
    onError: () => toast.error('Kunne ikke slette paringen'),
  });

  const { linked, extra, summary } = mergeLitterMatings(rows, litterMatings, catId);
  const entries = [
    ...rows.map((row) => ({ sort: row.mating_date ?? '9999', row, litter: null as LitterMating | null })),
    ...extra.map((litter) => ({ sort: litter.dateFrom ?? litter.birthDate ?? '', row: null as MatingRow | null, litter })),
  ].sort((a, b) => b.sort.localeCompare(a.sort));
  const litterText = (l: LitterMating) => (l.birthDate ? `Kull født ${fmt(l.birthDate)}` : 'Ventende kull');
  const partnerOptions = cats.filter((c) => c.id !== catId && c.gender === (isMale ? 'female' : 'male'));
  const editing = form?.id ? rows.find((r) => r.id === form.id) : null;
  const partnerLocked = !!editing && editing.cat_id !== catId;

  const openEdit = (r: MatingRow) => setForm({
    id: r.id, date: r.mating_date ?? '', dateTo: r.mating_date_to ?? '',
    partner: matingPartnerName(r, catId), result: r.result, notes: r.notes ?? '', reproduction: parseReproduction(r.reproduction),
  });

  return (
    <section ref={sectionRef} id="paringslogg" className="border-t border-border pt-6 scroll-mt-24" aria-label="Paringslogg">
      <div className="flex items-center justify-between gap-3 mb-1">
        <h2 className="text-lg font-semibold">Paringslogg</h2>
        <Button size="sm" variant="outline" onClick={() => setForm(emptyForm)} className="min-h-[44px] sm:min-h-0">
          <Plus className="h-4 w-4 mr-1" /> Ny paring
        </Button>
      </div>
      <p className="text-xs text-muted-foreground mb-4">Alle paringer: de som ga kull, og forsøk som ikke ga drektighet. Paringer som ga kull hentes fra kullene dine.</p>

      {isLoading || littersLoading ? null : isError || littersError ? (
        <p className="text-sm text-destructive">Kunne ikke hente paringsloggen.</p>
      ) : entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">Ingen paringer registrert.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4 text-center">
            <div className="rounded-lg bg-muted p-3"><div className="text-2xl font-bold">{summary.total}</div><div className="text-xs text-muted-foreground">Paringer</div></div>
            <div className="rounded-lg bg-muted p-3"><div className="text-2xl font-bold">{summary.successful}</div><div className="text-xs text-muted-foreground">Drektighet / kull</div></div>
            <div className="rounded-lg bg-muted p-3"><div className="text-2xl font-bold">{summary.notPregnant}</div><div className="text-xs text-muted-foreground">Ikke drektig</div></div>
            <div className="rounded-lg bg-muted p-3"><div className="text-2xl font-bold">{summary.pending}</div><div className="text-xs text-muted-foreground">Avventer</div></div>
          </div>
          <ul className="divide-y divide-border">
            {entries.map(({ row, litter }) => {
              if (litter) {
                const when = [fmt(litter.dateFrom), fmt(litter.dateTo)].filter(Boolean).join(' – ');
                const body = (
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium break-words">{litter.partnerName ? `Med ${litter.partnerName}` : 'Ukjent partner'}</span>
                      <Badge>{litter.reproduction ? reproductionLabel(litter.reproduction, litter.birthDate, 'Kull født') : litter.birthDate ? 'Kull født' : 'Drektig'}</Badge>
                    </div>
                    <div className="text-xs text-muted-foreground break-words">{[when && `Paret ${when}`, `${litter.name}${litter.birthDate ? ` · født ${fmt(litter.birthDate)}` : ''}`].filter(Boolean).join(' · ')}</div>
                  </div>
                );
                return (
                  <li key={litter.id} data-testid="litter-mating">
                    {litter.litterId
                      ? <Link to={`/litters/${litter.litterId}`} className="flex min-h-12 items-center gap-2 py-3 hover:bg-muted/50 rounded-md">{body}<ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" /></Link>
                      : <div className="flex items-center gap-2 py-3">{body}</div>}
                  </li>
                );
              }
              const r = row!;
              const born = linked[r.id];
              const partner = matingPartnerName(r, catId);
              const dates = [fmt(r.mating_date), fmt(r.mating_date_to)].filter(Boolean).join(' – ');
              return (
                <li key={r.id} className="flex items-start gap-2 py-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium break-words">{partner ? `Med ${partner}` : 'Ukjent partner'}</span>
                      {born ? (
                        <Badge>{born.reproduction ? reproductionLabel(born.reproduction, born.birthDate, 'Kull født') : born.birthDate ? 'Kull født' : 'Drektig'}</Badge>
                      ) : (
                        <Select value={matingOutcomeValue(r.result, r.reproduction)} disabled={changeResult.isPending} onValueChange={(value) => changeResult.mutate({ row: r, value: value as MatingOutcome })}>
                          <SelectTrigger className="h-9 w-[190px] max-w-full" aria-label={`Resultat for ${partner || 'ukjent partner'}${dates ? `, ${dates}` : ''}`}><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {(Object.keys(MATING_RESULT_LABEL) as MatingResult[]).map((k) => <SelectItem key={k} value={k}>{MATING_RESULT_LABEL[k]}</SelectItem>)}
                            <SelectItem value="miscarriage_all">Spontanabort – hele kullet</SelectItem>
                            <SelectItem value="miscarriage_partial">Spontanabort – deler av kullet</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">{dates || 'Uten dato'}</div>
                    {born && (born.litterId
                      ? <Link to={`/litters/${born.litterId}`} className="text-xs text-primary underline">{born.name} · {litterText(born)}</Link>
                      : <span className="text-xs text-muted-foreground">{litterText(born)}</span>)}
                    {r.notes && <p className="text-sm text-muted-foreground whitespace-pre-wrap mt-1 break-words">{r.notes}</p>}
                    {!isMale && !born?.birthDate && followsPregnancy(born?.reproduction ?? r.reproduction) && <MatingEstimateDates date={r.mating_date} result={r.result} />}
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
                <Select value={matingOutcomeValue(form.result, form.reproduction)} onValueChange={(v) => {
                  const patch = matingOutcomePatch(v as MatingOutcome, form.reproduction);
                  setForm({ ...form, ...patch });
                }}>
                  <SelectTrigger id="mating-result"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.keys(MATING_RESULT_LABEL) as MatingResult[]).map((k) => (
                      <SelectItem key={k} value={k}>{MATING_RESULT_LABEL[k]}</SelectItem>
                    ))}
                    <SelectItem value="miscarriage_all">Spontanabort – hele kullet</SelectItem>
                    <SelectItem value="miscarriage_partial">Spontanabort – deler av kullet</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="mating-notes">Notater</Label>
                <Textarea id="mating-notes" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              {form.reproduction ? <ReproductionFields value={form.reproduction} onChange={reproduction => setForm({ ...form, reproduction, result: reproduction.outcome === 'not_pregnant' ? 'not_pregnant' : reproduction.confirmed || reproduction.partialMiscarriage || reproduction.outcome === 'miscarriage_all' || reproduction.outcome === 'birth' ? 'pregnant' : form.result })} /> : <Button type="button" variant="outline" onClick={() => setForm({ ...form, reproduction: { ...emptyReproduction, confirmed: form.result === 'pregnant', outcome: form.result === 'not_pregnant' ? 'not_pregnant' : 'pending' } })}>Registrer drektighetsutfall / historikk</Button>}
              {!isMale && followsPregnancy(form.reproduction) && <MatingEstimateDates date={form.date} result={form.result} />}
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
