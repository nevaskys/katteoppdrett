import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Cat, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useLitterById } from '@/hooks/useLittersNew';
import { useKittensByLitter, useUpdateKittenComplication } from '@/hooks/useKittens';
import { useKittenPhotos } from '@/hooks/useKittenPhotos';
import { kittenColors } from '@/lib/kittenColor';
import { kittenWeightSeries } from '@/lib/kittenWeightSeries';
import { cn } from '@/lib/utils';
import { KittenDetailsEditor } from '@/components/kittens/KittenDetailsEditor';
import { KITTEN_STATUS_CLASS, KITTEN_STATUS_LABEL, kittenStatus } from '@/lib/kittenStatus';
import { KittenPhotos } from '@/components/kittens/KittenPhotos';
import { KittenWeightChart } from '@/components/kittens/KittenWeightChart';
import { KittenComplicationTag } from '@/components/litters/KittenComplicationTag';
import { KeepKittenControl } from '@/components/litters/KeepKittenControl';
import { QuickKittenEditor } from '@/components/litters/QuickKittenEditor';
import { KittenWeightEditor } from '@/components/litters/KittenWeightEditor';
import { KittenWeightTracker } from '@/components/litters/KittenWeightTracker';
import { KittenNoteImport } from '@/components/litters/KittenNoteImport';

const genderLabel = (gender: string | null) => (gender === 'male' ? '♂ Hann' : gender === 'female' ? '♀ Hunn' : 'Kjønn ukjent');

export default function LitterKittens() {
  const { id } = useParams<{ id: string }>();
  const [params, setParams] = useSearchParams();
  const { data: litter, isLoading: litterLoading } = useLitterById(id);
  const { data: kittens = [], isLoading: kittensLoading, isError } = useKittensByLitter(id);
  const { data: photos, isLoading: photosLoading } = useKittenPhotos(kittens);
  const updateComplication = useUpdateKittenComplication();

  if (litterLoading || kittensLoading) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  }
  if (!litter || isError) {
    return (
      <div className="empty-state">
        <p>{isError ? 'Kunne ikke hente kattungene. Prøv igjen.' : 'Kull ikke funnet'}</p>
        <Button asChild className="mt-4"><Link to="/litters">Tilbake til Kull</Link></Button>
      </div>
    );
  }

  const colors = kittenColors(kittens);
  const selectedIndex = Math.max(0, kittens.findIndex((k) => k.id === params.get('kitten')));
  const selected = kittens[selectedIndex];
  const nameOf = (i: number) => kittens[i].name || `Kattunge ${i + 1}`;
  const select = (kittenId: string) =>
    setParams((prev) => { const next = new URLSearchParams(prev); next.set('kitten', kittenId); return next; }, { replace: true });

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild aria-label="Tilbake til kullet">
          <Link to={`/litters/${litter.id}`}><ArrowLeft className="h-5 w-5" /></Link>
        </Button>
        <div className="min-w-0">
          <h1 className="page-title">Kattunger</h1>
          <p className="text-sm text-muted-foreground">Kull {litter.name}</p>
        </div>
      </div>

      {kittens.length === 0 ? (
        <div className="rounded-lg border border-dashed bg-card py-10 text-center">
          <Cat className="mx-auto h-10 w-10 text-muted-foreground/50" />
          <p className="mt-2 mb-4 text-sm text-muted-foreground">Ingen kattunger registrert ennå</p>
          <QuickKittenEditor litterId={litter.id} />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6" role="tablist" aria-label="Velg kattunge">
            {kittens.map((kitten, i) => {
              const cover = photos?.[kitten.id]?.[0];
              const series = kittenWeightSeries(kitten, litter.birthDate);
              const latest = series[series.length - 1];
              return (
                <button
                  key={kitten.id}
                  type="button"
                  role="tab"
                  aria-selected={i === selectedIndex}
                  onClick={() => select(kitten.id)}
                  className={cn(
                    'min-w-0 rounded-lg border bg-card p-2 text-center transition-colors',
                    i === selectedIndex ? 'border-primary ring-2 ring-primary/40' : 'hover:bg-accent/50',
                  )}
                >
                  <div className="mx-auto aspect-square w-full max-w-24 overflow-hidden rounded-md border-2" style={{ borderColor: colors[i] }}>
                    {cover ? (
                      <img src={cover.url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-muted/40">
                        <Cat className="h-8 w-8" style={{ color: colors[i] }} />
                      </div>
                    )}
                  </div>
                  <p className="mt-1 truncate text-sm font-medium">{nameOf(i)}</p>
                  <p className="text-xs text-muted-foreground">
                    {kitten.gender === 'male' ? '♂' : kitten.gender === 'female' ? '♀' : ''} {latest ? `${latest.weight} g` : ''}
                  </p>
                </button>
              );
            })}
          </div>

          {selected && (
            <div className="space-y-4" role="tabpanel">
              <section className="rounded-lg border bg-card p-4 sm:p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold break-words">{nameOf(selectedIndex)}</h2>
                  <span className="text-sm text-muted-foreground">{genderLabel(selected.gender)}</span>
                  {!selected.complication_type && (
                    <Badge variant="secondary" className={KITTEN_STATUS_CLASS[kittenStatus(selected.status)]}>
                      {KITTEN_STATUS_LABEL[kittenStatus(selected.status)]}
                    </Badge>
                  )}
                  <KittenComplicationTag
                    value={selected.complication_type}
                    onChange={(value) =>
                      updateComplication.mutate(
                        { kittenId: selected.id, complicationType: value },
                        {
                          onSuccess: () => toast.success(value ? 'Komplikasjon lagt til' : 'Komplikasjon fjernet'),
                          onError: () => toast.error('Kunne ikke oppdatere'),
                        },
                      )
                    }
                  />
                </div>
                <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                  {selected.color && <div><dt className="text-muted-foreground">Farge</dt><dd>{selected.color}</dd></div>}
                  {selected.ems_code && <div><dt className="text-muted-foreground">EMS-kode</dt><dd>{selected.ems_code}</dd></div>}
                  {selected.birth_weight && <div><dt className="text-muted-foreground">Fødselsvekt</dt><dd>{selected.birth_weight} g</dd></div>}
                  {selected.reserved_by && <div><dt className="text-muted-foreground">Interessert / kjøper</dt><dd>{selected.reserved_by}</dd></div>}
                  {selected.notes && <div className="sm:col-span-2"><dt className="text-muted-foreground">Notater</dt><dd className="whitespace-pre-wrap">{selected.notes}</dd></div>}
                </dl>
                <div className="mt-3 flex flex-wrap gap-2">
                  <KittenDetailsEditor key={selected.id} kitten={selected} />
                  {!selected.complication_type && (
                    <KeepKittenControl id={selected.id} name={selected.name} gender={selected.gender} status={selected.status} />
                  )}
                </div>
              </section>

              <section className="rounded-lg border bg-card p-4 sm:p-6">
                <h2 className="mb-3 text-lg font-semibold">Bilder</h2>
                <KittenPhotos
                  key={selected.id}
                  kittenId={selected.id}
                  kittenName={nameOf(selectedIndex)}
                  photos={photos?.[selected.id] ?? []}
                  loading={photosLoading}
                />
              </section>

              <section className="rounded-lg border bg-card p-4 sm:p-6">
                <h2 className="mb-3 text-lg font-semibold">Vektutvikling</h2>
                <KittenWeightChart series={kittenWeightSeries(selected, litter.birthDate)} color={colors[selectedIndex]} />
              </section>
            </div>
          )}

          <section className="rounded-lg border bg-card p-4">
            <h2 className="mb-3 text-lg font-semibold">Hele kullet</h2>
            <div className="flex flex-wrap gap-2">
              <QuickKittenEditor litterId={litter.id} />
              <KittenWeightEditor litterId={litter.id} birthDate={litter.birthDate} />
              <KittenNoteImport litterId={litter.id} litterName={litter.name} birthDate={litter.birthDate} />
              <KittenWeightTracker litterId={litter.id} birthDate={litter.birthDate} />
            </div>
          </section>
        </>
      )}
    </div>
  );
}
