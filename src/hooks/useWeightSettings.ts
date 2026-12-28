import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { normalizeWeightSettings, normalizeGainRules, type AgeGainRules, type WeightSettings, type WeightContext } from '@/lib/weightSettings';
import type { Json } from '@/integrations/supabase/types';
import { toast } from 'sonner';
import { overviewWeightWarnings, type WeightWarningKitten } from '@/lib/kittenOverviewWeight';
import { weightAlertSignature } from '@/lib/weightAlertAcknowledgement';
function parseWeightContexts(data: unknown): Record<string,WeightContext> {
 return Object.fromEntries(Object.entries((data??{}) as Record<string,{settings:unknown;birthTimes:Record<string,string>;litterRules:unknown;kittenRules:Record<string,unknown>}>).map(([id,c])=>[id,{settings:normalizeWeightSettings(c.settings),birthTimes:c.birthTimes??{},litterRules:normalizeGainRules(c.litterRules),kittenRules:Object.fromEntries(Object.entries(c.kittenRules??{}).map(([kid,r])=>[kid,normalizeGainRules(r)]))}]));
}
export function useWeightContexts(litterIds:string[]) {
 const {user}=useAuth();
 const ids=[...new Set(litterIds)].sort();
 return useQuery({queryKey:['weight-contexts',user?.id,ids],enabled:!!user&&ids.length>0,queryFn:async()=>{
  const {data,error}=await supabase.rpc('read_litter_weight_contexts',{_litter_ids:ids});if(error)throw error;
  return parseWeightContexts(data);
 }});
}
export function useSaveWeightRules() {
 const {user}=useAuth();const qc=useQueryClient();
 return useMutation({mutationFn:async({scope,id,rules}:{scope:'litter'|'kitten';id:string;rules:AgeGainRules|null})=>{
  if(!user) throw new Error('Ikke innlogget');
  if(rules && !normalizeGainRules(rules)) throw new Error('Ugyldige grenser');
  let litterId=id;
  if(scope==='kitten') {
   const {data,error}=await supabase.from('kittens').select('litter_id').eq('id',id).eq('user_id',user.id).single();if(error)throw error;litterId=data.litter_id;
  }
  const {data:litter,error:litterError}=await supabase.from('litters').select('id,name,birth_date').eq('id',litterId).eq('user_id',user.id).single();if(litterError)throw litterError;
  const rows:WeightWarningKitten[]=[];let offset=0;
  for(;;) {
   const {data,error,count}=await supabase.from('kittens').select('id,litter_id,name,birth_weight,weight_log,complication_type',{count:'exact'}).eq('litter_id',litterId).eq('user_id',user.id).order('id').range(offset,offset+199);
   if(error)throw error;rows.push(...data as unknown as WeightWarningKitten[]);offset+=data.length;if(!data.length||(count!==null&&offset>=count))break;
  }
  const targets=scope==='kitten'?rows.filter(k=>k.id===id):rows;
  async function recordCurrent() {
   const {data,error}=await supabase.rpc('read_litter_weight_contexts',{_litter_ids:[litterId]});if(error)throw error;
   const warnings=overviewWeightWarnings(rows,[{id:litter.id,name:litter.name,birthDate:litter.birth_date}],new Date(),parseWeightContexts(data));
   for(const k of targets) {
    const alerts=warnings.find(w=>w.kittenId===k.id)?.alerts??[];
    const {error}=await supabase.rpc('record_weight_alert_state',{_kitten_id:k.id,_signature:weightAlertSignature(alerts),_alerts:alerts as unknown as Json});if(error)throw error;
   }
  }
  // Preserve the prior evaluated finding before a changed threshold can remove it.
  await recordCurrent();
  const {data,error}=await supabase.from(scope==='litter'?'litters':'kittens').update({weight_rules:rules as unknown as Json}).eq('id',id).eq('user_id',user.id).select('id').single();
  if(error || !data) throw error??new Error('Ikke tilgang');
  try {await recordCurrent();return true;} catch {return false;}
 },onSuccess:(historyStored)=>{qc.invalidateQueries({queryKey:['weight-contexts']});qc.invalidateQueries({queryKey:['kittens']});qc.invalidateQueries({queryKey:['weight-alert-history']});toast.success('Vektgrensene er lagret. Varslene vurderes på nytt.');if(!historyStored)toast.warning('Grensene er lagret, men historikken kunne ikke oppdateres. Åpne Oversikt for å prøve igjen.');},onError:()=>toast.error('Kunne ikke lagre vektgrensene og bevare varselhistorikken. Sjekk verdiene og prøv igjen.')});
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
 },onSuccess:()=>{qc.invalidateQueries({queryKey:['weight-preferences']});qc.invalidateQueries({queryKey:['weight-contexts']});toast.success('Oppfølgingsvalgene er lagret for alle dine kull.');},onError:()=>toast.error('Kunne ikke lagre oppfølgingsvalgene. Prøv igjen.')});
 return {...query,save};
}
