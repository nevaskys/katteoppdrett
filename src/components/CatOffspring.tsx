import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { type StudOffspring } from '@/lib/offspring';

interface Props { catId: string; isMale: boolean }

interface StudLitter {
  id: string;
  mother_name: string;
  breeder: string | null;
  birth_date: string | null;
  kitten_count: number | null;
  notes: string | null;
  offspring: StudOffspring[];
}

const fmt = (d?: string | null) => (d ? new Date(d).toLocaleDateString('nb-NO') : '');
const genderLabel = (g?: string | null) => (g === 'male' ? 'Hann' : g === 'female' ? 'Hunn' : '');
const newId = () => crypto.randomUUID();

export function CatOffspring({ catId, isMale }: Props) {
  const qc = useQueryClient();
  const key = ['cat-offspring', catId];
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ mother: '', breeder: '', date: '', names: '' });

  const { data, isLoading } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const stud = await supabase.from('stud_litters').select('id, mother_name, breeder, birth_date, kitten_count, notes, offspring').eq('sire_id', catId).order('birth_date', { ascending: false });
      if (stud.error) throw stud.error;
      return {
        stud: (stud.data ?? []).map((s) => ({ ...s, offspring: (Array.isArray(s.offspring) ? s.offspring : []) as unknown as StudOffspring[] })) as StudLitter[],
      };
    },
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: key });
    qc.invalidateQueries({ queryKey: ['cat-litters', catId] });
  };
  const fail = () => toast.error('Kunne ikke lagre');

  const saveOffspring = useMutation({
    mutationFn: async ({ id, offspring }: { id: string; offspring: StudOffspring[] }) => {
      const { error } = await supabase.from('stud_litters').update({ offspring: offspring as never, kitten_count: offspring.length }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: invalidate,
    onError: fail,
  });

  const addLitter = useMutation({
    mutationFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error('not signed in');
      const offspring: StudOffspring[] = form.names.split('\n').map((n) => n.trim()).filter(Boolean)
        .map((name) => ({ id: newId(), name, inBreeding: false, home: '', notes: '' }));
      const { error } = await supabase.from('stud_litters').insert({
        user_id: u.user.id, sire_id: catId, mother_name: form.mother.trim(), breeder: form.breeder.trim() || null,
        birth_date: form.date || null, kitten_count: offspring.length, offspring: offspring as never,
      });
      if (error) throw error;
    },
    onSuccess: () => { invalidate(); setAddOpen(false); setForm({ mother: '', breeder: '', date: '', names: '' }); toast.success('Kull lagt til'); },
    onError: fail,
  });

  const deleteLitter = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('stud_litters').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: invalidate,
    onError: fail,
  });

  if (isLoading || !data) return null;
  const { stud } = data;
  if (!isMale && stud.length === 0) return null;
  const patch = (l: StudLitter, id: string, p: Partial<StudOffspring>) =>
    saveOffspring.mutate({ id: l.id, offspring: l.offspring.map((o) => (o.id === id ? { ...o, ...p } : o)) });

  return (
    <div className="mt-4 border-t border-border pt-4">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h3 className="text-sm font-semibold text-muted-foreground">Kull hos andre oppdrettere</h3>
        {isMale && (
          <Button size="sm" variant="outline" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4 mr-1" />Kull hos andre
          </Button>
        )}
      </div>

      {stud.length > 0 && (
        <>
          <ul className="divide-y divide-border mb-4">
            {stud.map((l) => {
              const isOpen = !!open[l.id];
              const avl = l.offspring.filter((o) => o.inBreeding).length;
              return (
                <li key={l.id}>
                  <Button
                    variant="ghost"
                    aria-expanded={isOpen}
                    onClick={() => setOpen((s) => ({ ...s, [l.id]: !isOpen }))}
                    className="w-full h-auto justify-start gap-2 py-3 px-2 min-h-[44px] text-left whitespace-normal"
                  >
                    {isOpen ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{l.mother_name}</div>
                      <div className="text-xs text-muted-foreground truncate">
                        {[fmt(l.birth_date), l.breeder && `hos ${l.breeder}`, `${l.kitten_count ?? l.offspring.length} kattunger`].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    {avl > 0 && <Badge className="shrink-0">{avl} i avl</Badge>}
                  </Button>
                  {isOpen && (
                    <div className="pb-3 pl-8 pr-2 space-y-2">
                      {l.offspring.map((o) => (
                        <div key={o.id} className="rounded-md border border-border p-2 space-y-2">
                          <div className="flex items-center gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium break-words">{o.name}</div>
                              <div className="text-xs text-muted-foreground">
                                {[o.emsCode, genderLabel(o.gender), o.registrationNumber].filter(Boolean).join(' · ')}
                              </div>
                            </div>
                            <Label htmlFor={`avl-${o.id}`} className="text-xs shrink-0">I avl</Label>
                            <Switch id={`avl-${o.id}`} checked={o.inBreeding} onCheckedChange={(v) => patch(l, o.id, { inBreeding: v })} />
                          </div>
                          {o.inBreeding && (
                            <Input
                              defaultValue={o.home ?? ''}
                              placeholder="Hos hvem? (oppdretter / eier)"
                              aria-label={`Hos hvem er ${o.name}`}
                              onBlur={(e) => e.target.value !== (o.home ?? '') && patch(l, o.id, { home: e.target.value })}
                            />
                          )}
                        </div>
                      ))}
                      <div className="flex justify-end">
                        <Button
                          size="sm" variant="ghost" className="text-destructive"
                          onClick={() => window.confirm(`Slette kullet med ${l.mother_name}?`) && deleteLitter.mutate(l.id)}
                        >
                          <Trash2 className="h-4 w-4 mr-1" />Slett kull
                        </Button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Kull hos annen oppdretter</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label htmlFor="sl-mother">Mor</Label><Input id="sl-mother" value={form.mother} onChange={(e) => setForm({ ...form, mother: e.target.value })} /></div>
            <div><Label htmlFor="sl-breeder">Oppdretter</Label><Input id="sl-breeder" value={form.breeder} onChange={(e) => setForm({ ...form, breeder: e.target.value })} /></div>
            <div><Label htmlFor="sl-date">Fødselsdato</Label><Input id="sl-date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
            <div>
              <Label htmlFor="sl-names">Avkom (ett navn per linje)</Label>
              <textarea id="sl-names" rows={4} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.names} onChange={(e) => setForm({ ...form, names: e.target.value })} />
            </div>
            <div className="flex justify-end">
              <Button disabled={!form.mother.trim() || addLitter.isPending} onClick={() => addLitter.mutate()}>Lagre</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
