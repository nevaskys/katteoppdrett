import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAddJudgingResult, useUpdateJudgingResult } from './useJudgingResults';

const state = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  rpc: state.rpc, from: state.from,
  auth: { getUser: async () => ({ data: { user: { id: 'foster' } } }) },
} }));
function wrapper({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>;
}
beforeEach(() => { vi.clearAllMocks(); state.rpc.mockResolvedValue({ data: { id: 'result', user_id: 'owner' }, error: null }); });

it('adds a shared cat result through the restricted function, never as the fosters own result', async () => {
  const { result } = renderHook(() => useAddJudgingResult({ shared: true }), { wrapper });
  await act(async () => { await result.current.mutateAsync({ catId: 'shared-cat', date: '2026-12-25', result: 'CAC', myRating: 0 }); });
  expect(state.rpc).toHaveBeenCalledWith('save_shared_judging_result', expect.objectContaining({ _cat_id: 'shared-cat', _id: null, _date: '2026-12-25', _result: 'CAC', _my_rating: 0 }));
  expect(state.from).not.toHaveBeenCalled();
});
it('edits exactly the selected shared result through the same restricted function', async () => {
  const { result } = renderHook(() => useUpdateJudgingResult({ shared: true }), { wrapper });
  await act(async () => { await result.current.mutateAsync({ id: 'existing-result', catId: 'shared-cat', date: '2026-12-25', result: 'CACJ' }); });
  expect(state.rpc).toHaveBeenCalledWith('save_shared_judging_result', expect.objectContaining({ _cat_id: 'shared-cat', _id: 'existing-result', _result: 'CACJ' }));
  expect(state.from).not.toHaveBeenCalled();
});
