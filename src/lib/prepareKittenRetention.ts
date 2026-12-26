import { supabase } from '@/integrations/supabase/client';
import { askRetention, type RetentionCat, type RetentionChoice } from './retainedKittenDecision';
import type { KittenPayloadInput } from './kittenPayload';

/** Read fresh owner-scoped records before ANY kitten write, including full-litter saves. */
export async function prepareKittenRetention<T extends KittenPayloadInput & { id?: string; newId?: string; retentionChoice?: RetentionChoice }>(fields: T, birthDate?: string | null): Promise<T & { retentionChoice?: RetentionChoice }> {
  if (fields.status !== 'keeping' || ['stillborn','deceased','died'].includes(fields.complicationType ?? '') || fields.retentionChoice) return fields;
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) throw new Error('Du må være logget inn');
  const id=fields.id ?? fields.newId;
  const { data: current, error } = id ? await supabase.from('kittens').select('user_id,name,gender,color,ems_code,retained_cat_id,complication_type').eq('id',id).maybeSingle() : {data:null,error:null};
  if(error)throw error;
  if(current && (current.user_id !== user.id || current.retained_cat_id || ['stillborn','deceased','died'].includes(current.complication_type ?? '')))return fields;
  // Older linked kittens remain linked and are never asked to merge again.
  if(id){const {data:linked,error:linkError}=await supabase.from('cats').select('id').eq('source_kitten_id',id).eq('user_id',user.id).maybeSingle();if(linkError)throw linkError;if(linked)return fields;}
  const name = fields.name ?? current?.name ?? '';
  const gender=fields.gender ?? current?.gender ?? null;
  if(!name.trim() || !gender)return fields;
  let born=birthDate;
  if(born===undefined){const {data:litter,error:litterError}=await supabase.from('litters').select('birth_date').eq('id',fields.litterId).maybeSingle();if(litterError)throw litterError;born=litter?.birth_date ?? null;}
  const {data:cats,error:candidateError}=await supabase.rpc('retained_cat_candidates',{_name:name,_birth_date:born});
  if(candidateError)throw candidateError;
  if(!cats?.length)return fields;
  const choice=await askRetention({name,birthDate:born ?? null,gender,color:fields.color ?? current?.color ?? null,emsCode:fields.emsCode ?? current?.ems_code ?? null},cats as RetentionCat[]);
  return {...fields,retentionChoice:choice};
}