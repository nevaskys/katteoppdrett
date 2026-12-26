import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { normalizeWeightSettings, type WeightSettings, type WeightContext } from '@/lib/weightSettings';
import type { Json } from '@/integrations/supabase/types';
import { toast } from 'sonner';
export function useWeightContexts(litterIds:string[]) {
 const {user}=useAuth();
 const ids=[...new Set(litterIds)].sort();
 return useQuery({queryKey:['weight-contexts',user?.id,ids],enabled:!!user&&ids.length>0,queryFn:async()=>{
  const {data,error}=await supabase.rpc('read_litter_weight_contexts',{_litter_ids:ids});if(error)throw error;
  return Object.fromEntries(Object.entries((data??{}) as Record<string,{settings:unknown;birthTimes:Record<string,string>}>).map(([id,c])=>[id,{settings:normalizeWeightSettings(c.settings),birthTimes:c.birthTimes??{}}])) as Record<string,WeightContext>;
 }});
}
export function useWeightPreferences() {
 const {user}=useAuth();const qc=useQueryClient();
 const query=useQuery({queryKey:['weight-preferences',user?.id],enabled:!!user,queryFn:async()=>{
  const {data,error}=await supabase.from('profiles').select('weight_settings').eq('user_id',user!.id).maybeSingle();if(error)throw error;return normalizeWeightSettings(data?.weight_settings);
 }});
 const save=useMutation({mutationFn:async(settings:WeightSettings)=>{
  if(!user)throw new Error('Ikke innlogget');
  const {data,error:fetchError}=await supabase.from('profiles').select('id').eq('user_id',user.id).maybeSingle();if(fetchError)throw fetchError;
  const values={weight_settings:normalizeWeightSettings(settings) as unknown as Json};
  const result=data?await supabase.from('profiles').update(values).eq('user_id',user.id):await supabase.from('profiles').insert({...values,user_id:user.id});if(result.error)throw result.error;
 },onSuccess:()=>{qc.invalidateQueries({queryKey:['weight-preferences']});qc.invalidateQueries({queryKey:['weight-contexts']});toast.success('Vektgrensene er lagret for alle dine kull.');},onError:()=>toast.error('Kunne ikke lagre vektgrensene. Prøv igjen.')});
 return {...query,save};
}
