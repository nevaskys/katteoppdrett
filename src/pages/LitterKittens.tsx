import { useFosterAccess } from '@/hooks/useFosterAccess';
import { useEnteredBy } from '@/hooks/useFoster';
import { isDeadKitten, kittenCountLabel } from '@/lib/kittenCounts';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { ArrowLeft, Cat, ChevronRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useLitterById } from '@/hooks/useLittersNew';
import { useKittensByLitter } from '@/hooks/useKittens';
import { useKittenPhotos } from '@/hooks/useKittenPhotos';
import { colorCodeLabel, kittenColors } from '@/lib/kittenColor';
import { ColorCodeDot } from '@/components/kittens/ColorCodeSelect';
import { kittenWeightSeries } from '@/lib/kittenWeightSeries';
import { cn } from '@/lib/utils';
import { KittenDetailsEditor } from '@/components/kittens/KittenDetailsEditor';
import { KittenStatusEditor } from '@/components/kittens/KittenStatusEditor';
import { KITTEN_STATUS_CLASS, KITTEN_STATUS_LABEL, kittenStatus } from '@/lib/kittenStatus';
import { KittenNotesLog } from '@/components/kittens/KittenNotesLog';
import { KittenWeightNotice } from '@/components/kittens/KittenWeightNotice';
import { KittenPhotos } from '@/components/kittens/KittenPhotos';
import { KittenWeightChart } from '@/components/kittens/KittenWeightChart';
import { KittenComplicationTag } from '@/components/litters/KittenComplicationTag';
import { KeepKittenControl } from '@/components/litters/KeepKittenControl';
import { QuickKittenEditor } from '@/components/litters/QuickKittenEditor';
import { KittenWeightEditor } from '@/components/litters/KittenWeightEditor';
import { KittenWeightTracker } from '@/components/litters/KittenWeightTracker';
import { KittenNoteImport } from '@/components/litters/KittenNoteImport';
import { OwnerSummaryButton } from '@/components/summary/OwnerSummaryButton';

const genderLabel = (gender: string | null) => (gender === 'male' ? '♂ Hann' : gender === 'female' ? '♀ Hunn' : 'Kjønn ukjent');

export default function LitterKittens() {
  const { id } = useParams<{ id: string }>();
  const [params] = useSearchParams();
  const { data: litter, isLoading: litterLoading } = useLitterById(id);
  const { data: kittens = [], isLoading: kittensLoading, isFetching, isFetchedAfterMount, isError, refetch } = useKittensByLitter(id, { prepareFromLitter: true });
  const { data: photos, isLoading: photosLoading } = useKittenPhotos(kittens);
  const { isFoster } = useFosterAccess();
  const enteredBy = useEnteredBy();

  // A saved zero count is already complete, even while the empty-list editor refetches. A shorter list
  // left from an earlier visit is not shown before preparation has run again.
  const stillPreparing = isFetching && !isError && kittens.length < (litter?.kittenCount ?? 0) && (kittens.length === 0 || !isFetchedAfterMount);
  if (litterLoading || kittensLoading || stillPreparing) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  }
  if (!litter || isError) {
    return (
      <div className="empty-state">
        <p>{isError ? 'Kunne ikke hente kattungene. Prøv igjen.' : 'Kull ikke funnet'}</p>
        {isError && <Button onClick={() => refetch()} className="mt-4 mr-2">Prøv igjen</Button>}
        <Button asChild className="mt-4"><Link to="/litters">Tilbake til Kull</Link></Button>
      </div>
    );
  }

  const colors = kittenColors(kittens);
  const selectedIndex = kittens.findIndex((k) => k.id === params.get('kitten'));
  const selected = selectedIndex >= 0 ? kittens[selectedIndex] : undefined;
  const nameOf = (i: number) => kittens[i].name || `Kattunge ${i + 1}`;
  const listPath = `/litters/${litter.id}/kittens`;

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild aria-label={selected ? 'Tilbake til alle kattungene' : 'Tilbake til kullet'}>
          <Link to={selected ? listPath : `/litters/${litter.id}`}><ArrowLeft className="h-5 w-5" /></Link>
        </Button>
        <div className="min-w-0">
          <h1 className="page-title">{selected ? nameOf(selectedIndex) : 'Kattunger'}</h1>
          <p className="text-sm text-muted-foreground">Kull {litter.name}</p>
          <p className="text-sm text-muted-foreground">
            {litter.birthDate ? `Født ${format(parseISO(litter.birthDate), 'dd.MM.yyyy')} · ` : ''}
            {kittenCountLabel(kittens.length || litter.kittenCount || 0, kittens.filter(isDeadKitten).length, 'kattunger')}
          </p>
        </div>
      </div>

      {kittens.length === 0 ? (
        <div className="rounded-lg border border-dashed bg-card py-10 text-center">
          <Cat className="mx-auto h-10 w-10 text-muted-foreground/50" />
          <p className="mt-2 mb-4 text-sm text-muted-foreground">Ingen kattunger registrert ennå. Legg inn fødselsdato og antall her.</p>
          <QuickKittenEditor litterId={litter.id} birthDate={litter.birthDate} primary />
        </div>
      ) : (
        <>
          {!selected && (
            <section className="rounded-lg border bg-card p-4" aria-label="Hele kullet">
              <div className="flex flex-wrap gap-2">
                <QuickKittenEditor litterId={litter.id} birthDate={litter.birthDate} primary />
                <KittenWeightEditor litterId={litter.id} birthDate={litter.birthDate} />
                <KittenWeightTracker litterId={litter.id} birthDate={litter.birthDate} />
                <KittenNoteImport litterId={litter.id} litterName={litter.name} birthDate={litter.birthDate} />
                {!isFoster && <OwnerSummaryButton litter={litter} kittens={kittens} />}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Under «Kattunger» legger du inn fødselsdato, antall, fødselsvekt og fargekode.</p>
            </section>
          )}
          {!selected && (
            <>
              <p className="text-sm text-muted-foreground">Vektvarsler og siste ormkur, vaksine og notat vises under hver kattunge. Trykk på kattungen for hele historikken.</p>
              <ul className="divide-y divide-border rounded-lg border bg-card" aria-label="Kattunger i kullet">
                {kittens.map((kitten, i) => {
                  const cover = photos?.[kitten.id]?.[0];
                  const series = kittenWeightSeries(kitten, litter.birthDate);
                  const latest = series[series.length - 1];
                  return (
                    <li key={kitten.id}>
                      <Link to={`${listPath}?kitten=${kitten.id}`} className="flex min-h-16 items-center gap-3 p-3 transition-colors hover:bg-accent/50">
                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md border-2" style={{ borderColor: colors[i] }}>
                          {cover ? (
                            <img src={cover.url} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-muted/40">
                              <Cat className="h-7 w-7" style={{ color: colors[i] }} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="break-words font-medium" style={{ color: colors[i] }}>{nameOf(i)}</p>
                          <p className="flex flex-wrap items-center gap-x-1 text-sm text-muted-foreground">
                            {kitten.color_code && <><ColorCodeDot value={kitten.color_code} />{colorCodeLabel(kitten.color_code)} ·</>}
                            <span>{genderLabel(kitten.gender)}{latest ? ` · ${latest.weight} g` : ''}</span>
                          </p>
                        </div>
                        <div className="ml-1 flex shrink-0 items-center gap-1">
                        {kitten.complication_type ? <KittenComplicationTag value={kitten.complication_type} readOnly /> : (
                          <Badge variant="secondary" className={cn('shrink-0', KITTEN_STATUS_CLASS[kittenStatus(kitten.status)])}>
                            {KITTEN_STATUS_LABEL[kittenStatus(kitten.status)]}
                          </Badge>
                        )}
                        <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
                        </div>
                      </Link>
                      <div className="px-3 pb-2 sm:pl-20"><KittenWeightNotice kitten={kitten} birthDate={litter.birthDate} /></div>
                      <KittenNotesLog kittenId={kitten.id} compact />
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          {selected && (
            <div className="space-y-4">
              <section className="rounded-lg border bg-card p-4 sm:p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm text-muted-foreground">{genderLabel(selected.gender)}</span>
                  <KittenStatusEditor key={`status-${selected.id}`} kitten={selected} />
                </div>
                <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                  {selected.color_code && <div><dt className="text-muted-foreground">Fargekode</dt><dd className="flex items-center gap-1.5"><ColorCodeDot value={selected.color_code} />{colorCodeLabel(selected.color_code)}</dd></div>}
                  {selected.color && <div><dt className="text-muted-foreground">Pelsfarge</dt><dd>{selected.color}</dd></div>}
                  {selected.ems_code && <div><dt className="text-muted-foreground">EMS-kode</dt><dd>{selected.ems_code}</dd></div>}
                  {selected.birth_weight && <div><dt className="text-muted-foreground">Fødselsvekt</dt><dd>{selected.birth_weight} g</dd></div>}
                  {selected.reserved_by && <div><dt className="text-muted-foreground">Interessert / kjøper</dt><dd>{selected.reserved_by}</dd></div>}
                  {selected.notes && <div className="sm:col-span-2"><dt className="text-muted-foreground">Notater</dt><dd className="whitespace-pre-wrap">{selected.notes}</dd></div>}
                  {selected.complication_notes && <div className="sm:col-span-2"><dt className="text-muted-foreground">Komplikasjon / død</dt><dd className="whitespace-pre-wrap break-words">{selected.complication_notes}</dd></div>}
                </dl>
                {enteredBy(selected.updated_by, 'Sist endret') && <p className="mt-2 text-xs text-muted-foreground">{enteredBy(selected.updated_by, 'Sist endret')}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <KittenDetailsEditor key={selected.id} kitten={selected} />
                  {!isFoster && !selected.complication_type && (
                    <KeepKittenControl id={selected.id} litterId={selected.litter_id} name={selected.name} gender={selected.gender} status={selected.status} />
                  )}
                  {!isFoster && !isDeadKitten(selected) && <OwnerSummaryButton litter={litter} kittens={kittens} kittenId={selected.id} />}
                </div>
              </section>

              <KittenNotesLog key={selected.id} kittenId={selected.id} />
              <KittenWeightNotice kitten={selected} birthDate={litter.birthDate} />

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
                <KittenWeightChart kitten={selected} series={kittenWeightSeries(selected, litter.birthDate)} color={colors[selectedIndex]} birthDate={litter.birthDate} />
              </section>
            </div>
          )}

        </>
      )}
    </div>
  );
}
