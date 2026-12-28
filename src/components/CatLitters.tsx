import { reproductionLabel } from '@/lib/reproduction';
import { isDeadKitten } from '@/lib/kittenCounts';
import { KittenCountLabel } from '@/components/litters/KittenCountLabel';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { ChevronDown, ChevronRight, Baby, AlertTriangle } from 'lucide-react';
import { summarizeBornLitters, summarizeOffspring, type StudOffspring } from '@/lib/offspring';
import { CatOffspring } from '@/components/CatOffspring';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { KittenStatusEditor, type StatusKitten } from '@/components/kittens/KittenStatusEditor';
import { attachKittenBuyers } from '@/hooks/buyerInfo';
import { KeepKittenControl } from '@/components/litters/KeepKittenControl';

interface Props { catId: string; isMale: boolean }

interface CompKitten {
  id: string;
  litter_id: string;
  name: string | null;
  gender: string | null;
  complication_type: string | null;
  complication_notes: string | null;
  reserved_by: string | null;
  notes: string | null;
  ems_code: string | null;
  in_breeding: boolean;
  status: string | null;
}

export function CatLitters({ catId, isMale }: Props) {
  const queryClient = useQueryClient();
  const [openLitters, setOpenLitters] = useState<Record<string, boolean>>({});
  const [complOpen, setComplOpen] = useState(false);
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});

  const { data, isLoading } = useQuery({
    queryKey: ['cat-litters', catId],
    queryFn: async () => {
      const [ownResult, studResult] = await Promise.all([
        supabase
          .from('litters')
          .select('id, name, status, reproduction, birth_date, expected_date, mating_date, kitten_count, mother_id, father_id, external_father_name, mother:mother_id(name), father:father_id(name)')
          .or(`mother_id.eq.${catId},father_id.eq.${catId}`),
        supabase
          .from('stud_litters')
          .select('birth_date, kitten_count, offspring')
          .eq('sire_id', catId),
      ]);
      if (ownResult.error) throw ownResult.error;
      if (studResult.error) throw studResult.error;
      const litters = ownResult.data ?? [];
      const ids = litters.map((l) => l.id);
      let kittens: CompKitten[] = [];
      if (ids.length) {
        const { data: k, error: ke } = await supabase
          .from('kittens').select('id, litter_id, name, gender, complication_type, complication_notes, notes, ems_code, in_breeding, status').in('litter_id', ids).order('created_at').order('id');
        if (ke) throw ke;
        // Kjøper ligger i en egen tabell bare eieren ser; uten den ville statuslagring tømt kjøperen.
        kittens = await attachKittenBuyers((k ?? []).map((row) => ({ ...row, reserved_by: null })) as CompKitten[]);
      }
      const studLitters = (studResult.data ?? []).map((litter) => ({
        ...litter,
        offspring: (Array.isArray(litter.offspring) ? litter.offspring : []) as unknown as StudOffspring[],
      }));
      return { litters, kittens, studLitters };
    },
  });

  const saveNotes = useMutation({
    mutationFn: async ({ id, notes }: { id: string; notes: string }) => {
      const { error } = await supabase.from('kittens').update({ notes }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cat-litters', catId] });
      toast.success('Notat lagret');
    },
    onError: () => toast.error('Kunne ikke lagre notatet'),
  });

  const setKittenBreeding = useMutation({
    mutationFn: async ({ id, value }: { id: string; value: boolean }) => {
      const { error } = await supabase.from('kittens').update({ in_breeding: value }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cat-litters', catId] });
      queryClient.invalidateQueries({ queryKey: ['cat-offspring', catId] });
    },
    onError: () => toast.error('Kunne ikke lagre'),
  });

  if (isLoading) return null;
  const litters = [...(data?.litters ?? [])].sort((a, b) =>
    (b.birth_date || b.expected_date || b.mating_date || '').localeCompare(a.birth_date || a.expected_date || a.mating_date || ''));
  const kittens = data?.kittens ?? [];
  const compl = kittens.filter((k) => k.complication_type && k.complication_type !== 'none');
  const bornSummary = summarizeBornLitters(litters, kittens, data?.studLitters ?? []);
  const bornDeaths = kittens.filter(k => isDeadKitten(k) && litters.some(l => l.id === k.litter_id && l.birth_date)).length;
  const breedingSummary = summarizeOffspring(data?.studLitters ?? [], kittens.filter((k) => !isDeadKitten(k)));
  const complLabel: Record<string, string> = {
    stillborn: 'Dødfødt',
    deceased: 'Død',
    complications: 'Komplikasjoner',
    // Behold støtte for eldre lagrede verdier.
    died: 'Død',
    complication: 'Komplikasjon',
  };
  const statusLabel: Record<string, string> = {
    planned: 'Planlagt',
    pending: 'Ventende',
    active: 'Aktivt',
    completed: 'Avsluttet',
  };
  const fmt = (d?: string | null) => (d ? new Date(d).toLocaleDateString('nb-NO') : '');
  const litterName = (id: string) => litters.find((l) => l.id === id)?.name ?? '';

  return (
    <section className="border-t border-border pt-6" aria-label="Kull og avkom">
      <h2 className="text-lg font-semibold mb-4">Kull og avkom</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4 text-center">
        <div className="rounded-lg bg-muted p-3"><div className="text-2xl font-bold">{bornSummary.litters}</div><div className="text-xs text-muted-foreground">Kull født</div></div>
        <div className="rounded-lg bg-muted p-3"><div className="text-2xl font-bold"><KittenCountLabel total={bornSummary.kittens + bornDeaths} dead={bornDeaths} /></div><div className="text-xs text-muted-foreground">Kattunger</div></div>
        <div className="rounded-lg bg-muted p-3"><div className="text-2xl font-bold">{breedingSummary.inBreeding}</div><div className="text-xs text-muted-foreground">I avl</div></div>
        <Button
          variant="ghost"
          onClick={() => compl.length > 0 && setComplOpen(true)}
          className={`h-auto flex-col rounded-lg bg-muted p-3 min-h-[44px] transition-colors ${compl.length > 0 ? 'hover:bg-muted/70 cursor-pointer' : 'cursor-default'}`}
        >
          <div className="text-2xl font-bold">{compl.length}</div>
          <div className="text-xs text-muted-foreground">Komplikasjoner</div>
        </Button>
      </div>
      <h3 className="text-sm font-semibold text-muted-foreground mb-1">Egne kull</h3>
      {litters.length === 0 ? (
        <p className="text-sm text-muted-foreground">Ingen egne kull registrert.</p>
      ) : (
        <ul className="divide-y divide-border">
          {litters.map((l: any) => {
            const lk = kittens.filter((k) => k.litter_id === l.id);
            const lc = lk.filter((k) => k.complication_type && k.complication_type !== 'none');
            const partner = l.mother_id === catId ? (l.father?.name || l.external_father_name) : l.mother?.name;
            const total = lk.length || l.kitten_count || 0;
            const dead = lk.filter(isDeadKitten).length;
            const prefix = [fmt(l.birth_date || l.expected_date || l.mating_date), partner && `med ${partner}`].filter(Boolean).join(' · ');
            return (
              <li key={l.id}>
                <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" aria-label={`Vis avkom i kull ${l.name}`} aria-expanded={!!openLitters[l.id]} onClick={() => setOpenLitters((current) => ({ ...current, [l.id]: !current[l.id] }))} className="shrink-0">
                  {openLitters[l.id] ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </Button>
                <Link to={`/litters/${l.id}`} className="flex flex-1 min-w-0 items-center gap-3 py-3 min-h-[44px] hover:bg-muted/50 rounded-md px-2">
                  <Baby className="h-4 w-4 text-primary shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{l.name}</div>
                    {l.reproduction && <p className="text-xs text-muted-foreground break-words">{reproductionLabel(l.reproduction, l.birth_date)}</p>}
                    <div className="text-xs text-muted-foreground truncate">
                      {prefix}
                      {total > 0 && (
                        <>
                          {prefix && ' · '}
                          <KittenCountLabel total={total} dead={dead} noun="kattunger" />
                        </>
                      )}
                    </div>
                    {lc.length > 0 && (
                      <div className="text-xs text-destructive flex items-center gap-1 mt-0.5">
                        <AlertTriangle className="h-3 w-3" />
                        {lc.map((k) => complLabel[k.complication_type ?? ''] || k.complication_type).join(', ')}
                      </div>
                    )}
                  </div>
                  <Badge variant="outline" className="shrink-0">{statusLabel[l.status] || l.status}</Badge>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </Link>
                </div>
                {openLitters[l.id] && (
                  <ul className="ml-4 sm:ml-10 border-l border-border pl-3 mb-3 divide-y divide-border">
                    {lk.length === 0 && <li className="py-2 text-sm text-muted-foreground">Ingen kattunger registrert.</li>}
                    {lk.map((k) => (
                      <li key={k.id} className="flex flex-wrap items-center gap-3 py-3 min-h-[44px]">
                        <div className="flex-1 min-w-0 basis-full sm:basis-0">
                          <div className="text-sm font-medium break-words">{k.name || 'Navnløs kattunge'}</div>
                          <div className="text-xs text-muted-foreground">{[k.ems_code, k.gender === 'male' ? 'Hann' : k.gender === 'female' ? 'Hunn' : '', complLabel[k.complication_type ?? '']].filter(Boolean).join(' · ')}</div>
                        </div>
                        <KittenStatusEditor key={`${k.id}-${k.status}-${k.complication_type}`} kitten={k as StatusKitten} />
                        {(!k.complication_type || k.complication_type === 'none') && <>
                          <Label htmlFor={`avl-${k.id}`} className="text-xs shrink-0">I avl</Label>
                          <Switch id={`avl-${k.id}`} checked={k.in_breeding} disabled={setKittenBreeding.isPending} onCheckedChange={(value) => setKittenBreeding.mutate({ id: k.id, value })} />
                          <KeepKittenControl id={k.id} litterId={k.litter_id} name={k.name} gender={k.gender} status={k.status} />
                        </>}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <CatOffspring catId={catId} isMale={isMale} />

      <Dialog open={complOpen} onOpenChange={setComplOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Komplikasjoner</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {compl.map((k) => {
              const current = draftNotes[k.id] ?? k.notes ?? '';
              const dirty = draftNotes[k.id] !== undefined && draftNotes[k.id] !== (k.notes ?? '');
              return (
                <div key={k.id} className="rounded-lg border border-border p-3 space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />
                    <span className="font-medium">{k.name || 'Navnløs kattunge'}</span>
                    <Badge variant="destructive">{complLabel[k.complication_type ?? ''] || k.complication_type}</Badge>
                    <Link
                      to={`/litters/${k.litter_id}`}
                      className="text-xs text-primary hover:underline ml-auto"
                      onClick={() => setComplOpen(false)}
                    >
                      {litterName(k.litter_id)}
                    </Link>
                  </div>
                  <Textarea
                    value={current}
                    onChange={(e) => setDraftNotes((d) => ({ ...d, [k.id]: e.target.value }))}
                    placeholder="Skriv notater om komplikasjonen ..."
                    rows={3}
                  />
                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      disabled={!dirty || saveNotes.isPending}
                      onClick={() => saveNotes.mutate({ id: k.id, notes: current })}
                    >
                      Lagre notat
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
