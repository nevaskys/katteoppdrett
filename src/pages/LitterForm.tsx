import { prepareKittenRetention } from '@/lib/prepareKittenRetention';
import { RetentionCancelled } from '@/lib/retainedKittenDecision';
import { ReproductionFields } from '@/components/litters/ReproductionFields';
import { emptyReproduction, followsPregnancy, reproductionForBirth, type Reproduction } from '@/lib/reproduction';
import { useFosterAccess } from '@/hooks/useFosterAccess';
import { PrivacyHint } from '@/components/PrivacyHint';
import { useState } from 'react';
import { kittenStatus } from '@/lib/kittenStatus';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Loader2, Calculator } from 'lucide-react';
import { addDays, format } from 'date-fns';
import { useCats, useCat } from '@/hooks/useCats';
import { useLitterById, useCreateLitter, useUpdateLitterNew } from '@/hooks/useLittersNew';
import { useKittensByLitter, useSaveKittens } from '@/hooks/useKittens';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { Litter, LitterStatus, LITTER_STATUS_CONFIG, MotherWeightEntry, PregnancyNoteEntry } from '@/types/litter';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PregnancyCalendar } from '@/components/litters/PregnancyCalendar';
import { MotherWeightLog } from '@/components/litters/MotherWeightLog';
import { LitterMotherWeight } from '@/components/litters/LitterMotherWeight';
import { PregnancyNotesLog } from '@/components/litters/PregnancyNotesLog';
import { KittenEditor, KittenData } from '@/components/litters/KittenEditor';
import { ParentImages } from '@/components/litters/ParentImages';
import { LitterReceiptsEditor } from '@/components/litters/LitterReceiptsEditor';
import { ReceiptsButton } from '@/components/litters/ReceiptsButton';

const GESTATION_DAYS = 65;

const litterSchema = z.object({
  name: z.string().min(1, 'Navn er påkrevd'),
  status: z.enum(['planned', 'pending', 'active', 'completed']),
  motherId: z.string().optional(),
  fatherId: z.string().optional(),
  externalFatherName: z.string().optional(),
  externalFatherPedigreeUrl: z.string().optional(),
  matingDateFrom: z.string().optional(),
  matingDateTo: z.string().optional(),
  expectedDate: z.string().optional(),
  birthDate: z.string().optional(),
  completionDate: z.string().optional(),
  reasoning: z.string().optional(),
  inbreedingCoefficient: z.coerce.number().optional(),
  bloodTypeNotes: z.string().optional(),
  alternativeCombinations: z.string().optional(),
  matingNotes: z.string().optional(),
  pregnancyNotes: z.string().optional(),
  kittenCount: z.coerce.number().optional(),
  nrrRegistered: z.boolean().optional(),
  evaluation: z.string().optional(),
  buyersInfo: z.string().optional(),
  notes: z.string().optional(),
});

type LitterFormData = z.infer<typeof litterSchema>;

export default function LitterForm() {
  const { id } = useParams<{ id: string }>();
  const catsQuery = useCats();
  const litterQuery = useLitterById(id);
  // Same prepared list as the Kattunger page, so the form never fills in its own blank copies.
  const kittensQuery = useKittensByLitter(id, { prepareFromLitter: true });

  if (catsQuery.isLoading || (id && (litterQuery.isLoading || kittensQuery.isLoading || !kittensQuery.isFetchedAfterMount))) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  }

  if (catsQuery.isError || (id && (litterQuery.isError || kittensQuery.isError || !litterQuery.data))) {
    return (
      <div className="space-y-4" role="alert">
        <p>Kunne ikke hente opplysningene til kullet. Prøv igjen før du redigerer.</p>
        <Button onClick={() => { catsQuery.refetch(); litterQuery.refetch(); kittensQuery.refetch(); }}>Prøv igjen</Button>
        <Button variant="outline" asChild><Link to="/litters">Tilbake til kull</Link></Button>
      </div>
    );
  }

  return <LoadedLitterForm key={id || 'new'} existingLitter={litterQuery.data ?? undefined} cats={catsQuery.data ?? []} existingKittens={kittensQuery.data ?? []} />;
}

interface LoadedLitterFormProps {
  existingLitter?: Litter;
  cats: NonNullable<ReturnType<typeof useCats>['data']>;
  existingKittens: NonNullable<ReturnType<typeof useKittensByLitter>['data']>;
}

function LoadedLitterForm({ existingLitter, cats, existingKittens }: LoadedLitterFormProps) {
  const navigate = useNavigate();
  const createLitterMutation = useCreateLitter();
  const updateLitterMutation = useUpdateLitterNew();
  const saveKittensMutation = useSaveKittens();
  const { isFoster } = useFosterAccess();
  
  const [motherWeightLog, setMotherWeightLog] = useState<MotherWeightEntry[]>(() => existingLitter?.motherWeightLog ?? []);
  const [pregnancyNotesLog, setPregnancyNotesLog] = useState<PregnancyNoteEntry[]>(() => existingLitter?.pregnancyNotesLog ?? []);
  const [kittensData, setKittensData] = useState<KittenData[]>(() => existingKittens.map(k => ({
    id: k.id,
    name: k.name || '',
    gender: k.gender as 'male' | 'female' | null,
    color: k.color || '',
    emsCode: k.ems_code || '',
    status: kittenStatus(k.status),
    reservedBy: k.reserved_by || '',
    notes: k.notes || '',
  })));
  // The saved kittens the form opened with; only removing one of these deletes it.
  const [loadedIds] = useState(() => new Set(existingKittens.map(k => k.id)));
  const [litterImages, setLitterImages] = useState<string[]>(() => existingLitter?.images ?? []);
  
  const [reproduction, setReproduction] = useState<Reproduction | null>(existingLitter?.reproduction ?? null);
  const isEditing = !!existingLitter;

  const femaleCats = cats.filter(c => c.gender === 'female');
  const maleCats = cats.filter(c => c.gender === 'male');

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<LitterFormData>({
    resolver: zodResolver(litterSchema),
    defaultValues: existingLitter ? {
      ...existingLitter,
      motherId: existingLitter.motherId ?? '',
      fatherId: existingLitter.fatherId ?? '',
      externalFatherName: existingLitter.externalFatherName ?? '',
      externalFatherPedigreeUrl: existingLitter.externalFatherPedigreeUrl ?? '',
      matingDateFrom: existingLitter.matingDateFrom ?? existingLitter.matingDate ?? '',
      matingDateTo: existingLitter.matingDateTo ?? '',
      expectedDate: existingLitter.expectedDate ?? '',
      birthDate: existingLitter.birthDate ?? '',
      completionDate: existingLitter.completionDate ?? '',
      reasoning: existingLitter.reasoning ?? '',
      inbreedingCoefficient: existingLitter.inbreedingCoefficient ?? undefined,
      bloodTypeNotes: existingLitter.bloodTypeNotes ?? '',
      alternativeCombinations: existingLitter.alternativeCombinations ?? '',
      matingNotes: existingLitter.matingNotes ?? '',
      pregnancyNotes: existingLitter.pregnancyNotes ?? '',
      kittenCount: existingLitter.kittenCount ?? undefined,
      evaluation: existingLitter.evaluation ?? '',
      buyersInfo: existingLitter.buyersInfo ?? '',
      notes: existingLitter.notes ?? '',
    } : {
      status: 'planned',
      nrrRegistered: false,
    },
  });

  const currentStatus = watch('status');
  const motherId = watch('motherId');
  const fatherId = watch('fatherId');
  const matingDateFrom = watch('matingDateFrom');
  const matingDateTo = watch('matingDateTo');
  const expectedDate = watch('expectedDate');
  const birthDate = watch('birthDate');
  const kittenCount = watch('kittenCount');

  // Find selected cat names for display
  const selectedMother = femaleCats.find(c => c.id === motherId);
  const selectedFather = maleCats.find(c => c.id === fatherId);
  const { data: motherFull } = useCat(motherId || undefined);
  const { data: fatherFull } = useCat(fatherId || undefined);

  // Auto-calculate expected date when mating date changes
  const handleCalculateExpectedDate = () => {
    if (matingDateFrom) {
      const calculated = addDays(new Date(matingDateFrom), GESTATION_DAYS);
      setValue('expectedDate', format(calculated, 'yyyy-MM-dd'));
      toast.success(`Forventet fødsel beregnet: ${format(calculated, 'd. MMM yyyy')}`);
    }
  };

  const [preparing, setPreparing] = useState(false);
  const onSubmit = async (data: LitterFormData) => {
    if (reproduction && ['not_pregnant', 'miscarriage_all'].includes(reproduction.outcome) && (data.birthDate || (data.kittenCount ?? 0) > 0 || existingKittens.length > 0)) {
      toast.error('Kullet har fødselsopplysninger. Velg et utfall som bevarer fødselen, for eksempel Fødsel med delvis spontanabort.');
      return;
    }
    // An existing list may become empty when the last kitten is explicitly removed.
    const savesKittenList = kittensData.length > 0 || loadedIds.size > 0;
    const savedReproduction = reproductionForBirth(reproduction, data.birthDate);
    const litterData = {
      name: data.name,
      status: savedReproduction && (!followsPregnancy(savedReproduction) && savedReproduction.outcome !== 'birth' || savedReproduction.historical) ? 'completed' as LitterStatus : savedReproduction?.outcome === 'birth' && ['planned','pending'].includes(data.status) ? 'active' as LitterStatus : data.status as LitterStatus,
      reproduction: savedReproduction,
      motherId: data.motherId || null,
      fatherId: data.fatherId || null,
      externalFatherName: data.externalFatherName || null,
      externalFatherPedigreeUrl: data.externalFatherPedigreeUrl || null,
      matingDateFrom: data.matingDateFrom || null,
      matingDateTo: data.matingDateTo || null,
      matingDate: data.matingDateFrom || null, // Keep legacy field in sync
      expectedDate: data.expectedDate || null,
      birthDate: data.birthDate || null,
      completionDate: data.completionDate || null,
      reasoning: data.reasoning || null,
      inbreedingCoefficient: data.inbreedingCoefficient ?? null,
      bloodTypeNotes: data.bloodTypeNotes || null,
      alternativeCombinations: data.alternativeCombinations || null,
      matingNotes: data.matingNotes || null,
      pregnancyNotes: data.pregnancyNotes || null,
      pregnancyNotesLog: pregnancyNotesLog,
      ...(!isEditing || !existingLitter?.motherId ? { motherWeightLog } : {}),
      kittenCount: savesKittenList ? kittensData.length : data.kittenCount ?? null,
      nrrRegistered: data.nrrRegistered || false,
      evaluation: data.evaluation || null,
      ...(isFoster ? {} : { buyersInfo: data.buyersInfo || null }),
      notes: data.notes || null,
      images: litterImages,
    };

    const preparedKittens = [];
    setPreparing(true);
    try {
      for (const k of kittensData) preparedKittens.push(await prepareKittenRetention({
        ...(loadedIds.has(k.id) ? { id: k.id } : { newId: k.id }), litterId: existingLitter?.id ?? '',
        name: k.name, gender: k.gender, color: k.color, emsCode: k.emsCode, status: k.status,
        reservedBy: k.reservedBy, notes: k.notes, complicationType: k.complicationType, complicationNotes: k.complicationNotes,
      }, data.birthDate || null));
    } catch(error) {
      if(!(error instanceof RetentionCancelled))toast.error('Kunne ikke kontrollere mulig duplikat. Prøv igjen.');
      setPreparing(false); return;
    }
    setPreparing(false);
    const saveKittensIfNeeded = async (litterId: string) => {
      if (savesKittenList) {
        await saveKittensMutation.mutateAsync({
          litterId,
          syncCount: true,
          removedIds: [...loadedIds].filter(id => !kittensData.some(k => k.id === id)),
          kittens: preparedKittens.map(k => ({ ...k, litterId })),
        });
      }
    };

    if (isEditing && existingLitter) {
      updateLitterMutation.mutate({ ...litterData, id: existingLitter.id }, {
        onSuccess: async () => {
          try { await saveKittensIfNeeded(existingLitter.id); } catch(error) { if(!(error instanceof RetentionCancelled))toast.error('Kullet er lagret, men kattungene kunne ikke lagres. Prøv igjen.'); return; }
          toast.success('Kull oppdatert');
          navigate(`/litters/${existingLitter.id}`);
        },
        onError: (error) => {
          toast.error('Kunne ikke oppdatere kull');
          console.error(error);
        },
      });
    } else {
      createLitterMutation.mutate(litterData, {
        onSuccess: async (newLitter) => {
          try { await saveKittensIfNeeded(newLitter.id); } catch(error) { if(!(error instanceof RetentionCancelled))toast.error('Kullet er lagret, men kattungene kunne ikke lagres. Åpne kullet for å prøve igjen.'); return; }
          toast.success('Kull opprettet');
          navigate(`/litters/${newLitter.id}`);
        },
        onError: (error) => {
          toast.error('Kunne ikke opprette kull');
          console.error(error);
        },
      });
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/litters"><ArrowLeft className="h-5 w-5" /></Link>
        </Button>
        <h1 className="page-title">{isEditing ? 'Rediger kull' : 'Nytt kull'}</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Parent images at the top */}
        {(motherId || fatherId) && (
          <ParentImages
            mother={motherFull ?? selectedMother ?? null}
            father={fatherFull ?? selectedFather ?? null}
          />
        )}

        <div className="bg-card border rounded-lg p-6 space-y-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Navn på kull *</Label>
              <Input 
                id="name" 
                {...register('name')} 
                placeholder="F.eks. 'A-kullet 2024'" 
              />
              {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
            </div>

            <div className="space-y-2">
              <Label>Status *</Label>
              <Select
                value={currentStatus}
                onValueChange={(value) => setValue('status', value as LitterStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(LITTER_STATUS_CONFIG).map(([key, config]) => (
                    <SelectItem key={key} value={key}>
                      {config.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Mor</Label>
              <Select
                value={motherId || '__none__'}
                onValueChange={(value) => setValue('motherId', value === '__none__' ? undefined : value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Velg mor">
                    {selectedMother?.name || 'Velg mor'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Velg mor</SelectItem>
                  {femaleCats.map(cat => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Far (egen katt)</Label>
              <Select
                value={fatherId || '__none__'}
                onValueChange={(value) => setValue('fatherId', value === '__none__' ? undefined : value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Velg far">
                    {selectedFather?.name || 'Velg far'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Velg far</SelectItem>
                  {maleCats.map(cat => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="externalFatherName">Ekstern far (navn)</Label>
              <Input 
                id="externalFatherName" 
                {...register('externalFatherName')} 
                placeholder="Hvis far ikke er registrert"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="externalFatherPedigreeUrl">Stamtavle-URL (ekstern far)</Label>
              <Input 
                id="externalFatherPedigreeUrl" 
                {...register('externalFatherPedigreeUrl')} 
                placeholder="Link til stamtavle"
              />
            </div>
          </div>
        </div>

        <Tabs defaultValue="planning" className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="planning">Planlegging</TabsTrigger>
            <TabsTrigger value="mating">Parring</TabsTrigger>
            <TabsTrigger value="pregnancy">Drektighet</TabsTrigger>
            <TabsTrigger value="birth">Fødsel</TabsTrigger>
            <TabsTrigger value="completion">Avslutning</TabsTrigger>
          </TabsList>
          
          <TabsContent value="planning" className="bg-card border rounded-lg p-6 space-y-4">
            <h3 className="text-sm font-medium">Planleggingsfase</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="reasoning">Begrunnelse for kombinasjonen</Label>
                <Textarea 
                  id="reasoning" 
                  {...register('reasoning')} 
                  rows={3}
                  placeholder="Hvorfor velger du denne kombinasjonen?"
                />
              </div>
              
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="inbreedingCoefficient">Innavlsprosent (%)</Label>
                  <Input 
                    id="inbreedingCoefficient" 
                    type="number" 
                    step="0.01"
                    {...register('inbreedingCoefficient')} 
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="bloodTypeNotes">Blodtype / NI-vurdering</Label>
                <Textarea 
                  id="bloodTypeNotes" 
                  {...register('bloodTypeNotes')} 
                  rows={2}
                  placeholder="Notater om blodtype og NI-risiko"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="alternativeCombinations">Alternative kombinasjoner</Label>
                <Textarea 
                  id="alternativeCombinations" 
                  {...register('alternativeCombinations')} 
                  rows={2}
                  placeholder="Andre kombinasjoner du vurderer"
                />
              </div>
            </div>
            
            {/* Receipts button at bottom left */}
            {isEditing && existingLitter && !isFoster && (
              <div className="border-t pt-4 flex justify-start">
                <ReceiptsButton
                  images={litterImages}
                  onChange={setLitterImages}
                  litterId={existingLitter.id}
                />
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="mating" className="bg-card border rounded-lg p-6 space-y-6">
            <h3 className="text-sm font-medium">Parringsinformasjon</h3>
            
            <div className="space-y-4">
              <div className="bg-pink-50 dark:bg-pink-950/30 border border-pink-200 dark:border-pink-800 rounded-lg p-4">
                <h4 className="text-sm font-medium text-pink-900 dark:text-pink-100 mb-3">
                  Parringsdatoer
                </h4>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="matingDateFrom">Fra dato</Label>
                    <Input 
                      id="matingDateFrom" 
                      type="date" 
                      {...register('matingDateFrom')} 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="matingDateTo">Til dato (valgfritt)</Label>
                    <Input 
                      id="matingDateTo" 
                      type="date" 
                      {...register('matingDateTo')} 
                    />
                  </div>
                </div>
                
                <div className="mt-4 flex items-center gap-4">
                  <div className="flex-1">
                    <Label htmlFor="expectedDate">Forventet fødsel</Label>
                    <Input 
                      id="expectedDate" 
                      type="date" 
                      {...register('expectedDate')} 
                      className="mt-1"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCalculateExpectedDate}
                    disabled={!matingDateFrom}
                    className="mt-6"
                  >
                    <Calculator className="h-4 w-4 mr-2" />
                    Beregn ({GESTATION_DAYS} dager)
                  </Button>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="matingNotes">Parringsnotater</Label>
                <Textarea 
                  id="matingNotes" 
                  {...register('matingNotes')} 
                  rows={4}
                  placeholder="Observasjoner fra parringen, antall parringer, hvordan det gikk..."
                />
              </div>
            </div>
            
            {/* Receipts button at bottom left */}
            {isEditing && existingLitter && !isFoster && (
              <div className="border-t pt-4 flex justify-start">
                <ReceiptsButton
                  images={litterImages}
                  onChange={setLitterImages}
                  litterId={existingLitter.id}
                />
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="pregnancy" className="bg-card border rounded-lg p-6 space-y-6">
            <h3 className="text-sm font-medium">Drektighetsoppfølging</h3>
            
            <div className="space-y-4">
              <ReproductionFields value={reproduction ?? { ...emptyReproduction, outcome: birthDate ? 'birth' : 'pending' }} onChange={setReproduction} />
              {!isFoster && <LitterReceiptsEditor images={litterImages} onChange={setLitterImages} litterId={existingLitter?.id} />}
              {/* Show pregnancy calendar if mating date is set */}
              {matingDateFrom && followsPregnancy(reproduction) && (
                <PregnancyCalendar
                  matingDateFrom={matingDateFrom}
                  matingDateTo={matingDateTo}
                  expectedDate={expectedDate}
                  birthDate={birthDate}
                />
              )}
              
              {/* Pregnancy notes log */}
              <PregnancyNotesLog
                canDelete={!isFoster}
                entries={pregnancyNotesLog}
                onChange={setPregnancyNotesLog}
              />
              
              {/* Mother weight log */}
              <div className="border-t pt-4">
                {existingLitter?.motherId ? <LitterMotherWeight litter={{ ...existingLitter, matingDateFrom, birthDate }} /> : <MotherWeightLog
                  canDelete={!isFoster}
                  entries={motherWeightLog}
                  onChange={setMotherWeightLog}
                  matingDate={matingDateFrom}
                  birthDate={birthDate}
                />}
              </div>
              
              <div className="border-t pt-4 space-y-2">
                <Label htmlFor="pregnancyNotes">Generelle drektighetsnotater (eldre format)</Label>
                <Textarea 
                  id="pregnancyNotes" 
                  {...register('pregnancyNotes')} 
                  rows={3}
                  placeholder="Eldre notater..."
                  className="text-muted-foreground"
                />
              </div>
            </div>
            
            {/* Receipts button at bottom left */}
            {isEditing && existingLitter && !isFoster && (
              <div className="border-t pt-4 flex justify-start">
                <ReceiptsButton
                  images={litterImages}
                  onChange={setLitterImages}
                  litterId={existingLitter.id}
                />
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="birth" className="bg-card border rounded-lg p-6 space-y-6">
            <h3 className="text-sm font-medium">Fødsel og kattunger</h3>
            <div className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="birthDate">Fødselsdato</Label>
                  <Input id="birthDate" type="date" {...register('birthDate')} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="kittenCount">Antall kattunger</Label>
                  <Input id="kittenCount" type="number" min="0" {...register('kittenCount')} />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="notes">Fødselsnotater / Generelle notater</Label>
                <Textarea 
                  id="notes" 
                  {...register('notes')} 
                  rows={4}
                  placeholder="Notater om fødselen, NI-observasjoner, helse..."
                />
              </div>
              
              {/* Kitten details editor */}
              <div className="border-t pt-6">
                <KittenEditor
                  kittens={kittensData}
                  onChange={setKittensData}
                  suggestedCount={kittenCount}
                  quickNotes={!isEditing}
                  ownerView={!isFoster}
                />
              </div>
            </div>
            
            {/* Receipts button at bottom left */}
            {isEditing && existingLitter && !isFoster && (
              <div className="border-t pt-4 flex justify-start">
                <ReceiptsButton
                  images={litterImages}
                  onChange={setLitterImages}
                  litterId={existingLitter.id}
                />
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="completion" className="bg-card border rounded-lg p-6 space-y-4">
            <h3 className="text-sm font-medium">Avslutning og arkiv</h3>
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="completionDate">Flyttedato siste kattunge</Label>
                  <Input id="completionDate" type="date" {...register('completionDate')} />
                </div>
                <div className="flex items-center space-x-2 pt-8">
                  <Checkbox 
                    id="nrrRegistered" 
                    checked={watch('nrrRegistered')} 
                    onCheckedChange={(checked) => setValue('nrrRegistered', checked as boolean)}
                  />
                  <Label htmlFor="nrrRegistered" className="text-sm font-normal">
                    Registrert i NRR
                  </Label>
                </div>
              </div>
              
{!isFoster && <div className="space-y-2">
                <Label htmlFor="buyersInfo">Kjøpere / Fôrverter</Label>
                <Textarea 
                  id="buyersInfo" 
                  {...register('buyersInfo')} 
                  rows={3}
                  placeholder="Informasjon om hvem som har fått kattunger"
                />
              </div>}
              
              <div className="space-y-2">
                <Label htmlFor="evaluation">Evaluering av kombinasjonen</Label>
                <Textarea 
                  id="evaluation" 
                  {...register('evaluation')} 
                  rows={4}
                  placeholder="Læringspunkter, om kombinasjonen bør gjentas..."
                />
              </div>
            </div>
            
            {/* Receipts button at bottom left */}
            {isEditing && existingLitter && !isFoster && (
              <div className="border-t pt-4 flex justify-start">
                <ReceiptsButton
                  images={litterImages}
                  onChange={setLitterImages}
                  litterId={existingLitter.id}
                />
              </div>
            )}
          </TabsContent>
        </Tabs>

        <PrivacyHint shared />

        <div className="flex gap-3 justify-end">
          <Button type="button" variant="outline" asChild>
            <Link to="/litters">Avbryt</Link>
          </Button>
          <Button type="submit" disabled={preparing || createLitterMutation.isPending || updateLitterMutation.isPending || saveKittensMutation.isPending}>
            {(createLitterMutation.isPending || updateLitterMutation.isPending) && (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            )}
            {isEditing ? 'Lagre endringer' : 'Opprett kull'}
          </Button>
        </div>
      </form>
    </div>
  );
}
