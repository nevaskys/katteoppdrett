import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Plus, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useCats } from '@/hooks/useCats';
import { useLittersGrouped } from '@/hooks/useLittersNew';
import { useTasks } from '@/hooks/useTasks';
import { useInsuranceCosts, useInsurancePolicies, type InsuranceTarget } from '@/hooks/useInsurance';
import type { InsurancePolicy } from '@/lib/insurance';
import { InsuranceDialog } from '@/components/insurance/InsuranceDialog';
import { InsurancePolicyCard } from '@/components/insurance/InsurancePolicyCard';
import { InsuranceDisclaimer, RedactionHint } from '@/components/insurance/InsuranceHints';
import { InsuranceReminderList, dueInsuranceTasks } from '@/components/insurance/InsuranceNotice';

function useKittenNames(ids: string[]) {
  return useQuery({
    queryKey: ['insurance', 'kitten-names', ids.join('|')],
    enabled: ids.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.from('kittens').select('id, name').in('id', ids);
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((kitten) => [kitten.id, kitten.name || 'Kattunge']));
    },
  });
}

/** Chooses what a new insurance is for; a single kitten is insured from its litter's page. */
function TargetPicker({ cats, litters, onPick, onClose }: {
  cats: { id: string; name: string }[]; litters: { id: string; name: string }[];
  onPick: (target: InsuranceTarget) => void; onClose: () => void;
}) {
  const [scope, setScope] = useState<'cat' | 'litter'>('cat');
  const [id, setId] = useState('');
  const list = scope === 'cat' ? cats : litters;
  const chosen = list.find((item) => item.id === id);
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ny forsikring</DialogTitle>
          <DialogDescription>Velg hva forsikringen gjelder. Forsikring på en enkelt kattunge legger du inn fra kullet.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label htmlFor="ins-scope">Gjelder</Label>
            <Select value={scope} onValueChange={(value) => { setScope(value as 'cat' | 'litter'); setId(''); }}>
              <SelectTrigger id="ins-scope"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="cat">En katt</SelectItem><SelectItem value="litter">Et kull</SelectItem></SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="ins-target">{scope === 'cat' ? 'Katt' : 'Kull'}</Label>
            <Select value={id || undefined} onValueChange={setId}>
              <SelectTrigger id="ins-target"><SelectValue placeholder="Velg" /></SelectTrigger>
              <SelectContent>{list.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Avbryt</Button>
          <Button type="button" disabled={!chosen}
            onClick={() => chosen && onPick(scope === 'cat' ? { scope, catId: chosen.id, name: chosen.name } : { scope, litterId: chosen.id, name: chosen.name })}>
            Fortsett
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function InsurancePage() {
  const { data: policies = [], isLoading, isError } = useInsurancePolicies();
  const { data: costs = [] } = useInsuranceCosts();
  const { data: cats = [] } = useCats();
  const { data: grouped } = useLittersGrouped();
  const { data: tasks = [] } = useTasks();
  const litters = grouped?.all ?? [];
  const { data: kittenNames = {} } = useKittenNames(policies.flatMap((policy) => (policy.kitten_id ? [policy.kitten_id] : [])));
  const [picking, setPicking] = useState(false);
  const [adding, setAdding] = useState<InsuranceTarget | null>(null);
  const reminders = dueInsuranceTasks(tasks, null);

  const targetOf = (policy: InsurancePolicy): InsuranceTarget & { href: string } => {
    const litterName = litters.find((litter) => litter.id === policy.litter_id)?.name ?? 'kull';
    if (policy.scope === 'cat') return { scope: 'cat', catId: policy.cat_id ?? undefined, name: cats.find((cat) => cat.id === policy.cat_id)?.name ?? 'Katt', href: `/cats/${policy.cat_id}#forsikring` };
    if (policy.scope === 'kitten') return { scope: 'kitten', litterId: policy.litter_id ?? undefined, kittenId: policy.kitten_id ?? undefined, name: `${kittenNames[policy.kitten_id ?? ''] ?? 'Kattunge'} (${litterName})`, href: `/litters/${policy.litter_id}#forsikring` };
    return { scope: 'litter', litterId: policy.litter_id ?? undefined, name: litterName, href: `/litters/${policy.litter_id}#forsikring` };
  };
  const groups = [
    ['cat', 'Katter'], ['litter', 'Kullforsikringer'], ['kitten', 'Kattunger'],
  ].map(([scope, title]) => ({ title, items: policies.filter((policy) => policy.scope === scope) })).filter((group) => group.items.length);

  return (
    <div className="space-y-6">
      <div className="page-header">
        <h1 className="page-title flex items-center gap-3"><ShieldCheck className="h-8 w-8 text-muted-foreground" />Forsikring</h1>
        <Button onClick={() => setPicking(true)} className="min-h-11"><Plus className="mr-2 h-4 w-4" />Ny forsikring</Button>
      </div>

      <div className="stat-card space-y-2">
        <InsuranceDisclaimer />
        <RedactionHint />
      </div>

      <section className="stat-card space-y-2" aria-label="Påminnelser om forsikring">
        <h2 className="text-lg font-semibold">Påminnelser</h2>
        {reminders.length === 0
          ? <p className="text-sm text-muted-foreground">Ingen åpne påminnelser. Fornyelse, utløp, karenstid, levering og endringer i avlsforsikring dukker opp her og i Oppgaver.</p>
          : <InsuranceReminderList tasks={reminders} />}
      </section>

      {isLoading && <div className="flex h-32 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}
      {isError && <p role="alert" className="text-sm text-destructive">Kunne ikke hente forsikringene. Prøv å åpne siden på nytt.</p>}
      {!isLoading && !isError && policies.length === 0 && (
        <div className="stat-card text-center">
          <p className="text-sm text-muted-foreground">Ingen forsikringer registrert ennå. Legg inn den første her, eller fra siden til en katt eller et kull.</p>
        </div>
      )}
      {groups.map((group) => (
        <section key={group.title} className="stat-card space-y-3" aria-label={group.title}>
          <h2 className="text-lg font-semibold">{group.title}</h2>
          {group.items.map((policy) => {
            const target = targetOf(policy);
            return (
              <div key={policy.id} className="space-y-1">
                <Link to={target.href} className="inline-flex min-h-9 items-center text-sm font-medium underline-offset-2 hover:underline">{target.name}</Link>
                <InsurancePolicyCard policy={policy} target={target} costs={costs} />
              </div>
            );
          })}
        </section>
      ))}

      {picking && <TargetPicker cats={cats} litters={litters} onClose={() => setPicking(false)} onPick={(target) => { setPicking(false); setAdding(target); }} />}
      {adding && <InsuranceDialog target={adding} onClose={() => setAdding(null)} />}
    </div>
  );
}
