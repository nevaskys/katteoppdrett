import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useCatBrowser } from './useCats';
const state = vi.hoisted(() => ({ ranges: [] as number[][], orders: [] as unknown[][], searches: [] as unknown[][] }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => {
  let start = 0;
  const q: any = {
    select: () => q,
    ilike: (...args: unknown[]) => { state.searches.push(args); return q; },
    order: (...args: unknown[]) => { state.orders.push(args); return q; },
    range: (a: number,b: number) => { start=a;state.ranges.push([a,b]);return q; },
    then: (resolve: (v: unknown) => void) => Promise.resolve({ error: null, count: 5, data: Array.from({ length: Math.max(0,Math.min(2,5-start)) }, (_,i) => ({ id: String(start+i), name: `Cat ${start+i}`, gender: 'female', date_of_birth:'2026-01-01', created_at:'2026-01-01', images:[] })) }).then(resolve),
  };return q;
} } }));
it('fills a requested page even when the service returns only two cats at a time', async () => {
  const client = new QueryClient({defaultOptions:{queries:{retry:false}}});
  const {result} = renderHook(() => useCatBrowser('Venus', 'birth', true, 1), {wrapper:({children})=><QueryClientProvider client={client}>{children}</QueryClientProvider>});
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data?.cats.map(c=>c.id)).toEqual(['0','1','2','3','4']);
  expect(state.ranges).toEqual([[0,23],[2,23],[4,23]]);
  expect(state.orders[0]).toEqual(['date_of_birth',{ascending:false,nullsFirst:false}]);
  expect(state.searches[0]).toEqual(['name','%Venus%']);
});
