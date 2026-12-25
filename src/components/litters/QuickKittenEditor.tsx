import { useFosterAccess } from '@/hooks/useFosterAccess';
import { useState } from 'react';
import { Plus, Loader2, Cat, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { useKittensByLitter, useSaveKittens, KittenInput } from '@/hooks/useKittens';
import { useUpdateLitterNew } from '@/hooks/useLittersNew';
import { ColorCodeSelect } from '@/components/kittens/ColorCodeSelect';
import { kittenColors } from '@/lib/kittenColor';
import { toast } from 'sonner';

interface QuickKittenEditorProps {
  litterId: string;
  birthDate?: string | null;
  primary?: boolean;
}

interface LocalKitten {
  id: string;
  name: string;
  gender: 'male' | 'female' | null;
  color: string;
  colorCode: string | null;
  birthWeight: number | null;
}

const MAX_KITTENS = 20;
const emptyKitten = (): LocalKitten => ({ id: crypto.randomUUID(), name: '', gender: null, color: '', colorCode: null, birthWeight: null });

/** The one place for the litter's birth date, number of kittens, birth weights and colour codes. */
export function QuickKittenEditor({ litterId, birthDate, primary }: QuickKittenEditorProps) {
  const [open, setOpen] = useState(false);
  const { data: existingKittens = [], isLoading, isSuccess } = useKittensByLitter(litterId);
  const saveKittens = useSaveKittens();
  const { isFoster } = useFosterAccess();
  const updateLitter = useUpdateLitterNew();
  const [kittens, setKittens] = useState<LocalKitten[]>([]);
  const [date, setDate] = useState('');
  // The saved kittens the dialog opened with; only these can be removed by it.
  const [existingIds, setExistingIds] = useState<Set<string>>(new Set());
  const saving = saveKittens.isPending || updateLitter.isPending;
  const colors = kittenColors(kittens.map(k => ({ name: k.name, color_code: k.colorCode })));

  const handleOpen = (isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen) {
      setDate(birthDate || '');
      setExistingIds(new Set(existingKittens.map(k => k.id)));
      setKittens(existingKittens.map(k => ({
        id: k.id,
        name: k.name || '',
        gender: k.gender as 'male' | 'female' | null,
        color: k.color || '',
        colorCode: k.color_code ?? null,
        birthWeight: k.birth_weight,
      })));
    }
  };

  /** Raising the number adds empty rows; lowering it only drops rows that are not saved yet. */
  const setCount = (text: string) => {
    const wanted = Math.min(MAX_KITTENS, parseInt(text));
    if (Number.isNaN(wanted) || wanted < 0) return;
    const next = [...kittens];
    while (next.length < wanted) next.push(emptyKitten());
    while (next.length > wanted && !existingIds.has(next[next.length - 1].id)) next.pop();
    if (next.length > wanted) toast.info(isFoster ? 'Kattunger som allerede er lagret, kan bare fjernes av oppdretteren.' : 'Kattunger som allerede er lagret, fjernes med søppelbøtten på kattungen.');
    setKittens(next);
  };

  const removeKitten = (id: string) => setKittens(kittens.filter(k => k.id !== id));
  const updateKitten = (id: string, updates: Partial<LocalKitten>) =>
    setKittens(kittens.map(k => k.id === id ? { ...k, ...updates } : k));

  const handleSave = async () => {
    if (!isSuccess) return;
    const kittensToSave: KittenInput[] = kittens.map(k => ({
      id: existingIds.has(k.id) ? k.id : undefined,
      newId: existingIds.has(k.id) ? undefined : k.id,
      litterId,
      name: k.name,
      gender: k.gender,
      color: k.color,
      colorCode: k.colorCode,
      birthWeight: k.birthWeight,
    }));
    try {
      const removedIds = [...existingIds].filter(id => !kittens.some(k => k.id === id));
      await saveKittens.mutateAsync({ litterId, kittens: kittensToSave, removedIds, syncCount: true });
      if ((date || null) !== (birthDate || null)) await updateLitter.mutateAsync({ id: litterId, birthDate: date || null });
      toast.success('Kattunger oppdatert');
      setOpen(false);
    } catch {
      toast.error('Kunne ikke lagre kattunger. Prøv igjen.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        {/* The editor starts from the saved kittens, so it only opens once they are loaded. */}
        <Button variant={primary ? 'default' : 'outline'} size="sm" className="min-h-11" disabled={!isSuccess}>
          <Cat className="h-4 w-4 mr-2" />
          Kattunger
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Kattunger i kullet</DialogTitle>
          <DialogDescription>
            Fødselsdato, antall, og kjønn, fargekode og fødselsvekt for hver kattunge
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="litter-birth-date" className="text-xs">Fødselsdato</Label>
                <Input id="litter-birth-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-11" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="litter-kitten-count" className="text-xs">Antall kattunger</Label>
                <Input
                  id="litter-kitten-count"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={MAX_KITTENS}
                  value={kittens.length}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setCount(e.target.value)}
                  className="h-11"
                />
              </div>
            </div>

            {kittens.length === 0 && (
              <div className="text-center py-6 text-muted-foreground border border-dashed rounded-lg">
                <Cat className="h-10 w-10 mx-auto mb-2 opacity-50" />
                <p>Skriv inn antall kattunger for å registrere dem</p>
              </div>
            )}

            {kittens.map((kitten, index) => {
              const label = kitten.name || `Kattunge ${index + 1}`;
              return (
              <div key={kitten.id} className="p-3 border-2 rounded-lg space-y-3 bg-muted/30" style={{ borderColor: colors[index] }}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="flex items-center justify-center h-6 w-6 rounded-full text-xs font-medium text-white"
                      style={{ backgroundColor: colors[index] }}
                    >
                      {index + 1}
                    </span>
                    <span className="text-sm font-medium" style={{ color: colors[index] }}>{label}</span>
                  </div>
                  {/* A foster home removes only rows it has not saved yet. */}
                  {(!isFoster || !existingIds.has(kitten.id)) && <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Fjern ${label}`}
                    className="h-10 w-10 text-destructive hover:text-destructive"
                    onClick={() => removeKitten(kitten.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Navn</Label>
                    <Input
                      aria-label={`Navn på kattunge ${index + 1}`}
                      value={kitten.name}
                      onChange={(e) => updateKitten(kitten.id, { name: e.target.value })}
                      placeholder="Kallenavn"
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Kjønn</Label>
                    <Select
                      value={kitten.gender || 'unknown'}
                      onValueChange={(value) => updateKitten(kitten.id, {
                        gender: value === 'unknown' ? null : value as 'male' | 'female'
                      })}
                    >
                      <SelectTrigger className="h-10" aria-label={`Kjønn på kattunge ${index + 1}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unknown">Ukjent</SelectItem>
                        <SelectItem value="male">♂ Hann</SelectItem>
                        <SelectItem value="female">♀ Hunn</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Fargekode</Label>
                    <ColorCodeSelect
                      label={`Fargekode for kattunge ${index + 1}`}
                      value={kitten.colorCode}
                      onChange={(colorCode) => updateKitten(kitten.id, { colorCode })}
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Fødselsvekt (gram)</Label>
                    <Input
                      aria-label={`Fødselsvekt for kattunge ${index + 1}`}
                      type="number"
                      inputMode="numeric"
                      value={kitten.birthWeight ?? ''}
                      onChange={(e) => updateKitten(kitten.id, {
                        birthWeight: e.target.value === '' ? null : parseInt(e.target.value)
                      })}
                      placeholder="0"
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-1 col-span-2">
                    <Label className="text-xs">Pelsfarge</Label>
                    <Input
                      aria-label={`Pelsfarge på kattunge ${index + 1}`}
                      value={kitten.color}
                      onChange={(e) => updateKitten(kitten.id, { color: e.target.value })}
                      placeholder="F.eks. Seal point"
                      className="h-10"
                    />
                  </div>
                </div>
              </div>
              );
            })}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => kittens.length < MAX_KITTENS && setKittens([...kittens, emptyKitten()])}
              className="w-full min-h-11"
            >
              <Plus className="h-4 w-4 mr-2" />
              Legg til kattunge
            </Button>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Avbryt
          </Button>
          <Button onClick={handleSave} disabled={saving || !isSuccess}>
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Lagre
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
