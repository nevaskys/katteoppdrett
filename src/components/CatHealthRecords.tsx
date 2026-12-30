import { useRef, useState } from 'react';
import { format } from 'date-fns';
import { BellRing, ChevronDown, ChevronUp, FileText, HeartPulse, Paperclip, Pencil, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PrivacyHint } from '@/components/PrivacyHint';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  DNA_LABS, HD_GRADES, HEALTH_GROUP_TITLES, HEALTH_KIND_ORDER, HEALTH_KINDS, HealthForm, HealthKind,
  hdSummary, healthFileLabel, healthFormError, healthKindOf, identityLine, monthsAfter,
} from '@/lib/catHealth';
import type { HealthTest } from '@/types';
import { CatHealthRecord, useCatHealthFileUrls, useCatHealthRecords, useDeleteCatHealthRecord, useSaveCatHealthRecord } from '@/hooks/useCatHealth';

const MAX_FILE_BYTES = 20 * 1024 * 1024;
interface Draft { form: HealthForm; keptFiles: string[]; removedFiles: string[]; newFiles: File[] }

const emptyDraft = (kind: HealthKind): Draft => ({
  form: { kind, date: format(new Date(), 'yyyy-MM-dd'), title: '', result: '', hdLeft: '', hdRight: '', notes: '', chipNumber: '', passportNumber: '', remindDate: '' },
  keptFiles: [], removedFiles: [], newFiles: [],
});
const draftOf = (r: CatHealthRecord): Draft => ({
  form: { id: r.id, kind: healthKindOf(r.kind), date: r.record_date ?? '', title: r.title, result: r.result ?? '', hdLeft: r.hd_left ?? '', hdRight: r.hd_right ?? '', notes: r.notes ?? '', chipNumber: r.chip_number ?? '', passportNumber: r.passport_number ?? '', remindDate: r.remind_date ?? '' },
  keptFiles: r.files, removedFiles: [], newFiles: [],
});

interface Props {
  catId: string;
  /** Ticked tests from the cat form, shown first so everything about health stands in one place. */
  tests?: HealthTest[];
  notes?: string;
  /** Inside the cat form: no card frame, and the tests are already shown by the form itself. */
  embedded?: boolean;
}

/** «Helsetester / vaksiner»: ticked tests, DNA reports, HD x-rays (left and right hip), vaccinations and other health records for one cat. */
export function CatHealthRecords({ catId, tests = [], notes, embedded }: Props) {
  const taken = tests.filter((t) => t.completed || t.date);
  const { data: records = [], isLoading, isError, refetch } = useCatHealthRecords(catId);
  const { data: urls = {} } = useCatHealthFileUrls(records);
  const save = useSaveCatHealthRecord(catId);
  const remove = useDeleteCatHealthRecord(catId);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [openEpicrisis, setOpenEpicrisis] = useState<string[]>([]);
  const [allVaccinesFor, setAllVaccinesFor] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const form = draft?.form;
  const identity = records.map((r) => identityLine(r.chip_number, r.passport_number)).find(Boolean);
  const set = (patch: Partial<HealthForm>) => setDraft((d) => (d ? { ...d, form: { ...d.form, ...patch } } : d));
  const showAllVaccines = allVaccinesFor === catId;
  const toggleEpicrisis = (id: string) => setOpenEpicrisis((open) => open.includes(id) ? open.filter((item) => item !== id) : [...open, id]);

  const addFiles = (list: FileList | null) => {
    const picked = Array.from(list ?? []);
    if (fileRef.current) fileRef.current.value = '';
    const ok = picked.filter((f) => (f.type === 'application/pdf' || f.type.startsWith('image/')) && f.size <= MAX_FILE_BYTES);
    if (ok.length < picked.length) toast.error('Bare PDF og bilder opptil 20 MB kan legges ved.');
    if (ok.length) setDraft((d) => (d ? { ...d, newFiles: [...d.newFiles, ...ok] } : d));
  };

  const submit = () => {
    if (!draft) return;
    const problem = healthFormError(draft.form);
    if (problem) { toast.error(problem); return; }
    save.mutate(draft, {
      onSuccess: () => { setDraft(null); toast.success('Helseregistreringen er lagret'); },
      onError: () => toast.error('Kunne ikke lagre registreringen. Prøv igjen.'),
    });
  };

  return (
    <section className={embedded ? 'rounded-lg border bg-background p-3' : 'stat-card'} aria-label={embedded ? 'Pass, vaksiner, rapporter og HD-røntgen' : 'Helsetester / vaksiner'}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        {embedded
          ? <h3 className="text-sm font-medium">Pass, vaksiner, rapporter og HD-røntgen</h3>
          : <h2 className="flex items-center gap-2 text-lg font-semibold"><HeartPulse className="h-5 w-5 text-muted-foreground" />Helsetester / vaksiner</h2>}
        <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" size="sm" className="min-h-11" onClick={() => setDraft(emptyDraft('veterinary'))}><FileText className="mr-1 h-4 w-4" />Legg til epikrise</Button><Button type="button" variant="outline" size="sm" className="min-h-11" onClick={() => setDraft(emptyDraft('vaccination'))}><Plus className="mr-1 h-4 w-4" />Ny registrering</Button></div>
      </div>
      {taken.length > 0 && (
        <div className="mb-4" data-testid="health-tests">
          <h3 className="text-sm font-semibold text-muted-foreground">Tester</h3>
          <ul className="divide-y divide-border text-sm">
            {taken.map((test) => (
              <li key={test.id} className="flex flex-wrap justify-between gap-x-4 py-2">
                <span className="font-medium break-words">{test.name}</span>
                <span className="text-muted-foreground">{test.date ? format(new Date(`${test.date}T12:00:00`), 'dd.MM.yyyy') : 'Tatt'}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {isLoading ? <p role="status" className="text-sm text-muted-foreground">Henter registreringer…</p> : isError ? (
        <div className="flex flex-wrap items-center gap-2"><p className="text-sm text-destructive">Kunne ikke hente helseregistreringene.</p><Button type="button" variant="outline" onClick={() => refetch()}>Prøv igjen</Button></div>
      ) : records.length === 0 ? (
        <p className="text-sm text-muted-foreground">Legg inn pass med ID-nummer, vaksiner, DNA-rapporter (for eksempel MyCatDNA eller Felome) HD-røntgen for venstre og høyre hofte og epikriser fra veterinærbesøk.</p>
      ) : (
        <div className="space-y-4">
          {HEALTH_KIND_ORDER.map((kind) => {
            const group = records.filter((r) => healthKindOf(r.kind) === kind);
            if (!group.length) return null;
            return (
              <div key={kind} data-testid={`health-${kind}`}>
                <h3 className="text-sm font-semibold text-muted-foreground">{HEALTH_GROUP_TITLES[kind]}</h3>
                {kind === 'vaccination' && identity && <p className="mt-1 break-words text-sm" data-testid="vaccine-identity">Gjelder katten med {identity}</p>}
                <ul className="divide-y divide-border">
                  {(kind === 'vaccination' && !showAllVaccines ? group.slice(0, 1) : group).map((r) => (
                    <li key={r.id} className="flex items-start gap-1 py-3">
                      <div className="min-w-0 flex-1 text-sm">
                        <p><strong className="break-words">{r.title}</strong>{r.record_date && <> · <time className="text-muted-foreground" dateTime={r.record_date}>{format(new Date(`${r.record_date}T12:00:00`), 'dd.MM.yyyy')}</time></>}</p>
                        {kind === 'hd' && <p className="mt-1 font-medium">{hdSummary(r.hd_left, r.hd_right)}</p>}
                        {kind === 'passport' && identityLine(r.chip_number, r.passport_number) && <p className="mt-1 break-words font-medium">{identityLine(r.chip_number, r.passport_number)}</p>}
                        {kind === 'vaccination' && r.remind_date && <p className="mt-1 flex items-center gap-1 text-muted-foreground"><BellRing className="h-3.5 w-3.5 shrink-0" />Påminnelse om ny vaksine: {format(new Date(`${r.remind_date}T12:00:00`), 'dd.MM.yyyy')}</p>}
                        {kind === 'veterinary' && (r.result || r.notes || r.files.length > 0) && (
                          <Button type="button" variant="outline" size="sm" className="mt-2 min-h-10" aria-expanded={openEpicrisis.includes(r.id)} aria-controls={`health-details-${r.id}`} onClick={() => toggleEpicrisis(r.id)}>
                            <FileText className="mr-1 h-4 w-4" />{openEpicrisis.includes(r.id) ? 'Skjul epikrise' : 'Vis epikrise'}
                            {openEpicrisis.includes(r.id) ? <ChevronUp className="ml-1 h-4 w-4" /> : <ChevronDown className="ml-1 h-4 w-4" />}
                          </Button>
                        )}
                        <div id={`health-details-${r.id}`} hidden={kind === 'veterinary' && !openEpicrisis.includes(r.id)}>
                          {r.result && <p className="mt-2 whitespace-pre-wrap break-words">{r.result}</p>}
                          {r.notes && <p className="mt-2 whitespace-pre-wrap break-words text-muted-foreground">{r.notes}</p>}
                          {r.files.length > 0 && (
                            <ul className="mt-2 flex flex-wrap gap-2">
                              {r.files.map((path) => (
                                <li key={path}>
                                  {urls[path]
                                    ? <a href={urls[path]} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1 rounded-md border px-2 text-xs underline-offset-2 hover:underline"><FileText className="h-3.5 w-3.5 shrink-0" /><span className="break-all">{healthFileLabel(path)}</span></a>
                                    : <span className="inline-flex min-h-9 items-center gap-1 rounded-md border px-2 text-xs text-muted-foreground"><FileText className="h-3.5 w-3.5 shrink-0" /><span className="break-all">{healthFileLabel(path)}</span></span>}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                      <Button type="button" variant="ghost" size="icon" className="h-11 w-11 shrink-0" aria-label={`Rediger ${r.title}`} onClick={() => setDraft(draftOf(r))}><Pencil className="h-4 w-4" /></Button>
                      <Button type="button" variant="ghost" size="icon" className="h-11 w-11 shrink-0" aria-label={`Slett ${r.title}`} disabled={remove.isPending}
                        onClick={() => { if (window.confirm('Slette denne registreringen og vedleggene?')) remove.mutate(r, { onSuccess: () => toast.success('Registreringen er slettet'), onError: () => toast.error('Kunne ikke slette registreringen.') }); }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </li>
                  ))}
                </ul>
                {kind === 'vaccination' && group.length > 1 && (
                  <Button type="button" variant="ghost" size="sm" className="mt-1 min-h-10 px-0" aria-expanded={showAllVaccines} onClick={() => setAllVaccinesFor(showAllVaccines ? null : catId)}>
                    {showAllVaccines ? <ChevronUp className="mr-1 h-4 w-4" /> : <ChevronDown className="mr-1 h-4 w-4" />}
                    {showAllVaccines ? 'Vis bare siste vaksine' : `Vis alle vaksiner (${group.length})`}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {!embedded && notes && <p className="mt-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">{notes}</p>}

      <Dialog open={draft !== null} onOpenChange={(open) => { if (!open && !save.isPending) setDraft(null); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{form?.id ? 'Rediger helseregistrering' : 'Ny helseregistrering'}</DialogTitle>
            <DialogDescription>Du registrerer fritt det som faktisk er gjort. Appen velger ingen datoer for deg.</DialogDescription>
          </DialogHeader>
          {draft && form && (
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); submit(); }}>
              <div className="space-y-1">
                <Label htmlFor="health-kind">Type</Label>
                <Select value={form.kind} onValueChange={(v: HealthKind) => set({ kind: v, ...(v === 'passport' && !form.id ? { date: '' } : {}) })}>
                  <SelectTrigger id="health-kind"><SelectValue /></SelectTrigger>
                  <SelectContent>{HEALTH_KIND_ORDER.map((k) => <SelectItem key={k} value={k}>{HEALTH_KINDS[k]}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              {form.kind === 'passport' && (
                <>
                  <div className="space-y-1">
                    <Label htmlFor="health-chip">ID-nummer (chip)</Label>
                    <Input id="health-chip" inputMode="numeric" maxLength={40} value={form.chipNumber} onChange={(e) => set({ chipNumber: e.target.value })} placeholder="15 siffer, slik det står i passet" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="health-passport">Passnummer</Label>
                    <Input id="health-passport" maxLength={40} value={form.passportNumber} onChange={(e) => set({ passportNumber: e.target.value })} />
                  </div>
                </>
              )}
              {form.kind !== 'hd' && form.kind !== 'passport' && (
                <div className="space-y-1">
                  <Label htmlFor="health-title">{form.kind === 'dna' ? 'Laboratorium / test' : form.kind === 'vaccination' ? 'Vaksine' : form.kind === 'veterinary' ? 'Besøk / årsak (valgfritt)' : 'Hva gjelder det?'}</Label>
                  <Input id="health-title" maxLength={200} list={form.kind === 'dna' ? 'health-labs' : undefined} value={form.title} onChange={(e) => set({ title: e.target.value })}
                    placeholder={form.kind === 'dna' ? 'For eksempel MyCatDNA eller Felome' : form.kind === 'vaccination' ? 'Navn på vaksinen' : form.kind === 'veterinary' ? 'For eksempel kontroll hos veterinær' : 'For eksempel HCM-ultralyd'} />
                  <datalist id="health-labs">{DNA_LABS.map((lab) => <option key={lab} value={lab} />)}</datalist>
                </div>
              )}
              <div className="space-y-1">
                <Label htmlFor="health-date">{form.kind === 'vaccination' ? 'Dato gitt' : form.kind === 'passport' ? 'Utstedt dato (valgfritt)' : form.kind === 'veterinary' ? 'Dato for besøket' : 'Dato'}</Label>
                <Input id="health-date" type="date" value={form.date} onChange={(e) => set({ date: e.target.value })} />
              </div>
              {form.kind === 'vaccination' && (
                <div className="space-y-1">
                  <Label htmlFor="health-remind">Påminn meg om ny vaksine (valgfritt)</Label>
                  <div className="flex flex-wrap gap-2">
                    <Input id="health-remind" type="date" className="min-w-0 flex-1" value={form.remindDate} onChange={(e) => set({ remindDate: e.target.value })} />
                    <Button type="button" variant="outline" className="min-h-10" disabled={!form.date} onClick={() => set({ remindDate: monthsAfter(form.date, 12) })}>12 måneder etter</Button>
                    {form.remindDate && <Button type="button" variant="ghost" className="min-h-10" onClick={() => set({ remindDate: '' })}>Fjern</Button>}
                  </div>
                  <p className="text-xs text-muted-foreground">Du velger datoen selv – noen vaksiner har annet intervall enn 12 måneder. Påminnelsen legges i Oppgaver på denne katten.</p>
                </div>
              )}
              {form.kind === 'hd' && (
                <div className="grid grid-cols-2 gap-3">
                  {([['hdLeft', 'Venstre hofte'], ['hdRight', 'Høyre hofte']] as const).map(([field, label]) => (
                    <div key={field} className="space-y-1">
                      <Label htmlFor={`health-${field}`}>{label}</Label>
                      <Select value={form[field] || undefined} onValueChange={(v) => set({ [field]: v })}>
                        <SelectTrigger id={`health-${field}`}><SelectValue placeholder="Velg" /></SelectTrigger>
                        <SelectContent>{Object.entries(HD_GRADES).map(([value, text]) => <SelectItem key={value} value={value}>{text}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  ))}
                </div>
              )}
              {(form.kind === 'dna' || form.kind === 'other' || form.kind === 'veterinary') && (
                <div className="space-y-1">
                  <Label htmlFor="health-result">{form.kind === 'veterinary' ? 'Epikrise / veterinærens oppsummering' : 'Resultat'}</Label>
                  <Textarea id="health-result" rows={form.kind === 'veterinary' ? 6 : 4} maxLength={form.kind === 'veterinary' ? 12000 : 4000} value={form.result} onChange={(e) => set({ result: e.target.value })} placeholder={form.kind === 'dna' ? 'For eksempel PKDef N/N, blodtype A' : form.kind === 'veterinary' ? 'Skriv eller lim inn veterinærens oppsummering av besøket. Du kan også legge ved epikrisen nedenfor.' : ''} />
                </div>
              )}
              <div className="space-y-1">
                <Label htmlFor="health-notes">Notat (valgfritt)</Label>
                <Textarea id="health-notes" rows={2} maxLength={4000} value={form.notes} onChange={(e) => set({ notes: e.target.value })}
                  placeholder={form.kind === 'hd' ? 'For eksempel hvem som leste av bildene' : form.kind === 'vaccination' ? 'For eksempel veterinær eller batchnummer' : ''} />
              </div>
              <div className="space-y-2">
                <Label>Vedlegg (PDF eller bilde)</Label>
                {(draft.keptFiles.length > 0 || draft.newFiles.length > 0) && (
                  <ul className="space-y-1 text-sm">
                    {draft.keptFiles.map((path) => (
                      <li key={path} className="flex items-center gap-2"><Paperclip className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="min-w-0 flex-1 break-all">{healthFileLabel(path)}</span>
                        <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0" aria-label={`Fjern ${healthFileLabel(path)}`} onClick={() => setDraft({ ...draft, keptFiles: draft.keptFiles.filter((p) => p !== path), removedFiles: [...draft.removedFiles, path] })}><X className="h-4 w-4" /></Button></li>
                    ))}
                    {draft.newFiles.map((file, i) => (
                      <li key={`${file.name}-${i}`} className="flex items-center gap-2"><Paperclip className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="min-w-0 flex-1 break-all">{file.name}</span>
                        <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0" aria-label={`Fjern ${file.name}`} onClick={() => setDraft({ ...draft, newFiles: draft.newFiles.filter((_, n) => n !== i) })}><X className="h-4 w-4" /></Button></li>
                    ))}
                  </ul>
                )}
                <Button type="button" variant="outline" className="min-h-11" onClick={() => fileRef.current?.click()}><Paperclip className="mr-2 h-4 w-4" />{form.kind === 'passport' ? 'Legg ved bilde av passet' : form.kind === 'vaccination' ? 'Legg ved vaksinasjonsside' : form.kind === 'veterinary' ? 'Legg ved epikrise' : 'Legg ved rapport'}</Button>
                <input ref={fileRef} type="file" accept="application/pdf,image/*" multiple className="hidden" aria-label="Legg ved rapport" onChange={(e) => addFiles(e.target.files)} />
              </div>
              <PrivacyHint />
              <DialogFooter>
                <Button type="button" variant="outline" disabled={save.isPending} onClick={() => setDraft(null)}>Avbryt</Button>
                <Button type="submit" disabled={save.isPending}>{save.isPending ? 'Lagrer…' : 'Lagre'}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
