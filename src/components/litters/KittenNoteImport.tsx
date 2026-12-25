import { useRef, useState } from 'react';
import { Camera, FileUp, Loader2, ScanText } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useKittenNamesByLitters, useKittensByLitter } from '@/hooks/useKittens';
import { useLitterChoices } from '@/hooks/useLitterChoices';
import { useImportKittenNote, type KittenNoteImportRow } from '@/hooks/useKittenWeights';
import { compressImage } from '@/lib/imageCompress';
import { assignRowLitters } from '@/lib/noteLitters';
import { formatWeights, matchKittenId, parseWeightsText, type NoteRow } from '@/lib/weightNote';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const NEW = '__new__';
const SKIP = '__skip__';
/** Put the row on the kitten with the same name in the chosen litter, else create a new kitten */
const AUTO = '__auto__';
const MAX_PDF_BYTES = 8 * 1024 * 1024;

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Kunne ikke lese filen'));
    reader.readAsDataURL(file);
  });
}

interface ReviewRow {
  label: string;
  /** Litter the row is saved on; null until the breeder chooses one */
  litterId: string | null;
  target: string;
  days: { date: string; text: string }[];
  note: string;
}

interface Props {
  /** Litter the note is opened from; leave out on the litter overview, where every row needs a litter */
  litterId?: string;
  litterName?: string | null;
  birthDate?: string | null;
}

export function KittenNoteImport({ litterId, litterName, birthDate }: Props) {
  const [open, setOpen] = useState(false);
  const [reading, setReading] = useState(false);
  const [rows, setRows] = useState<ReviewRow[] | null>(null);
  const [comment, setComment] = useState<string | null>(null);
  /** True when the note itself named a litter for at least one row */
  const [multi, setMulti] = useState(false);
  const [saving, setSaving] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { data: kittens = [] } = useKittensByLitter(litterId);
  const importNote = useImportKittenNote();
  const { data: choices = [], isLoading: choicesLoading } = useLitterChoices(open);
  const otherLitterIds = [...new Set((rows ?? []).map((r) => r.litterId).filter((id): id is string => !!id && id !== litterId))];
  const otherKittens = useKittenNamesByLitters(otherLitterIds);
  const kittensLoading = otherLitterIds.some((id) => !otherKittens.data?.[id]);

  const kittensOf = (id: string | null) => (!id ? [] : id === litterId ? kittens : otherKittens.data?.[id] ?? []);
  const birthDateOf = (id: string | null) =>
    !id || id === litterId ? birthDate ?? null : choices.find((c) => c.id === id)?.birthDate ?? null;
  const targetOf = (row: ReviewRow) =>
    row.target === AUTO ? matchKittenId(row.label, kittensOf(row.litterId)) ?? NEW : row.target;
  const litterOptions = !litterId || choices.some((c) => c.id === litterId)
    ? choices
    : [{ id: litterId, name: litterName || 'Dette kullet', birthDate: birthDate ?? null, mother: null, father: null }, ...choices];

  const today = format(new Date(), 'yyyy-MM-dd');
  const kittenLabel = (k: { name: string | null }, index: number) => k.name || `Kattunge ${index + 1}`;

  const reset = () => {
    setRows(null);
    setComment(null);
    setMulti(false);
    setReading(false);
  };

  const handleFile = async (file: File | undefined) => {
    if (cameraRef.current) cameraRef.current.value = '';
    if (fileRef.current) fileRef.current.value = '';
    if (!file) return;
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf && !file.type.startsWith('image/')) {
      toast.error('Velg et bilde eller en PDF');
      return;
    }
    if (isPdf && file.size > MAX_PDF_BYTES) {
      toast.error('PDF-en er for stor (maks 8 MB). Del den opp og prøv igjen.');
      return;
    }
    setReading(true);
    try {
      const source = isPdf
        ? { fileData: (await readAsDataUrl(file)).replace(/^data:[^;,]*/, 'data:application/pdf') }
        : { imageData: await compressImage(file, 2200, 0.9) };
      const { data, error } = await supabase.functions.invoke('parse-kitten-note', {
        body: {
          ...source,
          litters: choices.slice(0, 200).map(({ id, name, mother, father, birthDate }) => ({ id, name, mother, father, birthDate })),
          birthDate: birthDate ?? null,
          litterName: litterName ?? null,
          kittens: kittens.map((k) => k.name).filter(Boolean),
        },
      });
      if (error || !data?.success) throw new Error(data?.error || 'Kunne ikke lese notatet');
      const parsed = (data.data?.rows ?? []) as (NoteRow & { litterId?: string | null })[];
      if (!parsed.length) {
        toast.error('Fant ingen kattunger eller vekter i notatet');
        return;
      }
      const rowLitters = assignRowLitters(parsed.map((row) => row.litterId), litterId ?? null, choices.map((c) => c.id));
      setMulti(!litterId || parsed.some((row, i) => !!row.litterId && rowLitters[i] === row.litterId));
      setComment(data.data?.comment ?? null);
      setRows(
        parsed.map((row, i) => ({
          label: row.label,
          litterId: rowLitters[i],
          target: AUTO,
          days: [...row.days]
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((d) => ({ date: d.date, text: formatWeights(d.weights) })),
          note: row.note ?? '',
        })),
      );
    } catch (e) {
      console.error(e);
      toast.error(e instanceof Error ? e.message : 'Kunne ikke lese notatet');
    } finally {
      setReading(false);
    }
  };

  const updateRow = (index: number, patch: Partial<ReviewRow>) =>
    setRows((prev) => prev && prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));

  const updateDay = (rowIndex: number, dayIndex: number, text: string) =>
    setRows(
      (prev) =>
        prev &&
        prev.map((r, i) =>
          i === rowIndex ? { ...r, days: r.days.map((d, j) => (j === dayIndex ? { ...d, text } : d)) } : r,
        ),
    );

  const handleSave = async () => {
    if (!rows || kittensLoading) return;
    const active = rows.filter((r) => r.target !== SKIP);
    if (!active.length) {
      toast.error('Ingenting å lagre');
      return;
    }
    const unplaced = active.find((r) => !r.litterId);
    if (unplaced) {
      toast.error(`Velg kull for «${unplaced.label}», eller hopp over raden`);
      return;
    }
    const byLitter = new Map<string, KittenNoteImportRow[]>();
    for (const r of active) {
      const target = targetOf(r);
      const list = byLitter.get(r.litterId!) ?? [];
      if (target !== NEW && list.some((row) => row.kittenId === target)) {
        toast.error('To rader er satt til samme kattunge');
        return;
      }
      list.push({
        kittenId: target === NEW ? null : target,
        name: r.label,
        days: r.days.map((d) => ({ date: d.date, weights: parseWeightsText(d.text) })),
        note: r.note.trim() || null,
      });
      byLitter.set(r.litterId!, list);
    }
    setSaving(true);
    const saved: string[] = [];
    try {
      for (const [id, payload] of byLitter) {
        await importNote.mutateAsync({ litterId: id, birthDate: birthDateOf(id), rows: payload });
        saved.push(id);
      }
      toast.success(
        `Lagt inn på ${active.length} kattunger${byLitter.size > 1 ? ` i ${byLitter.size} kull` : ''}`,
      );
      setOpen(false);
      reset();
    } catch (e) {
      console.error(e);
      if (saved.length) {
        // Rows already saved must not be saved twice on a new attempt.
        setRows((prev) => prev && prev.filter((r) => !r.litterId || !saved.includes(r.litterId)));
        toast.error('Noen kull ble lagret, men ikke alle. Radene som står igjen er ikke lagret – prøv igjen.');
      } else {
        toast.error('Kunne ikke lagre');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size={litterId ? 'sm' : 'default'} className={litterId ? undefined : 'min-h-11'}>
          <ScanText className="h-4 w-4 mr-2" />
          Les inn notat fra bilde eller PDF
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Les inn notat fra bilde eller PDF</DialogTitle>
          <DialogDescription>
            Ta bilde av et håndskrevet notat, eller last opp et bilde eller en PDF med vekter og notater. Det legges på
            riktig kattunge.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-md border bg-muted/40 p-3 text-sm text-muted-foreground space-y-1" data-testid="note-litter-help">
          <p className="font-medium text-foreground">Appen leser bare det som står i notatet – den gjetter ikke</p>
          <p>
            Gjelder notatet flere kull, må det stå tydelig hvilket kull hver del hører til, for eksempel kullnavnet
            eller navnet på mor som overskrift. Da fordeles notatene på riktig kull.
          </p>
          <p>
            {litterId
              ? 'Står det ikke hvilket kull det gjelder, legges alt på dette kullet. Er bare deler av notatet merket, velger du selv kull for resten.'
              : 'Står det ikke hvilket kull en del gjelder, velger du selv kull for den før du lagrer.'}{' '}
            Du ser alltid over alt før noe lagres.
          </p>
        </div>

        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          data-testid="note-camera-input"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        <input
          ref={fileRef}
          type="file"
          accept="image/*,application/pdf,.pdf"
          className="hidden"
          data-testid="note-file-input"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />

        {!rows && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" className="h-20 flex-col gap-1" disabled={reading || choicesLoading} onClick={() => cameraRef.current?.click()}>
                <Camera className="h-5 w-5" />
                Ta bilde
              </Button>
              <Button type="button" variant="outline" className="h-20 flex-col gap-1" disabled={reading || choicesLoading} onClick={() => fileRef.current?.click()}>
                <FileUp className="h-5 w-5" />
                Last opp bilde eller PDF
              </Button>
            </div>
            {reading && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
                <Loader2 className="h-4 w-4 animate-spin" />
                Leser notatet … dette kan ta opptil et minutt.
              </p>
            )}
          </div>
        )}

        {rows && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Se over før du lagrer. Flere veiinger samme dag skrives med skråstrek (97/94/96). Siste veiing brukes
              som dagens vekt{birthDate || multi ? ', og første veiing på fødselsdagen blir fødselsvekt hvis den mangler' : ''}.
              Veiinger som allerede er registrert beholdes, og like verdier samme dag legges ikke inn to ganger.
            </p>
            {multi && (
              <p className="text-sm rounded-md border p-2" data-testid="note-multi-info">
                Kontroller at hver rad står på riktig kull før du lagrer.
              </p>
            )}
            {comment && (
              <p className="text-sm rounded-md border border-yellow-300 bg-yellow-50 text-yellow-900 p-2">{comment}</p>
            )}
            {rows.map((row, rowIndex) => {
              const rowKittens = kittensOf(row.litterId);
              const rowBirthDate = birthDateOf(row.litterId);
              return (
              <div key={rowIndex} className="rounded-lg border p-3 space-y-2" data-testid="note-row">
                {multi && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm text-muted-foreground">Kull</span>
                    <Select
                      value={row.litterId ?? ''}
                      onValueChange={(id) => updateRow(rowIndex, { litterId: id, target: row.target === SKIP ? SKIP : AUTO })}
                    >
                      <SelectTrigger
                        className={cn('h-9 w-full sm:w-80', !row.litterId && row.target !== SKIP && 'border-destructive')}
                        aria-label={`Kull for ${row.label}`}
                      >
                        <SelectValue placeholder="Velg kull" />
                      </SelectTrigger>
                      <SelectContent>
                        {litterOptions.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                            {c.birthDate ? ` · født ${format(parseISO(c.birthDate), 'dd.MM.yyyy')}` : ''}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{row.label}</span>
                  <span className="text-sm text-muted-foreground">legges på</span>
                  <Select value={targetOf(row)} onValueChange={(target) => updateRow(rowIndex, { target })}>
                    <SelectTrigger className="h-9 w-56" aria-label={`Kattunge for ${row.label}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {rowKittens.map((k, i) => (
                        <SelectItem key={k.id} value={k.id}>
                          {kittenLabel(k, i)}
                        </SelectItem>
                      ))}
                      <SelectItem value={NEW}>Ny kattunge «{row.label}»</SelectItem>
                      <SelectItem value={SKIP}>Hopp over</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {row.target !== SKIP && (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {row.days.map((day, dayIndex) => {
                        const odd = (rowBirthDate && day.date < rowBirthDate) || day.date > today;
                        return (
                          <label key={day.date} className="text-xs space-y-1">
                            <span className={cn('block', odd ? 'text-destructive font-medium' : 'text-muted-foreground')}>
                              {format(parseISO(day.date), 'dd.MM.yyyy')}
                              {rowBirthDate === day.date ? ' (født)' : ''}
                            </span>
                            <Input
                              value={day.text}
                              inputMode="numeric"
                              className="h-9"
                              onChange={(e) => updateDay(rowIndex, dayIndex, e.target.value)}
                            />
                          </label>
                        );
                      })}
                    </div>
                    {row.note !== '' && (
                      <Textarea
                        value={row.note}
                        rows={2}
                        aria-label={`Notat for ${row.label}`}
                        onChange={(e) => updateRow(rowIndex, { note: e.target.value })}
                      />
                    )}
                  </>
                )}
              </div>
              );
            })}
          </div>
        )}

        {rows && (
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={reset} disabled={saving}>
              Nytt notat
            </Button>
            <Button type="button" onClick={handleSave} disabled={saving || kittensLoading}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Lagre på kattungene
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
