import { useFosterAccess } from '@/hooks/useFosterAccess';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowLeft, BookOpen, CheckCircle2, Circle, ClipboardPlus, Loader2, Phone, Plus, Timer, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { BirthGuide } from '@/components/litters/BirthGuide';
import { PrivacyHint } from '@/components/PrivacyHint';
import { useLitterById } from '@/hooks/useLittersNew';
import { useProfile } from '@/hooks/useProfile';
import { useCompleteBirth, useSaveBirthLog, whenBirthLogSaved } from '@/hooks/useBirthLog';
import type { Litter } from '@/types/litter';
import {
  BIRTH_COMPLICATION_LABELS, PRESENTATION_LABELS, birthDateOf, birthSummary, clockTime, formatClock,
  formatDuration, gestationDay, registerPlacenta,
  type BirthComplication, type BirthKitten, type BirthLog, type Presentation,
} from '@/lib/birthLog';

const NONE = 'none';
const toInput = (iso: string | null) => (iso ? format(new Date(iso), "yyyy-MM-dd'T'HH:mm") : '');
const fromInput = (value: string) => (value ? new Date(value).toISOString() : null);
const nowIso = () => new Date().toISOString();
const genderLabel = (gender: BirthKitten['gender']) => (gender === 'female' ? 'Hunn' : gender === 'male' ? 'Hann' : 'Ukjent kjønn');
const dayTime = (iso: string) => format(new Date(iso), 'dd.MM. HH:mm');

const STATUS_LABEL = { not_started: 'Ikke startet', ongoing: 'Pågående', finished: 'Avsluttet' } as const;

function newKitten(): BirthKitten {
  return {
    id: crypto.randomUUID(), bornAt: nowIso(), gender: null, presentation: null, weight: null,
    placentaAt: null, firstNursingAt: null, complicationType: null, complicationNotes: null,
  };
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-lg border bg-card p-3">
      <p className="text-xl font-semibold text-primary">{value}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

/** One time with a «Nå» shortcut; an empty value clears it. */
function TimeField({ id, label, value, onChange, disabled }: {
  id: string; label: string; value: string | null; onChange: (iso: string | null) => void; disabled?: boolean;
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <Input id={id} type="datetime-local" className="min-h-11" value={toInput(value)} disabled={disabled}
          onChange={e => onChange(fromInput(e.target.value))} />
        {!disabled && (
          <Button type="button" variant="outline" className="min-h-11 shrink-0" aria-label={`${label}: nå`} onClick={() => onChange(nowIso())}>
            Nå
          </Button>
        )}
      </div>
    </div>
  );
}

function KittenDialog({ kitten, number, onSave, onDelete, onClose }: {
  kitten: BirthKitten; number: number; onSave: (kitten: BirthKitten) => void; onDelete?: () => void; onClose: () => void;
}) {
  const [draft, setDraft] = useState(kitten);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const set = (patch: Partial<BirthKitten>) => setDraft(prev => ({ ...prev, ...patch }));
  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-w-lg max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Kattunge nr. {number}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <TimeField id="kitten-born" label="Fødselstidspunkt" value={draft.bornAt} onChange={v => v && set({ bornAt: v })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="kitten-gender">Kjønn</Label>
              <Select value={draft.gender ?? NONE} onValueChange={v => set({ gender: v === NONE ? null : (v as 'male' | 'female') })}>
                <SelectTrigger id="kitten-gender" className="min-h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Ukjent</SelectItem>
                  <SelectItem value="female">Hunn</SelectItem>
                  <SelectItem value="male">Hann</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="kitten-weight">Fødselsvekt (gram)</Label>
              <Input id="kitten-weight" type="number" inputMode="numeric" min={1} max={999} className="min-h-11"
                value={draft.weight ?? ''} onChange={e => set({ weight: e.target.value ? Math.round(Number(e.target.value)) : null })} />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="kitten-presentation">Fosterstilling</Label>
            <Select value={draft.presentation ?? NONE} onValueChange={v => set({ presentation: v === NONE ? null : (v as Presentation) })}>
              <SelectTrigger id="kitten-presentation" className="min-h-11"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Ikke registrert</SelectItem>
                {(Object.keys(PRESENTATION_LABELS) as Presentation[]).map(key => (
                  <SelectItem key={key} value={key}>{PRESENTATION_LABELS[key]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-3 min-h-11">
            <Checkbox id="kitten-placenta" checked={!!draft.placentaAt}
              onCheckedChange={checked => set({ placentaAt: checked ? nowIso() : null })} />
            <Label htmlFor="kitten-placenta">Morkaken har kommet</Label>
          </div>
          <TimeField id="kitten-nursing" label="Første diegivning" value={draft.firstNursingAt} onChange={v => set({ firstNursingAt: v })} />
          <div className="space-y-1">
            <Label htmlFor="kitten-complication">Komplikasjon / død</Label>
            <Select value={draft.complicationType ?? NONE}
              onValueChange={v => set({ complicationType: v === NONE ? null : (v as BirthComplication) })}>
              <SelectTrigger id="kitten-complication" className="min-h-11"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Ingen</SelectItem>
                {(Object.keys(BIRTH_COMPLICATION_LABELS) as BirthComplication[]).map(key => (
                  <SelectItem key={key} value={key}>{BIRTH_COMPLICATION_LABELS[key]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {draft.complicationType && (
            <div className="space-y-1">
              <Label htmlFor="kitten-complication-notes">Beskriv komplikasjonen</Label>
              <Textarea id="kitten-complication-notes" value={draft.complicationNotes ?? ''}
                onChange={e => set({ complicationNotes: e.target.value || null })} />
              <PrivacyHint shared />
            </div>
          )}
        </div>
        <DialogFooter className="gap-2 sm:justify-between">
          {onDelete ? (
            <Button type="button" variant="ghost" className="min-h-11 text-destructive" 
              onClick={() => (confirmDelete ? onDelete() : setConfirmDelete(true))}>
              <Trash2 className="h-4 w-4 mr-2" /> {confirmDelete ? 'Trykk igjen for å fjerne' : 'Fjern kattungen'}
            </Button>
          ) : <span />}
          <Button type="button" className="min-h-11" onClick={() => onSave(draft.complicationType ? draft : { ...draft, complicationNotes: null })}>
            Lagre kattunge
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function BirthModeEditor({ litter }: { litter: Litter }) {
  // Initialised once from the loaded litter: a background refetch never resets what is being registered.
  const [log, setLog] = useState<BirthLog>(litter.birthLog);
  const [now, setNow] = useState(() => new Date());
  const [editing, setEditing] = useState<{ kitten: BirthKitten; isNew: boolean } | null>(null);
  const save = useSaveBirthLog(litter.id);
  const complete = useCompleteBirth(litter.id);
  const { profile } = useProfile();

  const summary = birthSummary(log, now);
  const readOnly = !!log.endedAt || litter.status !== 'pending';
  const { isFoster } = useFosterAccess();
  const birthDate = birthDateOf(log);
  // Once the birth is over the day is the one the first kitten was born on, not today's.
  const day = gestationDay(
    litter.matingDateFrom || litter.matingDate,
    readOnly && birthDate ? new Date(`${birthDate}T12:00:00`) : now,
  );
  const vetPhone = profile?.vet_phone?.trim() || '';

  useEffect(() => {
    if (summary.status !== 'ongoing') return;
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, [summary.status]);

  const commit = (next: BirthLog) => {
    setLog(next);
    setNow(new Date());
    save.mutate(next, { onError: () => toast.error('Kunne ikke lagre. Sjekk nettforbindelsen – registreringen står fortsatt på skjermen.') });
  };

  const saveKitten = (kitten: BirthKitten) => {
    const exists = log.kittens.some(k => k.id === kitten.id);
    const kittens = (exists ? log.kittens.map(k => (k.id === kitten.id ? kitten : k)) : [...log.kittens, kitten])
      .sort((a, b) => new Date(a.bornAt).getTime() - new Date(b.bornAt).getTime());
    commit({ ...log, kittens });
    setEditing(null);
  };

  const finish = () => {
    complete.mutate(log, {
      onSuccess: finished => {
        setLog(finished);
        toast.success('Fødselen er avsluttet, og kattungene er lagt inn på kullet');
      },
      onError: () => toast.error('Kunne ikke avslutte fødselen. Ingenting er overført – prøv igjen.'),
    });
  };

  const missingPlacenta = log.kittens.some(k => !k.placentaAt);

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2 min-w-0">
          <Button variant="ghost" size="icon" className="min-h-11 min-w-11 shrink-0" asChild>
            <Link to={`/litters/${litter.id}`} aria-label="Tilbake til kullet"><ArrowLeft className="h-5 w-5" /></Link>
          </Button>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold">Fødselsmodus</h1>
            <p className="text-sm text-muted-foreground break-words">Kull {litter.name}</p>
          </div>
        </div>
        <Badge variant={summary.status === 'ongoing' ? 'default' : 'secondary'} className="shrink-0 mt-2">
          {STATUS_LABEL[summary.status]}
        </Badge>
      </div>

      {!readOnly && (save.isError || save.isPaused) && (
        <div role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 space-y-2">
          <p className="text-sm font-medium">
            {save.isPaused
              ? 'Ingen nettforbindelse. Registreringene lagres når forbindelsen er tilbake – ikke lukk siden.'
              : 'Siste endring er ikke lagret. Registreringene står på skjermen – ikke lukk siden før de er lagret.'}
          </p>
          {!save.isPaused && (
            <Button type="button" variant="outline" className="min-h-11" onClick={() => commit(log)}>Lagre nå</Button>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Stat value={day === null ? '–' : String(day)} label="Drektighetsdag" />
        <Stat value={summary.durationMs === null ? '–' : formatDuration(summary.durationMs)} label="Fødselens varighet" />
        <Stat value={String(summary.born)} label="Fødte kattunger" />
        <Stat value={`${summary.placentas} av ${summary.born}`} label="Registrerte morkaker" />
      </div>
      {day === null && (
        <p className="text-xs text-muted-foreground">Drektighetsdag vises når parringsdato er registrert på kullet.</p>
      )}

      {summary.sinceLastKittenMs !== null && summary.lastBornAt && (
        <div className="rounded-lg bg-foreground text-background p-4" role="timer" aria-label="Tid siden siste kattunge">
          <p className="text-sm">Tid siden siste kattunge</p>
          <p className="text-3xl font-bold tabular-nums">{formatClock(summary.sinceLastKittenMs)}</p>
          <p className="text-sm">Sist født kl. {clockTime(summary.lastBornAt)}</p>
        </div>
      )}

      {log.endedAt && (
        <div className="rounded-lg border bg-accent/40 p-4 space-y-2">
          <p className="font-medium">Fødselen ble avsluttet {dayTime(log.endedAt)}.</p>
          <p className="text-sm text-muted-foreground">Kattungene er lagt inn på kullet med kjønn, fødselsvekt, eventuell komplikasjon og et notat fra fødselen.</p>
          <Button asChild className="min-h-11"><Link to={`/litters/${litter.id}/kittens`}>Gå til kattungene</Link></Button>
        </div>
      )}
      {!log.endedAt && litter.status !== 'pending' && (
        <p className="rounded-lg border p-4 text-sm text-muted-foreground">
          Fødselsmodus brukes på ventende kull. Dette kullet er ikke ventende, så her kan du bare se loggen.
        </p>
      )}

      <section aria-labelledby="birth-log-heading" className="space-y-2">
        <h2 id="birth-log-heading" className="text-lg font-semibold">Fødselslogg</h2>
        {log.kittens.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ingen kattunger er registrert ennå.</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {log.kittens.map((kitten, index) => {
              const row = (
                <>
                  <span className="font-medium">Nr. {index + 1} · {genderLabel(kitten.gender)}</span>
                  <span className="tabular-nums">{clockTime(kitten.bornAt)}</span>
                  <span className="tabular-nums">{kitten.weight ? `${kitten.weight} g` : '–'}</span>
                  <span className="flex items-center gap-1 text-sm text-muted-foreground">
                    {kitten.placentaAt
                      ? <CheckCircle2 className="h-4 w-4 text-green-600" aria-hidden="true" />
                      : <Circle className="h-4 w-4" aria-hidden="true" />}
                    {kitten.placentaAt ? 'Morkake' : 'Mangler morkake'}
                  </span>
                  {(kitten.presentation || kitten.firstNursingAt || kitten.complicationType) && (
                    <span className="col-span-full text-sm text-muted-foreground">
                      {[
                        kitten.presentation ? PRESENTATION_LABELS[kitten.presentation] : null,
                        kitten.firstNursingAt ? `Første diegivning kl. ${clockTime(kitten.firstNursingAt)}` : null,
                        kitten.complicationType ? BIRTH_COMPLICATION_LABELS[kitten.complicationType] : null,
                      ].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </>
              );
              const layout = 'grid w-full grid-cols-2 gap-x-3 gap-y-1 p-3 text-left sm:grid-cols-[1.4fr_0.6fr_0.6fr_1.2fr]';
              return (
                <li key={kitten.id}>
                  {readOnly
                    ? <div className={layout}>{row}</div>
                    : (
                      <button type="button" className={`${layout} min-h-11 hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
                        aria-label={`Endre kattunge nr. ${index + 1}`} onClick={() => setEditing({ kitten, isNew: false })}>
                        {row}
                      </button>
                    )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {!readOnly && (
        <>
          <Button className="w-full min-h-12 text-base" onClick={() => setEditing({ kitten: newKitten(), isNew: true })}>
            <Plus className="h-5 w-5 mr-2" /> Registrer nyfødt kattunge
          </Button>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" className="min-h-14 h-auto whitespace-normal" onClick={() => commit({ ...log, contractions: [...log.contractions, nowIso()] })}>
              <Timer className="h-4 w-4 mr-2 shrink-0" /> Registrer pressveer
            </Button>
            <Button variant="outline" className="min-h-14 h-auto whitespace-normal" disabled={!missingPlacenta}
              onClick={() => commit(registerPlacenta(log, nowIso()))}>
              <ClipboardPlus className="h-4 w-4 mr-2 shrink-0" /> Registrer morkake
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Morkakene telles: en ny morkake føres på første kattunge som mangler en, uansett hvilken kattunge den kom etter.
          </p>
        </>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" className="min-h-14 h-auto whitespace-normal">
              <BookOpen className="h-4 w-4 mr-2 shrink-0" /> Fødselsguide
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle className="sr-only">Fødselsguide</DialogTitle></DialogHeader>
            <BirthGuide weightHref={`/litters/${litter.id}/kittens`} />
          </DialogContent>
        </Dialog>
        {vetPhone ? (
          <Button variant="outline" className="min-h-14 h-auto whitespace-normal border-destructive/40 text-destructive" asChild>
            <a href={`tel:${vetPhone.replace(/[^\d+]/g, '')}`}><Phone className="h-4 w-4 mr-2 shrink-0" /> Veterinærvakt</a>
          </Button>
        ) : (
          <p className="rounded-md border p-2 text-xs text-muted-foreground">
            Veterinærvakt: legg inn nummeret i Fødselsguiden under «Før fødsel», så kan du ringe herfra.
          </p>
        )}
      </div>

      <section aria-labelledby="birth-times-heading" className="space-y-3 rounded-lg border p-4">
        <h2 id="birth-times-heading" className="text-lg font-semibold">Tidspunkter</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <TimeField id="first-signs" label="Første tegn på fødsel" value={log.firstSignsAt} disabled={readOnly}
            onChange={v => commit({ ...log, firstSignsAt: v })} />
          <TimeField id="water-broke" label="Fostervannsavgang" value={log.waterBrokeAt} disabled={readOnly}
            onChange={v => commit({ ...log, waterBrokeAt: v })} />
        </div>
        <div>
          <p className="text-sm font-medium mb-1">Pressveer</p>
          {log.contractions.length === 0 ? (
            <p className="text-sm text-muted-foreground">Ingen registrert.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {log.contractions.map((at, index) => (
                <li key={`${at}-${index}`} className="inline-flex items-center gap-1 rounded-md border pl-3 text-sm tabular-nums">
                  {dayTime(at)}
                  {readOnly || isFoster ? <span className="pr-3" /> : (
                    <Button type="button" variant="ghost" size="icon" className="min-h-11 min-w-11" aria-label={`Fjern pressveer ${dayTime(at)}`}
                      onClick={() => commit({ ...log, contractions: log.contractions.filter((_, i) => i !== index) })}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="space-y-1">
          <Label htmlFor="birth-complications">Komplikasjoner under fødselen</Label>
          <Textarea id="birth-complications" disabled={readOnly} value={log.complications ?? ''}
            onChange={e => setLog(prev => ({ ...prev, complications: e.target.value || null }))}
            onBlur={() => log.complications !== litter.birthLog.complications && commit(log)} />
          {!readOnly && <PrivacyHint shared />}
        </div>
      </section>

      {!readOnly && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="secondary" className="w-full min-h-12" disabled={log.kittens.length === 0 || complete.isPending}>
              {complete.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Avslutt fødsel
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Avslutte fødselen?</AlertDialogTitle>
              <AlertDialogDescription>
                {log.kittens.length} {log.kittens.length === 1 ? 'kattunge legges' : 'kattunger legges'} inn på kullet med kjønn, fødselsvekt,
                komplikasjon og et notat fra fødselen. Kullet blir aktivt med fødselsdato{' '}
                {birthDate ? format(new Date(`${birthDate}T12:00:00`), 'dd.MM.yyyy') : ''}. Etterpå kan loggen bare leses.
                {missingPlacenta && ' Det mangler fortsatt morkake for minst én kattunge.'}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="min-h-11">Fortsett fødselen</AlertDialogCancel>
              <AlertDialogAction className="min-h-11" onClick={finish}>Avslutt og overfør</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      {!readOnly && log.kittens.length === 0 && (
        <p className="text-xs text-muted-foreground">Fødselen kan avsluttes når minst én kattunge er registrert.</p>
      )}

      {editing && (
        <KittenDialog
          kitten={editing.kitten}
          number={editing.isNew ? log.kittens.length + 1 : log.kittens.findIndex(k => k.id === editing.kitten.id) + 1}
          onSave={saveKitten}
          onClose={() => setEditing(null)}
          onDelete={editing.isNew || isFoster ? undefined : () => {
            commit({ ...log, kittens: log.kittens.filter(k => k.id !== editing.kitten.id) });
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

export default function BirthMode() {
  const { id } = useParams<{ id: string }>();
  const { data: litter, isLoading, isFetching, isError, refetch } = useLitterById(id);
  // The editor starts from what is saved: wait for any save still on its way from an earlier visit, read the litter
  // again, and mount only when no read is in flight (a save that just landed restarts the read).
  const [waitedFor, setWaitedFor] = useState<string | null>(null);
  const [readyFor, setReadyFor] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    whenBirthLogSaved(id).then(() => refetch()).finally(() => active && setWaitedFor(id));
    return () => { active = false; };
  }, [id, refetch]);

  useEffect(() => {
    if (id && waitedFor === id && !isFetching) setReadyFor(id);
  }, [id, waitedFor, isFetching]);

  if (id && (isLoading || readyFor !== id)) {
    return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }
  if (isError) {
    return (
      <div className="text-center py-12 space-y-3">
        <p className="text-muted-foreground">Kunne ikke hente kullet. Sjekk nettforbindelsen.</p>
        <Button variant="outline" className="min-h-11" onClick={() => refetch()}>Prøv igjen</Button>
      </div>
    );
  }
  if (!litter) {
    return (
      <div className="text-center py-12 space-y-3">
        <p className="text-muted-foreground">Fant ikke kullet.</p>
        <Button asChild variant="outline"><Link to="/litters">Tilbake til kull</Link></Button>
      </div>
    );
  }
  return <BirthModeEditor key={litter.id} litter={litter} />;
}
