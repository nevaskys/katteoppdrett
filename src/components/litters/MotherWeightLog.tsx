import { useState } from 'react';
import { format } from 'date-fns';
import { nb } from 'date-fns/locale';
import { Plus, Trash2, Scale, TrendingUp, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MotherWeightEntry } from '@/types/litter';
import { cn } from '@/lib/utils';
import { motherWeightDayLabel } from '@/lib/motherWeightDates';

interface MotherWeightLogProps {
  /** False for a foster home: saved weighings can be added and kept, not removed. */
  canDelete?: boolean;
  entries: MotherWeightEntry[];
  onChange: (entries: MotherWeightEntry[]) => void;
  readOnly?: boolean;
  matingDate?: string | null;
  birthDate?: string | null;
}

export function MotherWeightLog({ entries, onChange, readOnly = false, canDelete = true, matingDate, birthDate }: MotherWeightLogProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newDate, setNewDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [newWeight, setNewWeight] = useState('');
  const [newNotes, setNewNotes] = useState('');

  const sortedEntries = [...entries].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const handleAdd = () => {
    if (!newDate || !Number.isFinite(Number(newWeight)) || Number(newWeight) <= 0) return;

    const entry: MotherWeightEntry = {
      id: editingId || crypto.randomUUID(),
      date: newDate,
      weight: parseFloat(newWeight),
      notes: newNotes || undefined,
    };

    onChange(editingId ? entries.map(e => e.id === editingId ? { ...e, ...entry } : e) : [...entries, entry]);
    setEditingId(null);
    setNewWeight('');
    setNewNotes('');
    setNewDate(format(new Date(), 'yyyy-MM-dd'));
  };

  const handleDelete = (id: string) => {
    if (!window.confirm('Slette denne veiingen?')) return;
    onChange(entries.filter(e => e.id !== id));
  };

  // Calculate weight change
  const getWeightChange = (currentIndex: number) => {
    if (currentIndex >= sortedEntries.length - 1) return null;
    const current = sortedEntries[currentIndex];
    const previous = sortedEntries[currentIndex + 1];
    const change = current.weight - previous.weight;
    return change;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Scale className="h-4 w-4" />
        <span>Vektutvikling hos mor</span>
      </div>

      {!readOnly && (
        <div className="bg-muted/50 rounded-lg p-4 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <Label htmlFor="weightDate" className="text-xs">Dato</Label>
              <Input
                id="weightDate"
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="h-9"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="weight" className="text-xs">Vekt (gram)</Label>
              <Input
                id="weight"
                type="number"
                placeholder="3500"
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                className="h-9"
              />
            </div>
            <div className="space-y-1 col-span-2 sm:col-span-1">
              <Label htmlFor="weightNotes" className="text-xs">Notater</Label>
              <Input
                id="weightNotes"
                placeholder="Valgfritt"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                className="h-9"
              />
            </div>
            <div className="flex items-end col-span-2 sm:col-span-1">
              <Button
                type="button"
                onClick={handleAdd}
                disabled={!newWeight || !newDate}
                size="sm"
                className="w-full h-9"
              >
                <Plus className="h-4 w-4 mr-1" />
                {editingId ? 'Oppdater veiing' : 'Legg til'}
              </Button>
            </div>
          </div>
          {editingId && <Button type="button" variant="outline" onClick={() => { setEditingId(null); setNewWeight(''); setNewNotes(''); }}>Avbryt redigering</Button>}
          {motherWeightDayLabel(newDate, matingDate, birthDate) && (
            <p className="text-sm text-muted-foreground" aria-live="polite">{motherWeightDayLabel(newDate, matingDate, birthDate)}</p>
          )}
        </div>
      )}

      {sortedEntries.length > 0 ? (
        <div className="space-y-2">
          {sortedEntries.map((entry, index) => {
            const change = getWeightChange(index);
            return (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-3 p-3 bg-card border rounded-lg"
              >
                <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
                  <div className="text-sm font-medium">
                    {format(new Date(entry.date), 'd. MMM', { locale: nb })}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{entry.weight}g</span>
                    {change !== null && (
                      <span className={cn(
                        "text-xs flex items-center gap-0.5",
                        change > 0 && "text-green-600 dark:text-green-400",
                        change < 0 && "text-red-600 dark:text-red-400",
                        change === 0 && "text-muted-foreground"
                      )}>
                        {change > 0 ? (
                          <>
                            <TrendingUp className="h-3 w-3" />
                            +{change}g
                          </>
                        ) : change < 0 ? (
                          <>{change}g</>
                        ) : (
                          <>±0g</>
                        )}
                      </span>
                    )}
                  </div>
                  {entry.notes && (
                    <span className="text-xs text-muted-foreground truncate">
                      {entry.notes}
                    </span>
                  )}
                  {motherWeightDayLabel(entry.date, matingDate, birthDate) && (
                    <p className="basis-full text-xs text-muted-foreground">{motherWeightDayLabel(entry.date, matingDate, birthDate)}</p>
                  )}
                </div>
                {!readOnly && <Button type="button" variant="ghost" size="icon" className="h-11 w-11" aria-label={`Rediger veiing ${entry.date}`} onClick={() => { setEditingId(entry.id); setNewDate(entry.date); setNewWeight(String(entry.weight)); setNewNotes(entry.notes || ''); }}><Pencil className="h-4 w-4" /></Button>}
                {!readOnly && canDelete && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Slett veiing ${entry.date}`}
                    onClick={() => handleDelete(entry.id)}
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground italic">
          Ingen vektregistreringer ennå
        </p>
      )}
    </div>
  );
}
