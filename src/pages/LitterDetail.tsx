import { receiptIsPdf } from '@/lib/receiptPaths';
import { reproductionLabel, followsPregnancy, canAdvanceReproduction } from '@/lib/reproduction';
import { useFosterAccess } from '@/hooks/useFosterAccess';
import { InsuranceSection } from '@/components/insurance/InsuranceSection';
import { useEnteredBy } from '@/hooks/useFoster';
import { useKittensByLitter } from '@/hooks/useKittens';
import { OwnerSummaryButton } from '@/components/summary/OwnerSummaryButton';
import { useKittenDeaths } from '@/hooks/useKittenDeaths';
import { KittenCountLabel } from '@/components/litters/KittenCountLabel';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit, Trash2, Loader2, CheckCircle, ArrowRight, Baby, BookOpen, Cat, FileText } from 'lucide-react';
import { useLitterById, useDeleteLitterNew, useUpdateLitterStatus } from '@/hooks/useLittersNew';
import { useCats, useCat } from '@/hooks/useCats';
import { useReceiptUrls } from '@/hooks/useReceiptUrls';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { LitterStatusBadge } from '@/components/litters/LitterStatusBadge';
import { PregnancyCalendar } from '@/components/litters/PregnancyCalendar';
import { BirthNotesEditor } from '@/components/litters/BirthNotesEditor';
import { KittenWeightEditor } from '@/components/litters/KittenWeightEditor';
import { KittenWeightTracker } from '@/components/litters/KittenWeightTracker';
import { KittenNoteImport } from '@/components/litters/KittenNoteImport';
import { ParentImages } from '@/components/litters/ParentImages';
import { LitterMotherWeight } from '@/components/litters/LitterMotherWeight';
import { LitterWeightOverview } from '@/components/litters/LitterWeightOverview';
import { MatingDatesEditor } from '@/components/litters/MatingDatesEditor';
import { InlineMatingDates } from '@/components/litters/InlineMatingDates';
import { BirthGuide } from '@/components/litters/BirthGuide';
import { NewbornWeightGuide } from '@/components/resources/NewbornWeightGuide';
import { PrintableWeightForm } from '@/components/litters/PrintableWeightForm';
import { LitterDeadlines } from '@/components/litters/LitterDeadlines';
import { LitterCosts } from '@/components/LitterCosts';
import { AddPaymentButton } from '@/components/economy/AddPaymentButton';
import { Litter, LitterStatus, LITTER_STATUS_CONFIG } from '@/types/litter';
import { format, differenceInDays, addDays } from 'date-fns';
import { nb } from 'date-fns/locale';
import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

const STATUS_FLOW: LitterStatus[] = ['planned', 'pending', 'active', 'completed'];
const GESTATION_DAYS = 65;

/** Loads the litter's kittens only for the summary button; the litter page shows no kitten list. */
function LitterSummaryButton({ litter }: { litter: Litter }) {
  const { data: kittens = [] } = useKittensByLitter(litter.id);
  return <OwnerSummaryButton litter={litter} kittens={kittens} />;
}

export default function LitterDetail() {
  const { data: deaths, isError: deathsError } = useKittenDeaths();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: litter, isLoading: litterLoading } = useLitterById(id);
  const { isFoster: receiptsHidden } = useFosterAccess();
  // Receipts are the breeder's own; a foster home never asks for them.
  const receiptUrls = useReceiptUrls(receiptsHidden ? [] : litter?.images ?? []);
  const { data: cats = [], isLoading: catsLoading } = useCats();
  // The cat list carries no photos; the two parents are fetched in full for their pictures.
  const { data: motherFull } = useCat(litter?.motherId || undefined);
  const { data: fatherFull } = useCat(litter?.fatherId || undefined);
  const deleteLitterMutation = useDeleteLitterNew();
  const updateStatusMutation = useUpdateLitterStatus();
  const { isFoster } = useFosterAccess();
  const enteredBy = useEnteredBy();
  
  // Birth guide state (local for now - could be persisted later)
  const [birthGuideNotes, setBirthGuideNotes] = useState('');
  const [birthGuideChecklist, setBirthGuideChecklist] = useState<Record<string, boolean>>({});
  const [vetPhone, setVetPhone] = useState('');

  const isLoading = litterLoading || catsLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!litter) {
    return (
      <div className="empty-state">
        <p>Kull ikke funnet</p>
        <Button asChild className="mt-4">
          <Link to="/litters">Tilbake til Kull</Link>
        </Button>
      </div>
    );
  }

  const mother = motherFull ?? cats.find(c => c.id === litter.motherId);
  const father = fatherFull ?? cats.find(c => c.id === litter.fatherId);
  
  // Calculate days until birth for pending litters
  const matingStart = litter.matingDateFrom || litter.matingDate;
  const expectedDate = litter.expectedDate 
    ? new Date(litter.expectedDate)
    : matingStart 
      ? addDays(new Date(matingStart), GESTATION_DAYS)
      : null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daysUntilBirth = expectedDate ? differenceInDays(expectedDate, today) : null;

  const handleDelete = () => {
    deleteLitterMutation.mutate(litter.id, {
      onSuccess: () => {
        toast.success('Kull slettet');
        navigate('/litters');
      },
      onError: () => toast.error('Kunne ikke slette kull'),
    });
  };

  const currentStatusIndex = STATUS_FLOW.indexOf(litter.status);
  const nextStatus = !canAdvanceReproduction(litter.reproduction, litter.birthDate) ? null : currentStatusIndex < STATUS_FLOW.length - 1
    ? STATUS_FLOW[currentStatusIndex + 1] 
    : null;

  const handleAdvanceStatus = () => {
    if (!nextStatus) return;
    updateStatusMutation.mutate({ id: litter.id, status: nextStatus }, {
      onSuccess: () => {
        toast.success(`Status endret til ${LITTER_STATUS_CONFIG[nextStatus].label}`);
      },
      onError: () => toast.error('Kunne ikke endre status'),
    });
  };

  const getNextStatusLabel = () => {
    switch (nextStatus) {
      case 'pending': return 'Merk som ventende (parring gjennomført)';
      case 'active': return 'Merk som aktivt (kattunger født)';
      case 'completed': return 'Merk som avsluttet';
      default: return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/litters"><ArrowLeft className="h-5 w-5" /></Link>
        </Button>
        <div className="flex-1">
          <h1 className="page-title">{litter.name}</h1>
          <LitterStatusBadge status={litter.status} className="mt-1" />
          {enteredBy(litter.updatedBy, 'Sist endret') && <p className="mt-1 text-xs text-muted-foreground">{enteredBy(litter.updatedBy, 'Sist endret')}</p>}
        </div>
        <Button variant="outline" asChild>
          <Link to={`/litters/${litter.id}/edit`}><Edit className="h-4 w-4 mr-2" /> Rediger</Link>
        </Button>
        {!isFoster && <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="icon"><Trash2 className="h-4 w-4" /></Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Slette dette kullet?</AlertDialogTitle>
              <AlertDialogDescription>
                Dette vil også slette alle kattunge-oppføringer. Denne handlingen kan ikke angres.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Avbryt</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete}>Slett</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>}
      </div>

      {litter.reproduction && <section className="bg-card border rounded-lg p-6 space-y-3" aria-label="Reproduksjonshistorikk">
        <h2 className="text-lg font-semibold">Drektighet og utfall</h2>
        <p className="font-medium">{reproductionLabel(litter.reproduction)}</p>
        {litter.reproduction.deadFetuses !== null && <p>Døde fostre: {litter.reproduction.deadFetuses}</p>}
        {litter.reproduction.cause && <div><h3 className="text-sm font-medium">Eventuell årsak</h3><p className="whitespace-pre-wrap break-words">{litter.reproduction.cause}</p></div>}
        {litter.reproduction.veterinaryNotes && <div><h3 className="text-sm font-medium">Veterinæroppfølging / epikrise</h3><p className="whitespace-pre-wrap break-words">{litter.reproduction.veterinaryNotes}</p></div>}
        {litter.reproduction.historical && <p className="text-sm text-muted-foreground">Historisk registrering. Ingen nye drektighetsvarsler eller oppgaver.</p>}
      </section>}
      {/* Parents */}
      <div className="bg-card border rounded-lg min-w-0">
          <ParentImages
            mother={mother}
            father={father}
            externalFatherName={litter.externalFatherName}
          />
      </div>

      {/* Days until birth banner for pending litters */}
      {litter.status === 'pending' && followsPregnancy(litter.reproduction) && daysUntilBirth !== null && daysUntilBirth > 0 && (
        <div className={`rounded-lg p-4 flex items-center gap-3 ${
          daysUntilBirth <= 7 
            ? 'bg-pink-100 dark:bg-pink-900/30 border border-pink-200 dark:border-pink-800' 
            : 'bg-accent/50 border'
        }`}>
          <Baby className={`h-5 w-5 ${daysUntilBirth <= 7 ? 'text-pink-600' : 'text-muted-foreground'}`} />
          <div>
            <p className={`font-medium ${daysUntilBirth <= 7 ? 'text-pink-700 dark:text-pink-300' : ''}`}>
              {daysUntilBirth} {daysUntilBirth === 1 ? 'dag' : 'dager'} til estimert fødsel
            </p>
            {expectedDate && (
              <p className="text-sm text-muted-foreground">
                Termin: {format(expectedDate, 'd. MMMM yyyy', { locale: nb })}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Inline mating dates for pending litters */}
      {litter.status === 'pending' && followsPregnancy(litter.reproduction) && (
        <InlineMatingDates litter={litter} />
      )}

      {/* Birth guide and the next step belong together. */}
      {(litter.status === 'pending' && followsPregnancy(litter.reproduction) || nextStatus) && (
        <div className="bg-card border rounded-lg p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {litter.status === 'pending' && followsPregnancy(litter.reproduction) && <Button size="sm" className="min-h-11" asChild>
              <Link to={`/litters/${litter.id}/birth`}>
                <Baby className="h-4 w-4 mr-2" />
                Fødselsmodus
              </Link>
            </Button>}
            {litter.status === 'pending' && followsPregnancy(litter.reproduction) && <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <BookOpen className="h-4 w-4 mr-2" />
                  Fødselsguide
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="sr-only">Fødselsguide</DialogTitle>
                </DialogHeader>
                <BirthGuide 
                  notes={birthGuideNotes}
                  onNotesChange={setBirthGuideNotes}
                  checklist={birthGuideChecklist}
                  onChecklistChange={setBirthGuideChecklist}
                  vetPhone={vetPhone}
                  onVetPhoneChange={setVetPhone}
                  weightHref={`/litters/${id}/kittens`}
                />
              </DialogContent>
            </Dialog>}
            {nextStatus && (
              <div className="flex flex-wrap items-center gap-3 min-w-0">
                <div>
                  <p className="text-sm font-medium">Neste steg i prosessen</p>
                  <p className="text-sm text-muted-foreground">{LITTER_STATUS_CONFIG[nextStatus].description}</p>
                </div>
                <Button className="min-h-11 h-auto whitespace-normal" onClick={handleAdvanceStatus} disabled={updateStatusMutation.isPending}>
                  {updateStatusMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin shrink-0" /> : <ArrowRight className="h-4 w-4 mr-2 shrink-0" />}
                  {getNextStatusLabel()}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* One kitten entry, beside the birth information, also available for completed litters. */}
      {(litter.status === 'active' || litter.status === 'completed') && (
        <div className="bg-card border rounded-lg p-4">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to={`/litters/${litter.id}/kittens`}>
                <Cat className="h-4 w-4 mr-2" />
                Kattunger
              </Link>
            </Button>
            {!isFoster && <LitterSummaryButton litter={litter} />}
            {!isFoster && litter.status === 'completed' && <AddPaymentButton litterId={litter.id} />}
            {(litter.birthLog?.kittens.length ?? 0) > 0 && (
              <Button variant="outline" size="sm" asChild>
                <Link to={`/litters/${litter.id}/birth`}>
                  <Baby className="h-4 w-4 mr-2" />
                  Fødselslogg
                </Link>
              </Button>
            )}
            {litter.status === 'active' && <>
            <KittenWeightEditor litterId={litter.id} birthDate={litter.birthDate} />
            <KittenNoteImport litterId={litter.id} litterName={litter.name} birthDate={litter.birthDate} />
            <KittenWeightTracker litterId={litter.id} birthDate={litter.birthDate} />
            <PrintableWeightForm litterId={litter.id} birthDate={litter.birthDate} />
            <BirthNotesEditor litter={litter} />
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <BookOpen className="h-4 w-4 mr-2" />
                  Huskeliste nyfødte
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="sr-only">Huskeliste – nyfødte</DialogTitle>
                </DialogHeader>
                <NewbornWeightGuide />
              </DialogContent>
            </Dialog>
            </>}
          </div>
        </div>
      )}

      {/* Dates section - single card */}
      <div className="bg-card border rounded-lg p-6">
        <h2 className="text-lg font-semibold mb-4">Informasjon</h2>
        <div className="space-y-3">
          {/* Dates info */}
          <dl className="space-y-3 text-sm">
            {(litter.matingDateFrom || litter.matingDate) && (
              <div>
                <dt className="text-muted-foreground">Parring</dt>
                <dd className="font-medium">
                  {format(new Date(litter.matingDateFrom || litter.matingDate!), 'd. MMM yyyy', { locale: nb })}
                  {litter.matingDateTo && litter.matingDateTo !== litter.matingDateFrom && (
                    <> – {format(new Date(litter.matingDateTo), 'd. MMM yyyy', { locale: nb })}</>
                  )}
                </dd>
              </div>
            )}
            {/* Show expected date for pending, birth date for active/completed */}
            {litter.status === 'pending' && followsPregnancy(litter.reproduction) && litter.expectedDate && (
              <div>
                <dt className="text-muted-foreground">Forventet fødsel</dt>
                <dd className="font-medium">{format(new Date(litter.expectedDate), 'd. MMM yyyy', { locale: nb })}</dd>
              </div>
            )}
            {(litter.status === 'active' || litter.status === 'completed') && litter.birthDate && (
              <div>
                <dt className="text-muted-foreground">Fødselsdato</dt>
                <dd className="font-medium">{format(new Date(litter.birthDate), 'd. MMM yyyy', { locale: nb })}</dd>
              </div>
            )}
            {litter.completionDate && (
              <div>
                <dt className="text-muted-foreground">Siste kattunge flyttet</dt>
                <dd className="font-medium">{format(new Date(litter.completionDate), 'd. MMM yyyy', { locale: nb })}</dd>
              </div>
            )}
            {litter.kittenCount && litter.kittenCount > 0 && (
              <div>
                <dt className="text-muted-foreground">Antall kattunger</dt>
                <dd className="font-medium">{deaths && !deathsError ? <KittenCountLabel total={litter.kittenCount} dead={deaths[litter.id] ?? 0} /> : '–'}</dd>
              </div>
            )}
          </dl>
          <LitterWeightOverview litter={litter} />
          <LitterMotherWeight litter={litter} compact />
        </div>
      </div>

      {/* Litter economy */}
      {!isFoster && <InsuranceSection litterId={litter.id} name={litter.name} />}

      {!isFoster && <LitterCosts litterId={litter.id} litterName={litter.name} />}

      {/* Pregnancy Calendar - show for pending status */}
      {followsPregnancy(litter.reproduction) && (litter.status === 'pending' || litter.status === 'active') && (litter.matingDateFrom || litter.matingDate) && (
        <PregnancyCalendar
          matingDateFrom={litter.matingDateFrom || litter.matingDate!}
          matingDateTo={litter.matingDateTo}
          expectedDate={litter.expectedDate}
          birthDate={litter.birthDate}
        />
      )}

      {/* Planning info */}
      {(litter.reasoning || litter.inbreedingCoefficient || litter.bloodTypeNotes || litter.alternativeCombinations) && (
        <div className="bg-card border rounded-lg p-6">
          <h2 className="text-lg font-semibold mb-4">Planlegging</h2>
          <div className="space-y-4">
            {litter.inbreedingCoefficient && (
              <div>
                <dt className="text-sm text-muted-foreground">Innavlsprosent</dt>
                <dd className="font-medium">{litter.inbreedingCoefficient}%</dd>
              </div>
            )}
            {litter.reasoning && (
              <div>
                <dt className="text-sm text-muted-foreground">Begrunnelse</dt>
                <dd className="mt-1 whitespace-pre-wrap">{litter.reasoning}</dd>
              </div>
            )}
            {litter.bloodTypeNotes && (
              <div>
                <dt className="text-sm text-muted-foreground">Blodtype / NI-vurdering</dt>
                <dd className="mt-1 whitespace-pre-wrap">{litter.bloodTypeNotes}</dd>
              </div>
            )}
            {litter.alternativeCombinations && (
              <div>
                <dt className="text-sm text-muted-foreground">Alternative kombinasjoner</dt>
                <dd className="mt-1 whitespace-pre-wrap">{litter.alternativeCombinations}</dd>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Active litter: Birth notes and kittens */}
      {(litter.status === 'active' || litter.status === 'completed') && (
        <>
          {/* Deadlines with calculated dates */}
          {litter.birthDate && (
            <div className="bg-card border rounded-lg p-6">
              <h2 className="text-lg font-semibold mb-4">Frister og milepæler</h2>
              <LitterDeadlines
                litterId={litter.id}
                birthDate={litter.birthDate}
                deadlineDates={litter.deadlineDates}
                handoverChecklist={litter.handoverChecklist}
              />
            </div>
          )}

          {/* Birth notes display */}
          {litter.birthNotes && (
            <div className="bg-card border rounded-lg p-6">
              <h2 className="text-lg font-semibold mb-4">Fødselsnotater</h2>
              <p className="whitespace-pre-wrap">{litter.birthNotes}</p>
            </div>
          )}

        </>
      )}

      {/* Pregnancy notes */}
      {litter.pregnancyNotes && (
        <div className="bg-card border rounded-lg p-6">
          <h2 className="text-lg font-semibold mb-4">Drektighetsoppfølging</h2>
          <p className="whitespace-pre-wrap">{litter.pregnancyNotes}</p>
        </div>
      )}

      {/* General notes */}
      {litter.notes && (
        <div className="bg-card border rounded-lg p-6">
          <h2 className="text-lg font-semibold mb-4">Notater</h2>
          <p className="whitespace-pre-wrap">{litter.notes}</p>
        </div>
      )}

      {/* Completion info */}
      {litter.status === 'completed' && (litter.evaluation || litter.buyersInfo || litter.nrrRegistered) && (
        <div className="bg-card border rounded-lg p-6">
          <h2 className="text-lg font-semibold mb-4">Avslutning</h2>
          <div className="space-y-4">
            {litter.nrrRegistered && (
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle className="h-4 w-4" />
                <span className="text-sm font-medium">Registrert i NRR</span>
              </div>
            )}
            {litter.buyersInfo && (
              <div>
                <dt className="text-sm text-muted-foreground">Kjøpere / Fôrverter</dt>
                <dd className="mt-1 whitespace-pre-wrap">{litter.buyersInfo}</dd>
              </div>
            )}
            {litter.evaluation && (
              <div>
                <dt className="text-sm text-muted-foreground">Evaluering</dt>
                <dd className="mt-1 whitespace-pre-wrap">{litter.evaluation}</dd>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Receipts/images display */}
      {!isFoster && litter.images && litter.images.length > 0 && (
        <div className="bg-card border rounded-lg p-6">
          <h2 className="text-lg font-semibold mb-4">Kvitteringer og dokumenter</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {litter.images.map((url, index) => (
              <a 
                key={index} 
                href={receiptUrls[url]} 
                target="_blank" 
                rel="noopener noreferrer"
                className="block"
              >
                {receiptIsPdf(url) ? <span className="flex h-24 flex-col items-center justify-center gap-2 rounded-md border text-sm"><FileText className="h-6 w-6" />Åpne PDF {index + 1}</span> : <img src={receiptUrls[url]} alt={`Kvittering ${index + 1}`} className="w-full h-24 object-cover rounded-md border hover:opacity-80 transition-opacity" />}
              </a>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
