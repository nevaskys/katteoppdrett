import { useFosterAccount } from '@/hooks/useFoster';
import { useState } from 'react';
import { CatsCategoryIcon } from '@/components/CategoryCatIcons';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown } from 'lucide-react';
import { Plus, Cat as CatIcon, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useCatBrowser } from '@/hooks/useCats';
import { CAT_PAGE_SIZE, CAT_SORTS, catSortOf, catOrderLabels } from '@/lib/catBrowsing';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Cat } from '@/types';

// One light query for the whole page: which litter letters belong to which cat.
function useLitterLettersByCat() {
  return useQuery({
    queryKey: ['litter-letters-by-cat'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('litters')
        .select('name, mother_id, father_id')
        .order('name');
      if (error) throw error;
      const map = new Map<string, string[]>();
      const add = (catId: string | null, name: string) => {
        if (!catId || !name) return;
        const list = map.get(catId) ?? [];
        if (!list.includes(name)) list.push(name);
        map.set(catId, list);
      };
      (data ?? []).forEach((l: { name: string; mother_id: string | null; father_id: string | null }) => {
        add(l.mother_id, l.name);
        add(l.father_id, l.name);
      });
      map.forEach(list => list.sort((a, b) => a.localeCompare(b, 'nb')));
      return map;
    },
  });
}

export default function CatsList() {
  const { isFoster } = useFosterAccount();
  const [params, setParams] = useSearchParams();
  const search = params.get('q') || '';
  const sort = catSortOf(params.get('sort'));
  const descending = params.get('direction') === 'desc';
  const page = Math.max(1, parseInt(params.get('page') || '1', 10) || 1);
  const { data, isLoading, isError, refetch } = useCatBrowser(search, sort, descending, page);
  const cats = data?.cats ?? [];
  const total = data?.total ?? 0;
  const change = (key: string, value: string) => setParams(previous => {
    const next = new URLSearchParams(previous);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page');
    return next;
  }, { replace: true });
  const { data: litterLetters } = useLitterLettersByCat();

  const [showRetired, setShowRetired] = useState(false);
  const [showBorrowed, setShowBorrowed] = useState(false);
  const retiredCats = cats.filter(cat => cat.retired);
  const borrowedCats = cats.filter(cat => !cat.retired && cat.loanStatus === 'borrowed');
  const active = cats.filter(cat => !cat.retired && cat.loanStatus !== 'borrowed');
  const femaleCats = active.filter(cat => cat.gender === 'female');
  const maleCats = active.filter(cat => cat.gender === 'male');


  const CatCard = ({ cat }: { cat: Cat }) => {
    const letters = litterLetters?.get(cat.id) ?? [];
    const born = cat.birthDate ? new Date(cat.birthDate).toLocaleDateString('nb-NO') : '';
    return (
      <Link
        to={`/cats/${cat.id}`}
        className="stat-card block hover:shadow-md transition-shadow group"
      >
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center flex-shrink-0 overflow-hidden">
            {cat.images[0] ? (
              <img src={cat.images[0]} alt={cat.name} className="h-full w-full object-cover" />
            ) : (
              <CatIcon className="h-6 w-6 text-accent-foreground/50" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors break-words">
              {cat.name}
            </h3>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <Badge
                className={cat.gender === 'female'
                  ? 'bg-pink-100 text-pink-700 hover:bg-pink-100 border-pink-200'
                  : 'bg-blue-100 text-blue-700 hover:bg-blue-100 border-blue-200'
                }
              >
                {cat.gender === 'female' ? '♀ Hunn' : '♂ Hann'}
              </Badge>
              <span className="text-xs text-muted-foreground">{cat.emsCode || cat.color}</span>
              {born && <span className="text-xs text-muted-foreground">Født {born}</span>}
            </div>
            {letters.length > 0 && (
              <p className="text-sm text-foreground/80 mt-2">Kull {letters.join(', ')}</p>
            )}
          </div>
        </div>
      </Link>
    );
  };

  return (
    <div className="space-y-6 bg-background">
      <div className="page-header">
        <h1 className="page-title flex items-center gap-3"><CatsCategoryIcon className="h-14 w-14" />{isFoster ? 'Delt med meg' : 'Mine katter'}</h1>
        {!isFoster && <Button asChild>
          <Link to="/cats/new"><Plus className="h-4 w-4 mr-2" /> Legg til katt</Link>
        </Button>}
      </div>

      <div className="grid gap-3 rounded-lg border bg-card p-3 sm:grid-cols-3">
        <div className="space-y-1"><Label htmlFor="cat-search">Søk etter katt</Label><Input id="cat-search" type="search" placeholder="Søk på kattens navn" value={search} onChange={e => change('q', e.target.value)} /></div>
        <div className="space-y-1"><Label htmlFor="cat-sort">Sorter etter</Label><Select value={sort} onValueChange={v => change('sort', v)}><SelectTrigger id="cat-sort"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(CAT_SORTS).map(([value,label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1"><Label htmlFor="cat-order">Rekkefølge</Label><Select value={descending ? 'desc' : 'asc'} onValueChange={v => change('direction', v)}><SelectTrigger id="cat-order"><SelectValue /></SelectTrigger><SelectContent>{catOrderLabels(sort).map((label,i) => <SelectItem key={i} value={i ? 'desc' : 'asc'}>{label}</SelectItem>)}</SelectContent></Select></div>
      </div>
      {isLoading ? <div role="status" className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Henter katter…</div> : isError ? <div role="alert" className="space-y-2"><p>Kunne ikke hente kattene.</p><Button variant="outline" onClick={() => refetch()}>Prøv igjen</Button></div> : cats.length === 0 && !!search ? <div className="empty-state"><p>Ingen katter passer til søket.</p><Button variant="outline" onClick={() => change('q', '')}>Tøm søk</Button></div> : cats.length === 0 ? (
        <div className="empty-state">
          <CatIcon className="h-12 w-12 mb-4 text-muted-foreground/50" />
          <p className="text-lg font-medium">{isFoster ? 'Ingen katter er delt med deg' : 'Ingen katter ennå'}</p>
          <p className="text-sm mb-4">{isFoster ? 'Oppdretteren har trukket tilbake delingen, eller den er ikke satt opp ennå.' : 'Legg til din første katt for å komme i gang'}</p>
          {!isFoster && <Button asChild>
            <Link to="/cats/new"><Plus className="h-4 w-4 mr-2" /> Legg til katt</Link>
          </Button>}
        </div>
      ) : sort !== 'gender' ? (
        <div className="grid gap-3 md:grid-cols-2" aria-label="Sorterte katter">{active.map(cat => <CatCard key={cat.id} cat={cat} />)}</div>
      ) : (
        <div className="grid md:grid-cols-2 gap-8">
          {/* Hunnkatter */}
          <div className={`space-y-4 ${descending ? 'order-2' : 'order-1'}`}>
            <div className="flex items-center gap-2">
              <Badge className="bg-pink-100 text-pink-700 border-pink-200">♀ Hunnkatter</Badge>
              <span className="text-sm text-muted-foreground">({femaleCats.length})</span>
            </div>
            {femaleCats.length === 0 ? (
              <p className="text-sm text-muted-foreground italic">Ingen hunnkatter registrert</p>
            ) : (
              <div className="space-y-3">
                {femaleCats.map(cat => (
                  <CatCard key={cat.id} cat={cat} />
                ))}
              </div>
            )}
          </div>

          {/* Hannkatter */}
          <div className={`space-y-4 ${descending ? 'order-1' : 'order-2'}`}>
            <div className="flex items-center gap-2">
              <Badge className="bg-blue-100 text-blue-700 border-blue-200">♂ Hannkatter</Badge>
              <span className="text-sm text-muted-foreground">({maleCats.length})</span>
            </div>
            {maleCats.length === 0 ? (
              <p className="text-sm text-muted-foreground italic">Ingen hannkatter registrert</p>
            ) : (
              <div className="space-y-3">
                {maleCats.map(cat => (
                  <CatCard key={cat.id} cat={cat} />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {borrowedCats.length > 0 && (
        <div className="space-y-3 pt-4 border-t">
          <Button variant="ghost"
            onClick={() => setShowBorrowed(!showBorrowed)}
            className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ChevronDown className={`h-4 w-4 transition-transform ${showBorrowed ? '' : '-rotate-90'}`} />
            Andre oppdretteres katter ({borrowedCats.length})
          </Button>
          {(showBorrowed || !!search) && (
            <div className="grid md:grid-cols-2 gap-3 opacity-80">
              {borrowedCats.map(cat => <CatCard key={cat.id} cat={cat} />)}
            </div>
          )}
        </div>
      )}

      {retiredCats.length > 0 && (
        <div className="space-y-3 pt-4 border-t">
          <button
            onClick={() => setShowRetired(!showRetired)}
            className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ChevronDown className={`h-4 w-4 transition-transform ${showRetired ? '' : '-rotate-90'}`} />
            Kastrert / ikke lenger i avl ({retiredCats.length})
          </button>
          {(showRetired || !!search) && (
            <div className="grid md:grid-cols-2 gap-3 opacity-80">
              {retiredCats.map(cat => <CatCard key={cat.id} cat={cat} />)}
            </div>
          )}
        </div>
      )}
      {!isLoading && total > CAT_PAGE_SIZE && <div className="flex flex-wrap items-center justify-center gap-3"><Button variant="outline" disabled={page <= 1} onClick={() => change('page', String(page-1))}>Forrige side</Button><span className="text-sm">Side {page} av {Math.ceil(total / CAT_PAGE_SIZE)}</span><Button variant="outline" disabled={page * CAT_PAGE_SIZE >= total} onClick={() => change('page', String(page+1))}>Neste side</Button></div>}
    </div>
  );
}
