import { useFosterAccess } from '@/hooks/useFosterAccess';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PrivacyHint } from '@/components/PrivacyHint';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export function KittenBuyerPicker({ value, onChange }: { value: string; onChange: (name: string) => void }) {
  const { data: people = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['waitlist', 'kitten-picker'],
    queryFn: async () => {
      const rows: { id: string; name: string; joined_date: string }[] = [];
      let offset = 0;
      for (;;) {
        const { data, error } = await supabase.from('waitlist_entries').select('id, name, joined_date')
          .order('joined_date', { ascending: true }).order('id', { ascending: true }).range(offset, offset + 199);
        if (error) throw error;
        if (!data?.length) return rows;
        rows.push(...data);
        offset += data.length;
      }
    },
  });
  const { isFoster } = useFosterAccess();
  // Buyers and the waiting list belong to the breeder only.
  if (isFoster) return null;
  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="kitten-waitlist-person">Velg fra interesselisten</Label>
        <Select value="" onValueChange={(id) => { const person = people.find((p) => p.id === id); if (person) onChange(person.name); }} disabled={isLoading || isError || !people.length}>
          <SelectTrigger id="kitten-waitlist-person"><SelectValue placeholder={isLoading ? 'Henter interesselisten…' : 'Velg person'} /></SelectTrigger>
          <SelectContent>{people.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} · {p.joined_date.split('-').reverse().join('.')}</SelectItem>)}</SelectContent>
        </Select>
        {isError ? <div className="flex items-center gap-2"><p className="text-sm text-destructive">Kunne ikke hente interesselisten.</p><Button type="button" variant="outline" size="sm" onClick={() => refetch()}>Prøv igjen</Button></div> : !isLoading && !people.length && <p className="text-sm text-muted-foreground">Ingen på interesselisten ennå. Du kan skrive inn et navn nedenfor.</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="kitten-buyer">Interessert / kjøper</Label>
        <Input id="kitten-buyer" value={value} maxLength={200} onChange={(e) => onChange(e.target.value)} placeholder="Velg fra listen eller skriv navn" />
        <PrivacyHint />
      </div>
    </div>
  );
}