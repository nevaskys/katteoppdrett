import { useRef, useState } from 'react';
import { Camera, ImagePlus, Loader2, ScanText } from 'lucide-react';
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
import { useKittensByLitter } from '@/hooks/useKittens';
import { useImportKittenNote, type KittenNoteImportRow } from '@/hooks/useKittenWeights';
import { compressImage } from '@/lib/imageCompress';
import { formatWeights, matchKittenId, parseWeightsText, type NoteRow } from '@/lib/weightNote';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const NEW = '__new__';
const SKIP = '__skip__';

interface ReviewRow {
  label: string;
  target: string;
  days: { date: string; text: string }[];
  note: string;
}

interface Props {
  litterId: string;
  litterName?: string | null;
  birthDate?: string | null;
}

export function KittenNoteImport({ litterId, litterName, birthDate }: Props) {
  const [open, setOpen] = useState(false);
  const [reading, setReading] = useState(false);
  const [rows, setRows] = useState<ReviewRow[] | null>(null);
  const [comment, setComment] = useState<string | null>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { data: kittens = [] } = useKittensByLitter(litterId);
  const importNote = useImportKittenNote();

  const today = format(new Date(), 'yyyy-MM-dd');
  const kittenLabel = (k: { name: string | null }, index: number) => k.name || `Kattunge ${index + 1}`;

  const reset = () => {
    setRows(null);
    setComment(null);
    setReading(false);
  };

  const handleFile = async (file: File | undefined) => {
    if (cameraRef.current) cameraRef.current.value = '';
    if (fileRef.current) fileRef.current.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Velg et bilde (foto eller skjermbilde)');
      return;
    }
    setReading(true);
    try {
      const imageData = await compressImage(file, 2200, 0.9);
      const { data, error } = await supabase.functions.invoke('parse-kitten-note', {
        body: {
          imageData,
          birthDate: birthDate ?? null,
          litterName: litterName ?? null,
          kittens: kittens.map((k) => k.name).filter(Boolean),
        },
      });
      if (error || !data?.success) throw new Error(data?.error || 'Kunne ikke lese bildet');
      const parsed = (data.data?.rows ?? []) as NoteRow[];
      if (!parsed.length) {
        toast.error('Fant ingen kattunger eller vekter i bildet');
        return;
      }
      setComment(data.data?.comment ?? null);
      setRows(
        parsed.map((row) => ({
          label: row.label,
          target: matchKittenId(row.label, kittens) ?? NEW,
          days: [...row.days]
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((d) => ({ date: d.date, text: formatWeights(d.weights) })),
          note: row.note ?? '',
        })),
      );
    } catch (e) {
      console.error(e);
      toast.error(e instanceof Error ? e.message : 'Kunne ikke lese bildet');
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

  const handleSave = () => {
    if (!rows) return;
    const active = rows.filter((r) => r.target !== SKIP);
    const existingTargets = active.filter((r) => r.target !== NEW).map((r) => r.target);
    if (new Set(existingTargets).size !== existingTargets.length) {
      toast.error('To rader er satt til samme kattunge');
      return;
    }
    const payload: KittenNoteImportRow[] = active.map((r) => ({
      kittenId: r.target === NEW ? null : r.target,
      name: r.label,
      days: r.days.map((d) => ({ date: d.date, weights: parseWeightsText(d.text) })),
      note: r.note.trim() || null,
    }));
    if (!payload.length) {
      toast.error('Ingenting å lagre');
      return;
    }
    importNote.mutate(
      { litterId, birthDate: birthDate ?? null, rows: payload },
      {
        onSuccess: () => {
          toast.success(`Lagt inn på ${payload.length} kattunger`);
          setOpen(false);
          reset();
        },
        onError: () => toast.error('Kunne ikke lagre'),
      },
    );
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
        <Button variant="outline" size="sm">
          <ScanText className="h-4 w-4 mr-2" />
          Les inn notat fra bilde
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Les inn notat fra bilde</DialogTitle>
          <DialogDescription>
            Ta bilde av et håndskrevet notat, eller last opp et bilde av vekttabellen. Vektene legges på riktig
            kattunge.
          </DialogDescription>
        </DialogHeader>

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
          accept="image/*"
          className="hidden"
          data-testid="note-file-input"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />

        {!rows && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" className="h-20 flex-col gap-1" disabled={reading} onClick={() => cameraRef.current?.click()}>
                <Camera className="h-5 w-5" />
                Ta bilde
              </Button>
              <Button type="button" variant="outline" className="h-20 flex-col gap-1" disabled={reading} onClick={() => fileRef.current?.click()}>
                <ImagePlus className="h-5 w-5" />
                Last opp bilde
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
              som dagens vekt{birthDate ? ', og første veiing på fødselsdagen blir fødselsvekt' : ''}.
            </p>
            {comment && (
              <p className="text-sm rounded-md border border-yellow-300 bg-yellow-50 text-yellow-900 p-2">{comment}</p>
            )}
            {rows.map((row, rowIndex) => (
              <div key={rowIndex} className="rounded-lg border p-3 space-y-2" data-testid="note-row">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{row.label}</span>
                  <span className="text-sm text-muted-foreground">legges på</span>
                  <Select value={row.target} onValueChange={(target) => updateRow(rowIndex, { target })}>
                    <SelectTrigger className="h-9 w-56" aria-label={`Kattunge for ${row.label}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {kittens.map((k, i) => (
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
                        const odd = (birthDate && day.date < birthDate) || day.date > today;
                        return (
                          <label key={day.date} className="text-xs space-y-1">
                            <span className={cn('block', odd ? 'text-destructive font-medium' : 'text-muted-foreground')}>
                              {format(parseISO(day.date), 'dd.MM.yyyy')}
                              {birthDate === day.date ? ' (født)' : ''}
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
            ))}
          </div>
        )}

        {rows && (
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={reset} disabled={importNote.isPending}>
              Nytt bilde
            </Button>
            <Button type="button" onClick={handleSave} disabled={importNote.isPending}>
              {importNote.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Lagre på kattungene
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
