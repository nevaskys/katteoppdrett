import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { weightAlertSignature } from '@/lib/weightAlertAcknowledgement';
import type { WeightAlert } from '@/lib/kittenWeightAnalysis';
import type { Json } from '@/integrations/supabase/types';

export function useRecordWeightAlertHistory(states: {kittenId:string;alerts:WeightAlert[]}[], ready:boolean) {
 const qc=useQueryClient();const {user}=useAuth();const last=useRef('');
 const snapshot=JSON.stringify(states.map(s=>({...s,signature:weightAlertSignature(s.alerts)})));
 const [error,setError]=useState(false);
 useEffect(()=>{
  if(!ready||!user||last.current===snapshot)return;
  const previous=last.current;last.current=snapshot;
  async function record(){
   const rows=JSON.parse(snapshot) as {kittenId:string;alerts:WeightAlert[];signature:string}[];
   for(let i=0;i<rows.length;i+=2) {
    const results=await Promise.all(rows.slice(i,i+2).map(r=>supabase.rpc('record_weight_alert_state',{_kitten_id:r.kittenId,_signature:r.signature,_alerts:r.alerts as unknown as Json})));
    if(results.some(r=>r.error)){last.current=previous;setError(true);return;}
   }
   setError(false);qc.invalidateQueries({queryKey:['weight-alert-history']});
  }
  void record();
 },[snapshot,ready,user,qc]);
 return error;
}
export function useWeightAlertHistory() {
 const {user}=useAuth();
 return useQuery({queryKey:['weight-alert-history',user?.id],enabled:!!user,queryFn:async()=>{
  const {data,error}=await supabase.from('weight_alert_history').select('id,kitten_id,alerts,first_seen_at,resolved_at').eq('user_id',user!.id).order('first_seen_at',{ascending:false}).order('id').limit(50);
  if(error)throw error;return data;
 }});
}