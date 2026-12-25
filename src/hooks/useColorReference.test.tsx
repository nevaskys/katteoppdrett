import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useColorReference } from './useColorReference';
const state=vi.hoisted(()=>({saved:'NEM',writes:[] as Record<string,unknown>[],ranges:[] as number[][],filters:[] as unknown[][],columns:[] as string[],fail:false}));
vi.mock('@/hooks/useAuth',()=>({useAuth:()=>({user:{id:'test-user'}})}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{from:(table:string)=>{
  let fields:Record<string,unknown>|undefined;
  const q:any={
    select:(columns:string)=>{state.columns.push(columns);return q;},
    eq:(...args:unknown[])=>{state.filters.push(args);return q;},
    order:()=>q,
    range:(start:number,end:number)=>{
      state.ranges.push([start,end]);
      return Promise.resolve({error:null,data:start===0?[{id:'1',breed:'NEM'},{id:'2',breed:'Norsk skogkatt'}]:start===2?[{id:'3',breed:'British Shorthair'}]:[]});
    },
    maybeSingle:()=>Promise.resolve({error:null,data:{id:'profile-1',colour_reference_breed:state.saved}}),
    update:(v:Record<string,unknown>)=>{fields=v;state.writes.push(v);return q;},
    insert:(v:Record<string,unknown>)=>{fields=v;state.writes.push(v);return q;},
    single:()=>{if(state.fail)return Promise.resolve({data:null,error:new Error('Save failed')});state.saved=String(fields?.colour_reference_breed);return Promise.resolve({error:null,data:{id:'profile-1'}});},
  };return q;
}}}));
beforeEach(()=>{state.saved='NEM';state.writes=[];state.ranges=[];state.filters=[];state.columns=[];state.fail=false;});
function wrapper(){const client=new QueryClient({defaultOptions:{queries:{retry:false},mutations:{retry:false}}});return ({children}:{children:React.ReactNode})=><QueryClientProvider client={client}>{children}</QueryClientProvider>;}
it('loads the last selected breed and pages through owned breeds without images',async()=>{
  const {result}=renderHook(useColorReference,{wrapper:wrapper()});
  await waitFor(()=>expect(result.current.preferences.isSuccess).toBe(true));
  expect(result.current.preferences.data?.breed).toBe('NEM');
  expect(result.current.preferences.data?.ownBreeds.map(b=>b.code)).toEqual(['BSH','NEM','NFO']);
  expect(state.ranges).toEqual([[0,499],[2,501],[3,502]]);
  expect(state.filters.every(f=>f[0]==='user_id'&&f[1]==='test-user')).toBe(true);
  expect(state.columns).toContain('id, breed');
  expect(state.columns.join()).not.toMatch(/images|\*/);
});
it('saves only the selected reference breed and restores it in a fresh query',async()=>{
  const first=renderHook(useColorReference,{wrapper:wrapper()});
  await waitFor(()=>expect(first.result.current.preferences.isSuccess).toBe(true));
  await act(()=>first.result.current.save.mutateAsync('NFO'));
  expect(state.writes).toEqual([{colour_reference_breed:'NFO'}]);
  first.unmount();
  const next=renderHook(useColorReference,{wrapper:wrapper()});
  await waitFor(()=>expect(next.result.current.preferences.data?.breed).toBe('NFO'));
});
it('does not report an unsaved choice as the saved preference',async()=>{
  const {result}=renderHook(useColorReference,{wrapper:wrapper()});
  await waitFor(()=>expect(result.current.preferences.isSuccess).toBe(true));
  state.fail=true;
  await act(async()=>{await expect(result.current.save.mutateAsync('BSH')).rejects.toThrow('Save failed');});
  expect(result.current.preferences.data?.breed).toBe('NEM');
});
it('rejects an unknown breed before writing a profile',async()=>{
  const {result}=renderHook(useColorReference,{wrapper:wrapper()});
  await waitFor(()=>expect(result.current.preferences.isSuccess).toBe(true));
  await act(async()=>{await expect(result.current.save.mutateAsync('unknown')).rejects.toThrow();});
  expect(state.writes).toHaveLength(0);
});
