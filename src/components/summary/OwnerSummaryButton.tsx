import { useEffect, useMemo, useRef, useState } from 'react';
import { format } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { Download, FileText, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useCat } from '@/hooks/useCats';
import { useProfile } from '@/hooks/useProfile';
import { DbKitten } from '@/hooks/useKittens';
import { useKittenPhotos } from '@/hooks/useKittenPhotos';
import { deliverFile } from '@/lib/download';
import { isDeadKitten } from '@/lib/kittenCounts';
import {
  buildOwnerSummary, DEFAULT_SUMMARY_OPTIONS, selectableNotes, summaryFileName, SummaryInput, SummaryOptions,
} from '@/lib/ownerSummary';
import type { SummaryPhoto } from '@/lib/ownerSummaryPdf';

interface Props {
  litter: { id: string; name: string; birthDate: string | null; motherId: string | null; fatherId: string | null; externalFatherName: string | null };
  /** Every kitten of the litter, in list order. */
  kittens: DbKitten[];
  /** Summarise this kitten only; without it the whole litter. */
  kittenId?: string;
  size?: 'sm' | 'default';
}

type Toggle = Exclude<keyof SummaryOptions, 'noteIds'>;

async function loadPhoto(url: string): Promise<SummaryPhoto> {
  const blob = await (await fetch(url)).blob();
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = objectUrl;
    await img.decode();
    const scale = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return { dataUrl: canvas.toDataURL('image/jpeg', 0.85), width: canvas.width, height: canvas.height };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function OwnerSummaryButton({ litter, kittens, kittenId, size = 'sm' }: Props) {
  const [open, setOpen] = useState(false);
  const hasSubject = kittenId ? kittens.some((k) => k.id === kittenId) : kittens.some((k) => !isDeadKitten(k));
  if (!hasSubject) return null;
  return (
    <>
      <Button variant="outline" size={size} className="min-h-11" onClick={() => setOpen(true)}>
        <FileText className="mr-2 h-4 w-4" />Sammendrag til ny eier
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          {open && <SummaryDialog litter={litter} kittens={kittens} kittenId={kittenId} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

function SummaryDialog({ litter, kittens, kittenId }: Props) {
  const [options, setOptions] = useState<SummaryOptions>(DEFAULT_SUMMARY_OPTIONS);
  const [file, setFile] = useState<{ blob: Blob; name: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const photoCache = useRef(new Map<string, Promise<SummaryPhoto | undefined>>());
  const { profile, loading: profileLoading } = useProfile();
  const mother = useCat(litter.motherId || undefined);
  const father = useCat(litter.fatherId || undefined);
  const subjects = useMemo(() => kittens.filter((k) => (kittenId ? k.id === kittenId : !isDeadKitten(k))), [kittens, kittenId]);
  const ids = subjects.map((k) => k.id);
  const parentIds = [litter.motherId, litter.fatherId].filter((v): v is string => !!v);
  const photos = useKittenPhotos(kittens);

  const notes = useQuery({
    queryKey: ['kitten-notes-summary', ids],
    queryFn: async () => {
      const { data, error } = await supabase.from('kitten_notes').select('id, kitten_id, note_date, note, category')
        .in('kitten_id', ids).order('note_date', { ascending: false }).order('id').limit(1000);
      if (error) throw error;
      return data ?? [];
    },
  });
  const health = useQuery({
    queryKey: ['cat-health-summary', parentIds],
    enabled: parentIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.from('cat_health_records').select('cat_id, kind, record_date, title, result, hd_left, hd_right')
        .in('cat_id', parentIds).order('record_date', { ascending: false, nullsFirst: false }).order('id').limit(1000);
      if (error) throw error;
      return data ?? [];
    },
  });

  const loading = profileLoading || notes.isLoading || mother.isLoading || father.isLoading || health.isLoading || photos.isLoading;
  const loadError = notes.isError || mother.isError || father.isError || health.isError;

  const input: SummaryInput | null = useMemo(() => (loading || loadError ? null : {
    litter, kittens, kittenId,
    mother: mother.data ?? null, father: father.data ?? null, externalFatherName: litter.externalFatherName,
    health: health.data ?? [], notes: notes.data ?? [], breeder: profile,
    today: format(new Date(), 'yyyy-MM-dd'),
  }), [loading, loadError, litter, kittens, kittenId, mother.data, father.data, health.data, notes.data, profile]);

  const noteChoices = input ? selectableNotes(input) : [];
  const hasPhoto = subjects.some((k) => photos.data?.[k.id]?.[0]);
  const hasContact = !!profile && [profile.cattery_name, profile.contact_email, profile.contact_phone, profile.website].some((v) => v?.trim());
  const hasHealth = (health.data ?? []).some((h) => h.kind !== 'vaccination');

  // The PDF is made ahead of the click, so the download starts directly from the tap (required on iPhone).
  useEffect(() => {
    if (!input) return;
    let cancelled = false;
    setFile(null);
    setFailed(false);
    (async () => {
      const summary = buildOwnerSummary(input, options);
      const pictures: Record<string, SummaryPhoto | undefined> = {};
      if (options.photo) {
        await Promise.all(summary.kittens.map(async (k) => {
          const url = photos.data?.[k.id]?.[0]?.url;
          if (!url) return;
          if (!photoCache.current.has(url)) photoCache.current.set(url, loadPhoto(url).catch(() => undefined));
          pictures[k.id] = await photoCache.current.get(url);
        }));
      }
      const { buildSummaryPdf } = await import('@/lib/ownerSummaryPdf');
      const blob = buildSummaryPdf(summary, pictures);
      if (!cancelled) setFile({ blob, name: summaryFileName(summary) });
    })().catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [input, options, photos.data]);

  const toggle = (key: Toggle, label: string, hint?: string) => (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
      <Checkbox className="mt-0.5" checked={options[key]} onCheckedChange={(v) => setOptions((o) => ({ ...o, [key]: v === true }))} />
      <span className="text-sm">{label}{hint && <span className="block text-xs text-muted-foreground">{hint}</span>}</span>
    </label>
  );
  const subject = kittenId ? (subjects[0]?.name || `Kattunge ${kittens.findIndex((k) => k.id === kittenId) + 1}`) : `Kull ${litter.name}`;

  return (
    <>
      <DialogHeader>
        <DialogTitle>Sammendrag til ny eier</DialogTitle>
        <DialogDescription>
          {subject}. Navn, kjønn, fødselsdato, pelsfarge og fødselsvekt er alltid med. Velg hva mer som skal følge med.
        </DialogDescription>
      </DialogHeader>

      {loading ? <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Henter opplysninger…</p>
        : loadError ? <p className="text-sm text-destructive">Kunne ikke hente opplysningene. Lukk vinduet og prøv igjen.</p> : (
          <div className="space-y-4">
            <fieldset>
              <legend className="mb-1 text-sm font-semibold">Ta med</legend>
              <div className="divide-y divide-border">
                {toggle('parents', 'Foreldre', 'Navn, rase, farge, EMS-kode, registreringsnummer og fødselsdato')}
                {toggle('weights', 'Vektutvikling', 'Kurve og alle veiinger')}
                {toggle('care', 'Ormkur, vaksiner og annen oppfølging')}
                {hasPhoto && toggle('photo', kittenId ? 'Bilde av kattungen' : 'Bilde av hver kattunge')}
                {hasContact && toggle('contact', 'Oppdretterens navn og kontaktopplysninger')}
                {hasHealth && options.parents && toggle('parentHealth', 'Helserapporter for foreldrene', 'DNA, HD og andre funn med resultat – uten egne notater og vedlegg')}
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-1 text-sm font-semibold">Notater</legend>
              {noteChoices.length === 0 ? <p className="text-sm text-muted-foreground">Ingen notater registrert.</p> : (
                <>
                  <p className="text-xs text-muted-foreground">Ingen notater følger med før du krysser av for dem.</p>
                  <ul className="divide-y divide-border">
                    {noteChoices.map((n) => (
                      <li key={n.id}>
                        <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
                          <Checkbox
                            className="mt-0.5"
                            checked={options.noteIds.includes(n.id)}
                            onCheckedChange={(v) => setOptions((o) => ({ ...o, noteIds: v === true ? [...o.noteIds, n.id] : o.noteIds.filter((id) => id !== n.id) }))}
                          />
                          <span className="min-w-0 text-sm">
                            <span className="block text-xs text-muted-foreground">{[!kittenId && n.kittenName, n.date || 'Uten dato'].filter(Boolean).join(' · ')}</span>
                            <span className="line-clamp-3 whitespace-pre-wrap break-words">{n.text}</span>
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </fieldset>

            <p className="text-xs text-muted-foreground">Kjøper, status og opplysninger om komplikasjoner tas aldri med.</p>
            {failed && <p className="text-sm text-destructive">Kunne ikke lage PDF-en. Prøv igjen.</p>}
          </div>
        )}

      <DialogFooter>
        <Button
          className="min-h-11"
          disabled={!file}
          onClick={() => { if (file) deliverFile(file.blob, file.name).catch(() => toast.error('Kunne ikke laste ned PDF-en.')); }}
        >
          {file || failed || loadError ? <Download className="mr-2 h-4 w-4" /> : <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {file || failed || loadError ? 'Last ned PDF' : 'Lager PDF…'}
        </Button>
      </DialogFooter>
    </>
  );
}
