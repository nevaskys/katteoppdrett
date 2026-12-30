import { useState } from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { normalizeCatName } from '@/lib/catNameMatch';
import { newestFirst, norwegianDate } from '@/lib/economy';
import { cn } from '@/lib/utils';

interface PickableCat { id: string; name: string; birthDate: string }

/** Cat picker with search. The list opens inside the form, so it scrolls normally within a dialog. */
export function CatSearchSelect({ id, cats, value, onChange }: {
  id: string;
  cats: PickableCat[];
  value: string;
  onChange: (catId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const query = normalizeCatName(search);
  const matches = newestFirst(cats.filter((c) => normalizeCatName(c.name).includes(query)), (c) => c.birthDate, (c) => c.name);
  const selected = cats.find((c) => c.id === value);
  const pick = (catId: string) => { onChange(catId); setOpen(false); setSearch(''); };

  return (
    <div>
      <Button id={id} type="button" variant="outline" aria-expanded={open} className="w-full justify-between font-normal" onClick={() => { setOpen((o) => !o); setSearch(''); }}>
        <span className="truncate">{selected?.name ?? (value ? 'Katt' : 'Ikke knyttet')}</span>
        <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
      </Button>
      {open && (
        <Command shouldFilter={false} label="Søk etter katt" className="mt-1 h-auto border">
          <CommandInput autoFocus placeholder="Søk etter katt…" value={search} onValueChange={setSearch} />
          <CommandList className="max-h-56">
            <CommandEmpty>Ingen katter passer søket.</CommandEmpty>
            {!query && <CommandItem value="none" onSelect={() => pick('')} className="min-h-11">Ikke knyttet</CommandItem>}
            {matches.map((c) => (
              <CommandItem key={c.id} value={c.id} onSelect={() => pick(c.id)} className="min-h-11 gap-2">
                <Check className={cn('h-4 w-4 shrink-0', c.id === value ? 'opacity-100' : 'opacity-0')} />
                <span className="flex-1 break-words">{c.name}</span>
                {c.birthDate && <span className="text-xs text-muted-foreground">{norwegianDate(c.birthDate)}</span>}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      )}
    </div>
  );
}
