import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { ownReferenceBreeds, referenceBreedOf } from '@/lib/colorReference';

export function useColorReference() {
  const {user}=useAuth();
  const client=useQueryClient();
  const queryKey=['color-reference',user?.id];
  const preferences=useQuery({
    queryKey,
    enabled:!!user,
    queryFn:async()=>{
      const profilePromise=supabase.from('profiles').select('id, colour_reference_breed').eq('user_id',user!.id).maybeSingle();
      const values:string[]=[];
      let offset=0;
      while(true){
        const {data,error}=await supabase.from('cats').select('id, breed').eq('user_id',user!.id).order('id').range(offset,offset+499);
        if(error) throw error;
        if(!data.length)break;
        values.push(...data.map(cat=>cat.breed)); offset+=data.length;
      }
      const {data:profile,error}=await profilePromise;
      if(error)throw error;
      return {profileId:profile?.id,breed:referenceBreedOf(profile?.colour_reference_breed)?.code||'all',ownBreeds:ownReferenceBreeds(values)};
    },
  });
  const save=useMutation({
    mutationFn:async(breed:string)=>{
      if(!user || (breed!=='all' && !referenceBreedOf(breed)))throw new Error('Ugyldig rasevalg');
      // Write only this preference. Do not resave cattery information.
      const fields={colour_reference_breed:breed};
      const response=preferences.data?.profileId
        ? await supabase.from('profiles').update(fields).eq('user_id',user.id).select('id').single()
        : await supabase.from('profiles').insert({...fields,user_id:user.id}).select('id').single();
      if(response.error)throw response.error;
      return response.data.id;
    },
    onSuccess:(profileId,breed)=>{
      client.setQueryData(queryKey,(old:typeof preferences.data)=>old?{...old,profileId,breed}:old);
    },
  });
  return {preferences,save};
}
