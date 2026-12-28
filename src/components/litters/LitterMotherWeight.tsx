import { useFosterAccess } from '@/hooks/useFosterAccess';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { format } from 'date-fns';
import { ChevronDown, Scale } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PrivacyHint } from '@/components/PrivacyHint';
import { MotherWeightLog } from './MotherWeightLog';
import { useUpdateLitterNew } from '@/hooks/useLittersNew';
import { Litter, MotherWeightEntry } from '@/types/litter';
import { motherWeightDayLabel } from '@/lib/motherWeightDates';
import { deleteCatWeight, useCatWeightEntries, useRefreshCatWeights, writeCatWeight } from '@/hooks/useCatWeightEntries';
import { SharedCatWeight } from '@/lib/sharedCatWeights';
import { MotherWeightCurve } from './MotherWeightCurve';

export function LitterMotherWeight({ litter, compact = false }: { litter: Litter; compact?: boolean }) {
  return litter.motherId ? <SharedMotherWeight litter={litter} compact={compact} /> : <LegacyMotherWeight litter={litter} compact={compact} />;
}

function MotherWeightContainer({ compact, summary, children }: { compact: boolean; summary: string; children: React.ReactNode }) {
  if (!compact) {
    return <section className="bg-card border rounded-lg p-4 min-w-0" aria-label="Vekt på mor">{children}</section>;
  }
  return (
    <details className="group rounded-lg border bg-card/50 px-4 py-2 min-w-0" aria-label="Vekt på mor">
      <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 text-sm text-muted-foreground hover:text-foreground">
        <span className="flex items-center gap-2 min-w-0">
          <Scale className="h-4 w-4 shrink-0" />
          <span className="truncate">Vekt på mor · {summary}</span>
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <div className="pt-3 pb-2">{children}</div>
    </details>
  );
}

function SharedMotherWeight({ litter, compact }: { litter: Litter; compact: boolean }) {
  const { isFoster } = useFosterAccess();
  const { data: rows = [], isLoading, isError, refetch } = useCatWeightEntries(litter.motherId);
  const refresh = useRefreshCatWeights();
  const [draft, setDraft] = useState<{ original: SharedCatWeight[]; entries: MotherWeightEntry[] } | null>(null);
  const entries = rows.filter(row => row.weight_kg !== null).map(row => ({ id: row.id, date: row.entry_date, weight: Math.round(row.weight_kg! * 1000), notes: row.notes ?? undefined, sourceLitterId: row.sourceLitterId }));
  const latest = entries[0];
  const save = useMutation({
    mutationFn: async () => {
      if (!draft) return;
      for (const entry of draft.entries) {
        const original = draft.original.find(row => row.id === entry.id);
        if (original && (original.entry_date !== entry.date || Math.round(original.weight_kg! * 1000) !== entry.weight || (original.notes ?? '') !== (entry.notes ?? ''))) {
          await writeCatWeight(litter.motherId!, { date: entry.date, weight: String(entry.weight / 1000), notes: entry.notes ?? '' }, original);
        } else if (!original) {
          await writeCatWeight(litter.motherId!, { date: entry.date, weight: String(entry.weight / 1000), notes: entry.notes ?? '', newId: entry.id });
        }
      }
      for (const row of draft.original) {
        if (row.weight_kg !== null && !draft.entries.some(entry => entry.id === row.id)) await deleteCatWeight(litter.motherId!, row);
      }
    },
    onSuccess: () => { refresh(); setDraft(null); toast.success('Vekt på mor lagret'); },
    onError: () => { refresh(); toast.error('Kunne ikke lagre hele vektloggen. Kontroller registreringene før du prøver igjen.'); },
  });
  const summary = isLoading
    ? 'henter…'
    : latest
      ? `${latest.weight.toLocaleString('nb-NO')} g (${format(new Date(`${latest.date}T12:00:00`), 'dd.MM.yyyy')})`
      : 'ingen veiinger ennå';

  return (
    <MotherWeightContainer compact={compact} summary={summary}>
      {!compact && <h2 className="text-lg font-semibold flex items-center gap-2"><Scale className="h-5 w-5 text-muted-foreground" />Vekt på mor</h2>}
      <p className="text-sm text-muted-foreground mt-1">Samme vektlogg vises på katten og kullene hennes.</p>
      {isLoading ? <p className="my-3 text-sm text-muted-foreground">Henter vektloggen…</p> : isError ? <div className="my-3"><p className="text-sm text-destructive">Kunne ikke hente vektloggen.</p><Button type="button" variant="outline" onClick={() => refetch()}>Prøv igjen</Button></div> : latest ? (
        <div className="my-3">
          <p className="text-2xl font-semibold">{latest.weight.toLocaleString('nb-NO')} g</p>
          <p className="text-sm text-muted-foreground">Siste veiing: {format(new Date(`${latest.date}T12:00:00`), 'dd.MM.yyyy')}</p>
          <p className="text-sm text-muted-foreground">{motherWeightDayLabel(latest.date, litter.matingDateFrom || litter.matingDate, litter.birthDate)}</p>
          <p className="text-xs text-muted-foreground mt-1">{entries.length} {entries.length === 1 ? 'registrering' : 'registreringer'}</p>
        </div>
      ) : <p className="my-3 text-sm text-muted-foreground">Ingen vektregistreringer ennå</p>}
      {!isLoading && !isError && <MotherWeightCurve motherId={litter.motherId!} litter={{ id: litter.id, name: litter.name, matingDate: litter.matingDateFrom || litter.matingDate, birthDate: litter.birthDate }} weights={entries} />}
      <Button type="button" variant="outline" className="min-h-11" disabled={isLoading || isError} onClick={() => setDraft({ original: rows, entries })}>Registrer vekt på mor</Button>
      <Dialog open={draft !== null} onOpenChange={open => { if (!open && !save.isPending) setDraft(null); }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Vekt på mor</DialogTitle><DialogDescription>Veiinger vises også på katten. Dagene regnes fra første parring og fødselsdato, hvis disse er registrert. Trykk Lagre for å lagre.</DialogDescription></DialogHeader>
          {draft && <fieldset disabled={save.isPending} className="min-w-0"><MotherWeightLog canDelete={!isFoster} entries={draft.entries} onChange={entries => setDraft({ ...draft, entries })} matingDate={litter.matingDateFrom || litter.matingDate} birthDate={litter.birthDate} /></fieldset>}
          <PrivacyHint shared />
          <DialogFooter><Button type="button" variant="outline" disabled={save.isPending} onClick={() => setDraft(null)}>Avbryt</Button><Button type="button" disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? 'Lagrer…' : 'Lagre'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </MotherWeightContainer>
  );
}

function LegacyMotherWeight({ litter, compact }: { litter: Litter; compact: boolean }) {
  const { isFoster } = useFosterAccess();
  const [draft, setDraft] = useState<MotherWeightEntry[] | null>(null);
  const update = useUpdateLitterNew();
  const entries = [...(litter.motherWeightLog ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const latest = entries[0];
  const summary = latest
    ? `${latest.weight.toLocaleString('nb-NO')} g (${format(new Date(`${latest.date}T12:00:00`), 'dd.MM.yyyy')})`
    : 'ingen veiinger ennå';

  return (
    <MotherWeightContainer compact={compact} summary={summary}>
      {!compact && <h2 className="text-lg font-semibold flex items-center gap-2"><Scale className="h-5 w-5 text-muted-foreground" />Vekt på mor</h2>}
      <p className="text-sm text-muted-foreground mt-1">Følg vekten under drektighet og dieperioden.</p>
      {latest ? (
        <div className="my-3">
          <p className="text-2xl font-semibold">{latest.weight.toLocaleString('nb-NO')} g</p>
          <p className="text-sm text-muted-foreground">Siste veiing: {format(new Date(`${latest.date}T12:00:00`), 'dd.MM.yyyy')}</p>
          <p className="text-sm text-muted-foreground">{motherWeightDayLabel(latest.date, litter.matingDateFrom || litter.matingDate, litter.birthDate)}</p>
          <p className="text-xs text-muted-foreground mt-1">{entries.length} {entries.length === 1 ? 'registrering' : 'registreringer'}</p>
        </div>
      ) : <p className="my-3 text-sm text-muted-foreground">Ingen vektregistreringer ennå</p>}
      <Button type="button" variant="outline" className="min-h-11" onClick={() => setDraft(entries)}>Registrer vekt på mor</Button>
      <Dialog open={draft !== null} onOpenChange={(open) => { if (!open && !update.isPending) setDraft(null); }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Vekt på mor</DialogTitle>
            <DialogDescription>Legg til veiinger med dato under drektighet og dieperioden. Trykk Lagre for å lagre vektloggen på dette kullet.</DialogDescription>
          </DialogHeader>
          {draft && <fieldset disabled={update.isPending} className="min-w-0"><MotherWeightLog canDelete={!isFoster} entries={draft} onChange={setDraft} matingDate={litter.matingDateFrom || litter.matingDate} birthDate={litter.birthDate} /></fieldset>}
          <PrivacyHint shared />
          <DialogFooter>
            <Button type="button" variant="outline" disabled={update.isPending} onClick={() => setDraft(null)}>Avbryt</Button>
            <Button type="button" disabled={update.isPending} onClick={() => {
              if (!draft) return;
              update.mutate({ id: litter.id, motherWeightLog: draft }, {
                onSuccess: () => { setDraft(null); toast.success('Vekt på mor lagret'); },
                onError: () => toast.error('Kunne ikke lagre vekt på mor. Prøv igjen.'),
              });
            }}>{update.isPending ? 'Lagrer…' : 'Lagre'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MotherWeightContainer>
  );
}