import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

/** Linking does not move/delete any kitten rows or attachments. Follow their original history instead. */
export function RetainedKittenHistory({ catId }: { catId: string }) {
  const { data = [], isError } = useQuery({ queryKey:['kitten-cat','history',catId], queryFn:async()=>{
    const { data: cat, error: catError }=await supabase.from('cats').select('source_kitten_id').eq('id',catId).maybeSingle();
    if(catError)throw catError;
    const query=supabase.from('kittens').select('id,litter_id,name').order('id');
    const { data, error }=cat?.source_kitten_id ? await query.or(`retained_cat_id.eq.${catId},id.eq.${cat.source_kitten_id}`) : await query.eq('retained_cat_id',catId);
    if(error)throw error;return data ?? [];
  }});
  if(isError)return <p className="text-sm text-muted-foreground">Kunne ikke hente koblet kattungehistorikk.</p>;
  if(!data.length)return null;
  return <section className="border-t pt-6 space-y-2" aria-label="Kattungehistorikk"><h2 className="text-lg font-semibold">Kattungehistorikk</h2><p className="text-sm text-muted-foreground">Veiinger, bilder, notater og kulltilknytning er bevart på kattungens opprinnelige side.</p>{data.map(k=><Link key={k.id} className="block text-primary underline min-h-11 py-2" to={`/litters/${k.litter_id}/kittens?kitten=${k.id}`}>Åpne kattungehistorikk – {k.name || 'Kattunge'}</Link>)}</section>;
}