import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useCatBrowser } from './useCats';
const state = vi.hoisted(() => ({ ranges: [] as number[][], orders: [] as unknown[][], searches: [] as unknown[][], count: 30 as number | null }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => {
  let start = 0;
  const q: any = {
    select: () => q,
    ilike: (...args: unknown[]) => { state.searches.push(args); return q; },
    order: (...args: unknown[]) => { state.orders.push(args); return q; },
    range: (a: number,b: number) => { start=a;state.ranges.push([a,b]);return q; },
    then: (resolve: (v: unknown) => void) => Promise.resolve({ error: null, count: state.count, data: Array.from({ length: Math.max(0,Math.min(2,30-start)) }, (_,i) => ({ id: String(start+i), name: `Cat ${start+i}`, gender: 'female', date_of_birth:'2026-01-01', created_at:'2026-01-01', images:[] })) }).then(resolve),
  };return q;
} } }));
beforeEach(()=>{state.ranges=[];state.orders=[];state.searches=[];state.count=30;});
it('returns every matching cat past the old 24-cat page even with a two-row service cap', async () => {
  const client = new QueryClient({defaultOptions:{queries:{retry:false}}});
  const {result} = renderHook(() => useCatBrowser('Venus', 'birth', true), {wrapper:({children})=><QueryClientProvider client={client}>{children}</QueryClientProvider>});
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data?.cats.map(c=>c.id)).toEqual(Array.from({length:30},(_,i)=>String(i)));
  expect(state.ranges).toEqual(Array.from({length:15},(_,i)=>[i*2,i*2+23]));
  expect(state.orders[0]).toEqual(['date_of_birth',{ascending:false,nullsFirst:false}]);
  expect(state.searches[0]).toEqual(['name','%Venus%']);
});
it('keeps reading until empty if the service omits the count',async()=>{
  state.count=null;
  const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
  const {result}=renderHook(()=>useCatBrowser('','name',false),{wrapper:({children})=><QueryClientProvider client={client}>{children}</QueryClientProvider>});
  await waitFor(()=>expect(result.current.isSuccess).toBe(true));
  expect(result.current.data?.cats).toHaveLength(30);
  expect(state.ranges.at(-1)).toEqual([30,53]);
});
