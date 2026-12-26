import { RetainedKittenHistory } from '@/components/kittens/RetainedKittenHistory';
import { useFosterAccess } from '@/hooks/useFosterAccess';
import { InsuranceSection } from '@/components/insurance/InsuranceSection';
import { FosterSharing } from '@/components/FosterSharing';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit, Trash2, Archive, ArchiveRestore, Cat as CatIcon, Loader2 } from 'lucide-react';
import { useCat, useDeleteCat, useSetCatRetired } from '@/hooks/useCats';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CatJudgingResults } from '@/components/CatJudgingResults';
import { CatLitters } from '@/components/CatLitters';
import { CatMatingLog } from '@/components/CatMatingLog';
import { CatWeightLog } from '@/components/CatWeightLog';
import { CatBehaviourLog } from '@/components/CatBehaviourLog';
import { CatHealthRecords } from '@/components/CatHealthRecords';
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

export default function CatDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: cat, isLoading } = useCat(id);
  const deleteCatMutation = useDeleteCat();
  const setRetired = useSetCatRetired();
  const { isFoster } = useFosterAccess();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!cat) {
    return (
      <div className="empty-state">
        <p>Katt ikke funnet</p>
        <Button asChild className="mt-4">
          <Link to="/cats">Tilbake til Katter</Link>
        </Button>
      </div>
    );
  }

  const handleDelete = () => {
    deleteCatMutation.mutate(cat.id, {
      onSuccess: () => navigate('/cats'),
    });
  };


  const age = () => {
    const birth = new Date(cat.birthDate);
    const now = new Date();
    const months = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
    if (months < 12) return `${months} months`;
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    return remainingMonths > 0 ? `${years}y ${remainingMonths}m` : `${years} years`;
  };

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-wrap items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/cats"><ArrowLeft className="h-5 w-5" /></Link>
        </Button>
        <h1 className="page-title flex-1 min-w-0 break-words basis-[calc(100%-4rem)] sm:basis-0">
          {cat.name}
          {cat.retired && <Badge variant="secondary" className="ml-2 align-middle">Ikke i avl</Badge>}
        </h1>
        {!isFoster && <>
        <Button
          variant="outline"
          onClick={() => setRetired.mutate({ id: cat.id, retired: !cat.retired })}
          disabled={setRetired.isPending}
        >
          {cat.retired ? <ArchiveRestore className="h-4 w-4 sm:mr-2" /> : <Archive className="h-4 w-4 sm:mr-2" />}
          <span className="hidden sm:inline">{cat.retired ? 'Tilbake i avl' : 'Kastrert / ikke i avl'}</span>
        </Button>
        <Button variant="outline" asChild>
          <Link to={`/cats/${cat.id}/edit`}><Edit className="h-4 w-4 mr-2" /> Edit</Link>
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="icon"><Trash2 className="h-4 w-4" /></Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {cat.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the cat.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        </>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 min-w-0">
          <div className="stat-card aspect-square flex items-center justify-center overflow-hidden">
            {cat.images[0] ? (
              <img src={cat.images[0]} alt={cat.name} className="h-full w-full object-cover" />
            ) : (
              <CatIcon className="h-24 w-24 text-muted-foreground/30" />
            )}
          </div>
        </div>

        <div className="lg:col-span-2 min-w-0 space-y-6">
          <div className="stat-card">
            <h2 className="text-lg font-semibold mb-4">Details</h2>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-muted-foreground">Breed</dt>
                <dd className="font-medium">{cat.breed}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Gender</dt>
                <dd>
                  <Badge variant={cat.gender === 'female' ? 'secondary' : 'outline'}>
                    {cat.gender === 'female' ? '♀ Female' : '♂ Male'}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Birth Date</dt>
                <dd className="font-medium">{new Date(cat.birthDate).toLocaleDateString()}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Age</dt>
                <dd className="font-medium">{age()}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Color</dt>
                <dd className="font-medium">{cat.color}</dd>
              </div>
              {cat.registration && (
                <div className="col-span-2">
                  <dt className="text-muted-foreground">Registration</dt>
                  <dd className="font-medium">{cat.registration}</dd>
                </div>
              )}
            </dl>
          </div>

          {isFoster && (cat.healthNotes || (cat.healthTests ?? []).some((t) => t.completed || t.date)) && (
            <div className="stat-card">
              <h2 className="text-lg font-semibold mb-3">Helsetester / vaksiner</h2>
              <ul className="space-y-1 text-sm">
                {(cat.healthTests ?? []).filter((t) => t.completed || t.date).map((test) => (
                  <li key={test.id} className="flex flex-wrap justify-between gap-x-4">
                    <span className="font-medium">{test.name}</span>
                    <span className="text-muted-foreground">
                      {test.date ? new Date(test.date).toLocaleDateString('nb-NO') : 'Tatt'}
                    </span>
                  </li>
                ))}
              </ul>
              {cat.healthNotes && (
                <p className="mt-3 text-sm text-muted-foreground whitespace-pre-wrap">{cat.healthNotes}</p>
              )}
            </div>
          )}

          {!isFoster && cat.gender === 'female' && <FosterSharing catId={cat.id} catName={cat.name} />}
          {!isFoster && <CatHealthRecords catId={cat.id} tests={cat.healthTests ?? []} notes={cat.healthNotes} />}
          {!isFoster && <InsuranceSection catId={cat.id} name={cat.name} />}
          <RetainedKittenHistory catId={cat.id} />
          <CatWeightLog catId={cat.id} />
          <CatBehaviourLog catId={cat.id} isMale={cat.gender === 'male'} />
          <CatLitters catId={cat.id} isMale={cat.gender === 'male'} />
          {!isFoster && <CatMatingLog catId={cat.id} isMale={cat.gender === 'male'} />}
          {/* Judging Results Section */}
          <CatJudgingResults catId={cat.id} catName={cat.name} birthDate={cat.birthDate || undefined} />
        </div>
      </div>
    </div>
  );
}
