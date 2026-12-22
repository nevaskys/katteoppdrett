import { useEffect, useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { useKittensByLitter } from '@/hooks/useKittens';
import { useSetTaskChecked } from '@/hooks/useTasks';
import { isDeadKitten } from '@/lib/kittenCounts';
import { checklistDone } from '@/lib/insurance';
import type { Task } from '@/types';

/** Ticks the five-week insurance reminder off kitten by kitten; the task is done when all living kittens are ticked. */
export function InsuranceTaskChecklist({ task }: { task: Task }) {
  const { data: kittens = [], isLoading, isError } = useKittensByLitter(task.litterId);
  const setChecked = useSetTaskChecked();
  const living = kittens.filter((kitten) => !isDeadKitten(kitten));
  // The tick shows at once; what is saved replaces it, and a failed save takes it back.
  const [local, setLocal] = useState<string[] | null>(null);
  const saved = (task.checkedIds ?? []).join('|');
  useEffect(() => setLocal(null), [saved]);
  const checked = local ?? task.checkedIds ?? [];
  if (isLoading) return <p role="status" className="text-sm text-muted-foreground">Henter kattungene …</p>;
  if (isError) return <p role="alert" className="text-sm text-destructive">Kunne ikke hente kattungene.</p>;
  if (!living.length) return <p className="text-sm text-muted-foreground">Ingen kattunger er registrert på kullet ennå.</p>;
  const toggle = (id: string, on: boolean) => {
    const next = on ? [...new Set([...checked, id])] : checked.filter((value) => value !== id);
    setLocal(next);
    setChecked.mutate(
      { id: task.id, checkedIds: next, done: checklistDone(next, living.map((kitten) => kitten.id)) },
      { onError: () => setLocal(null) },
    );
  };
  return (
    <div className="space-y-1" role="group" aria-label="Kvitter ut per kattunge">
      <p className="text-xs text-muted-foreground">Kvitter ut når forsikring er vurdert for kattungen:</p>
      <ul className="grid gap-1 sm:grid-cols-2">
        {living.map((kitten, index) => (
          <li key={kitten.id}>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <Checkbox checked={checked.includes(kitten.id)} onCheckedChange={(value) => toggle(kitten.id, value === true)} />
              <span className="break-words">{kitten.name || `Kattunge ${index + 1}`}</span>
            </label>
          </li>
        ))}
      </ul>
      {setChecked.isError && <p role="alert" className="text-sm text-destructive">Kunne ikke lagre avkrysningen.</p>}
    </div>
  );
}
