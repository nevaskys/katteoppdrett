import { KittenWeighings } from '@/components/kittens/KittenWeighings';
import { useState, useEffect, useMemo } from 'react';
import { Scale, Loader2, Cat, CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { nb } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Calendar } from '@/components/ui/calendar';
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { DbKitten, useKittensByLitter, WeightEntry } from '@/hooks/useKittens';
import { kittenColors } from '@/lib/kittenColor';
import { useUpdateKittenWeights } from '@/hooks/useKittenWeights';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { isDeadKitten } from '@/lib/kittenCounts';
import { commonWeightTime } from '@/lib/kittenWeightSeries';
import { mergeManualWeight, weightReadings } from '@/lib/weightNote';

interface KittenWeightEditorProps {
  litterId: string;
  birthDate?: string | null;
}

export function KittenWeightEditor({ litterId, birthDate }: KittenWeightEditorProps) {
  const [open, setOpen] = useState(false);
  const [weightDate, setWeightDate] = useState<Date>(new Date());
  const { data: allKittens, isLoading } = useKittensByLitter(litterId);
  const kittens = useMemo(() => (allKittens ?? []).filter(k => !isDeadKitten(k)), [allKittens]);
  const [weights, setWeights] = useState<Record<string, number | ''>>({});
  const [weightTime, setWeightTime] = useState('');
  const updateWeights = useUpdateKittenWeights();

  // Initialize weights and date when dialog opens
  useEffect(() => {
    if (open && kittens.length > 0) {
      const initialWeights: Record<string, number | ''> = {};
      kittens.forEach(k => {
        // Check if there's already a weight entry for the selected date
        const existingEntry = k.weight_log?.find(
          entry => entry.date === format(weightDate, 'yyyy-MM-dd')
        );
        initialWeights[k.id] = existingEntry?.weight ?? '';
      });
      setWeights(initialWeights);
      setWeightTime(commonWeightTime(kittens, format(weightDate, 'yyyy-MM-dd')));
      // Default to birth date if available, otherwise today
      if (birthDate) {
        setWeightDate(new Date(birthDate));
      } else {
        setWeightDate(new Date());
      }
    }
  }, [open, kittens, birthDate]);

  // Update weights when date changes
  useEffect(() => {
    if (open && kittens.length > 0) {
      const dateStr = format(weightDate, 'yyyy-MM-dd');
      const updatedWeights: Record<string, number | ''> = {};
      kittens.forEach(k => {
        const existingEntry = k.weight_log?.find(entry => entry.date === dateStr);
        updatedWeights[k.id] = existingEntry?.weight ?? '';
      });
      setWeights(updatedWeights);
      setWeightTime(commonWeightTime(kittens, dateStr));
    }
  }, [weightDate, open, kittens]);

  const handleSave = () => {
    const dateStr = format(weightDate, 'yyyy-MM-dd');
    
    const updates = kittens
      .filter(k => typeof weights[k.id] === 'number')
      .map(k => {
        const newWeight = weights[k.id] as number;
        const existingLog = k.weight_log || [];
        
        const updatedLog = mergeManualWeight(existingLog, dateStr, newWeight, weightTime || undefined);
        
        return {
          kittenId: k.id,
          weightLog: updatedLog,
        };
      });

    if (updates.length === 0) {
      toast.error('Ingen vekter å lagre');
      return;
    }

    updateWeights.mutate(updates, {
      onSuccess: () => {
        toast.success(`Vekter lagret for ${format(weightDate, 'd. MMM yyyy', { locale: nb })}`);
        setOpen(false);
      },
      onError: () => toast.error('Kunne ikke lagre vekter'),
    });
  };

  const getGenderLabel = (gender: string | null) => {
    if (gender === 'male') return '♂';
    if (gender === 'female') return '♀';
    return '';
  };

  const getGenderColor = (gender: string | null) => {
    if (gender === 'male') return 'text-blue-600';
    if (gender === 'female') return 'text-pink-600';
    return '';
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Scale className="h-4 w-4 mr-2" />
          Registrer vekt
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Registrer vekt på kattunger</DialogTitle>
          <DialogDescription>
            Registrer vekten i gram for hver kattunge
          </DialogDescription>
        </DialogHeader>
        
        <div className="mb-4">
          <label className="text-sm font-medium mb-2 block">Dato for veiing</label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !weightDate && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {weightDate ? format(weightDate, 'd. MMMM yyyy', { locale: nb }) : <span>Velg dato</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={weightDate}
                onSelect={(date) => date && setWeightDate(date)}
                initialFocus
                className="p-3 pointer-events-auto"
                locale={nb}
              />
            </PopoverContent>
          </Popover>
        </div>

        <div className="mb-4">
          <label htmlFor="kitten-weight-time" className="text-sm font-medium mb-2 block">Klokkeslett (valgfritt)</label>
          <Input
            id="kitten-weight-time"
            type="time"
            value={weightTime}
            onChange={(event) => {
              const time = event.target.value;
              setWeightTime(time);
              const date = format(weightDate, 'yyyy-MM-dd');
              setWeights(Object.fromEntries(kittens.map(k => {
                const entry = k.weight_log?.find(e => e.date === date);
                const reading = entry && weightReadings(entry).find(r => r.time === time);
                return [k.id, reading?.weight ?? ''];
              })));
            }}
            className="w-full sm:w-40"
          />
          <p className="mt-1 text-xs text-muted-foreground">Nytt klokkeslett legger til en veiing. Samme dato og klokkeslett retter den veiingen. Klokkeslett er valgfritt, og tidligere vekter beholdes.</p>
        </div>
        
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : kittens.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Cat className="h-10 w-10 mx-auto mb-2 opacity-50" />
            <p>Ingen levende kattunger å registrere vekt på</p>
          </div>
        ) : (
          <div className="space-y-3">
            {kittens.map((kitten, index) => (
              <div key={kitten.id} className="flex flex-wrap items-center gap-3">
                <div
                  className="flex items-center justify-center h-8 w-8 rounded-full text-sm font-medium text-white shrink-0"
                  style={{ backgroundColor: kittenColors(kittens)[index] }}
                >
                  {index + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {kitten.name || `Kattunge ${index + 1}`}
                    <span className={`ml-1 ${getGenderColor(kitten.gender)}`}>
                      {getGenderLabel(kitten.gender)}
                    </span>
                  </p>
                  {kitten.color && (
                    <p className="text-xs text-muted-foreground truncate">{kitten.color}</p>
                  )}
                <KittenWeighings kittenId={kitten.id} litterId={litterId} name={kitten.name || `Kattunge ${index + 1}`} birthDate={birthDate} />
                </div>
                <div className="w-24 shrink-0">
                  <Input
                    aria-label={`Vekt for ${kitten.name || `Kattunge ${index + 1}`}`}
                    type="number"
                    value={weights[kitten.id] ?? ''}
                    onChange={(e) => setWeights(prev => ({
                      ...prev,
                      [kitten.id]: e.target.value === '' ? '' : parseInt(e.target.value),
                    }))}
                    placeholder="gram"
                    className="text-right"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
        
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Avbryt
          </Button>
          <Button onClick={handleSave} disabled={updateWeights.isPending || kittens.length === 0}>
            {updateWeights.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Lagre
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
