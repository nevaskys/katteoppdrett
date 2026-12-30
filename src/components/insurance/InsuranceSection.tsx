import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { format } from 'date-fns';
import { Plus, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useKittensByLitter } from '@/hooks/useKittens';
import { CollapsibleSection } from '@/components/CollapsibleSection';
import { useMoveTask, useTasks } from '@/hooks/useTasks';
import { useInsuranceCosts, useInsurancePolicies, type InsuranceTarget } from '@/hooks/useInsurance';
import { isDeadKitten } from '@/lib/kittenCounts';
import { kittenInsuranceLabel, kittenInsuranceStatus } from '@/lib/insurance';
import type { Task } from '@/types';
import { InsuranceDialog } from './InsuranceDialog';
import { InsurancePolicyCard } from './InsurancePolicyCard';
import { InsuranceTaskChecklist } from './InsuranceTaskChecklist';
import { InsuranceDisclaimer } from './InsuranceHints';

/** A reminder the app made for the litter, with the day it falls on open for change. */
function LitterReminder({ task, label, children }: { task: Task; label: string; children?: React.ReactNode }) {
  const move = useMoveTask();
  const done = task.status === 'completed';
  return (
    <div className="space-y-2 rounded-lg border p-3" data-testid={`reminder-${task.autoKind}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">{label}</p>
        {done && <Badge variant="secondary">Kvittert ut</Badge>}
      </div>
      <div>
        <Label htmlFor={`reminder-${task.id}`}>Påminnelsesdato</Label>
        <Input id={`reminder-${task.id}`} type="date" className="max-w-48" defaultValue={task.dueDate} key={task.dueDate} disabled={move.isPending}
          onChange={(e) => { if (e.target.value && e.target.value !== task.dueDate) move.mutate({ id: task.id, dueDate: e.target.value }); }} />
      </div>
      {move.isError && <p role="alert" className="text-sm text-destructive">Kunne ikke flytte påminnelsen.</p>}
      {children}
    </div>
  );
}

function LitterInsurance({ litterId, name, onAdd }: { litterId: string; name: string; onAdd: (target: InsuranceTarget) => void }) {
  const { data: policies = [] } = useInsurancePolicies({ litterId });
  const { data: costs = [] } = useInsuranceCosts();
  const { data: kittens = [], isLoading, isError } = useKittensByLitter(litterId);
  const { data: tasks = [] } = useTasks();
  const today = format(new Date(), 'yyyy-MM-dd');
  const living = kittens.filter((kitten) => !isDeadKitten(kitten));
  const fiveWeeks = tasks.find((task) => task.litterId === litterId && task.autoKind === 'litter_insurance');
  const delivery = tasks.find((task) => task.litterId === litterId && task.autoKind === 'litter_delivery_insurance');

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-muted-foreground">Kattungenes forsikring</h3>
        {isLoading && <p role="status" className="text-sm text-muted-foreground">Henter kattungene …</p>}
        {isError && <p role="alert" className="text-sm text-destructive">Kunne ikke hente kattungene.</p>}
        {!isLoading && !isError && living.length === 0 && <p className="text-sm text-muted-foreground">Ingen kattunger er registrert på kullet ennå.</p>}
        <ul className="space-y-2">
          {living.map((kitten, index) => {
            const kittenName = kitten.name || `Kattunge ${index + 1}`;
            const status = kittenInsuranceStatus(kitten.id, policies, today);
            const target: InsuranceTarget = { scope: 'kitten', litterId, kittenId: kitten.id, name: `${kittenName} (${name})` };
            const own = policies.filter((policy) => policy.kitten_id === kitten.id);
            return (
              <li key={kitten.id} className="space-y-2 rounded-lg border p-3" data-testid="kitten-insurance">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium break-words">{kittenName}</p>
                    <p className={`text-sm break-words ${status.kind === 'none' ? 'text-muted-foreground' : ''}`}>{kittenInsuranceLabel(status)}</p>
                  </div>
                  <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={() => onAdd(target)}>
                    <Plus className="mr-1 h-4 w-4" />Egen forsikring
                  </Button>
                </div>
                {own.map((policy) => <InsurancePolicyCard key={policy.id} policy={policy} target={target} costs={costs} />)}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-muted-foreground">Påminnelser</h3>
        {!fiveWeeks && !delivery && <p className="text-sm text-muted-foreground">Påminnelsene om forsikring lages når kullet har fått fødselsdato.</p>}
        {fiveWeeks && (
          <LitterReminder task={fiveWeeks} label="Vurder individuell forsikring av kattungene (5 uker)">
            <p className="text-xs text-muted-foreground">Flytt datoen hvis selskapets vilkår eller kullforsikringen tilsier et annet tidspunkt.</p>
            <InsuranceTaskChecklist task={fiveWeeks} />
          </LitterReminder>
        )}
        {delivery && <LitterReminder task={delivery} label="Forsikring ved levering" />}
      </div>
    </div>
  );
}

/** Insurance on a cat's page or a litter's page; the litter also shows every kitten's insurance status. */
export function InsuranceSection(props: { catId: string; name: string } | { litterId: string; name: string }) {
  const isCat = 'catId' in props;
  const filter = isCat ? { catId: props.catId } : { litterId: props.litterId };
  const target: InsuranceTarget = isCat
    ? { scope: 'cat', catId: props.catId, name: props.name }
    : { scope: 'litter', litterId: props.litterId, name: props.name };
  const { data: policies = [], isLoading, isError } = useInsurancePolicies(filter);
  const { data: costs = [] } = useInsuranceCosts();
  const [adding, setAdding] = useState<InsuranceTarget | null>(null);
  const location = useLocation();
  const ref = useRef<HTMLDetailsElement>(null);
  const shown = policies.filter((policy) => policy.scope === target.scope);

  useEffect(() => {
    if (location.hash === '#forsikring' && !isLoading) {
      if (ref.current) ref.current.open = true;
      ref.current?.scrollIntoView({ block: 'start' });
    }
  }, [location.hash, isLoading]);

  return (
    <>
      <CollapsibleSection
        id="forsikring"
        detailsRef={ref}
        defaultOpen={location.hash === '#forsikring'}
        title="Forsikring"
        icon={<ShieldCheck className="h-5 w-5 shrink-0 text-muted-foreground" />}
        summary={policies.length > 0 ? `${policies.length} ${policies.length === 1 ? 'forsikring' : 'forsikringer'}` : undefined}
        className="stat-card scroll-mt-20"
        contentClassName="space-y-4 pt-4"
      >
        <div className="flex justify-end">
          <Button type="button" variant="outline" className="min-h-11" onClick={() => setAdding(target)}>
            <Plus className="mr-2 h-4 w-4" />{isCat ? 'Ny forsikring' : 'Ny kullforsikring'}
          </Button>
        </div>
        {isLoading && <p role="status" className="text-sm text-muted-foreground">Henter forsikring …</p>}
        {isError && <p role="alert" className="text-sm text-destructive">Kunne ikke hente forsikringene. Prøv å åpne siden på nytt.</p>}
        {!isLoading && !isError && shown.length === 0 && (
          <p className="text-sm text-muted-foreground">{isCat ? 'Ingen forsikring registrert på katten.' : 'Ingen felles kullforsikring registrert.'}</p>
        )}
        {!isCat && shown.length > 0 && <h3 className="text-sm font-semibold text-muted-foreground">Kullforsikring</h3>}
        <div className="space-y-3">
          {shown.map((policy) => <InsurancePolicyCard key={policy.id} policy={policy} target={target} costs={costs} />)}
        </div>
        {!isCat && <LitterInsurance litterId={props.litterId} name={props.name} onAdd={setAdding} />}
        <InsuranceDisclaimer />
      </CollapsibleSection>
      {adding && <InsuranceDialog target={adding} onClose={() => setAdding(null)} />}
    </>
  );
}
