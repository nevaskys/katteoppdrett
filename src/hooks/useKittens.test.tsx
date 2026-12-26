vi.mock('@/lib/prepareKittenRetention', () => ({ prepareKittenRetention: async (fields: any) => fields }));
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useKittensByLitter, useSaveKittens, useUpdateKittenComplication, useUpdateKitten } from './useKittens';

const api = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), getUser: vi.fn(), rows: [] as any[] }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: api.rpc, from: api.from, auth: { getUser: api.getUser } },
}));

let client: QueryClient;
let chain: any;
const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
beforeEach(() => {
  vi.clearAllMocks();
  client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  api.rows = [];
  chain = {
    select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), order: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(), insert: vi.fn().mockReturnThis(), delete: vi.fn().mockReturnThis(), in: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    then: (resolve: any) => Promise.resolve({ data: api.rows, error: null }).then(resolve),
  };
  api.from.mockReturnValue(chain);
  api.rpc.mockResolvedValue({ error: null });
  api.getUser.mockResolvedValue({ data: { user: { id: 'owner' } } });
});
afterEach(() => client.clear());

it.each(['available', 'observing', 'reserved'] as const)('saves %s and the selected interested person without changing other kittens or their history', async (status) => {
  const { result } = renderHook(() => useUpdateKitten(), { wrapper });
  await act(() => result.current.mutateAsync({ id: 'chosen-kitten', litterId: 'litter', status, reservedBy: 'Testperson' }));
  expect(chain.update).toHaveBeenCalledWith({ litter_id: 'litter', status, reserved_by: 'Testperson' });
  expect(chain.eq).toHaveBeenCalledWith('id', 'chosen-kitten');
  expect(chain.delete).not.toHaveBeenCalled();
});

it('prepares kittens from the saved litter before reading them, preserving existing details', async () => {
  api.rows = [{ id: 'existing', name: 'Rosa', weight_log: [{ date: '2026-12-18', weight: 110 }], complication_type: 'complications' }];
  const { result } = renderHook(() => useKittensByLitter('litter', { prepareFromLitter: true }), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(api.rpc).toHaveBeenCalledWith('prepare_litter_kittens', { _litter_id: 'litter' });
  expect(result.current.data?.[0]).toMatchObject(api.rows[0]);
  expect(chain.update).not.toHaveBeenCalled();
  expect(chain.delete).not.toHaveBeenCalled();
});

it('reports preparation errors rather than showing an empty registration form', async () => {
  api.rpc.mockResolvedValue({ error: new Error('Not allowed') });
  const { result } = renderHook(() => useKittensByLitter('litter', { prepareFromLitter: true }), { wrapper });
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(api.from).not.toHaveBeenCalled();
});

it('syncs the saved count when the full-list editor removes the last kitten', async () => {
  api.rows = [{ id: 'last-kitten' }];
  const { result } = renderHook(() => useSaveKittens(), { wrapper });
  await act(() => result.current.mutateAsync({ litterId: 'litter', kittens: [], removedIds: ['last-kitten'], syncCount: true }));
  expect(chain.in).toHaveBeenCalledWith('id', ['last-kitten']);
  expect(api.from).toHaveBeenCalledWith('litters');
  expect(chain.update).toHaveBeenCalledWith({ kitten_count: 0 });
});

it.each(['complications', 'stillborn', 'deceased'] as const)('saves %s on only the chosen kitten', async (tag) => {
  const { result } = renderHook(() => useUpdateKittenComplication(), { wrapper });
  await act(() => result.current.mutateAsync({ kittenId: 'chosen-kitten', complicationType: tag }));
  expect(chain.update).toHaveBeenCalledWith({ complication_type: tag });
  expect(chain.eq).toHaveBeenCalledWith('id', 'chosen-kitten');
  expect(chain.delete).not.toHaveBeenCalled();
});

it('saves the complication description on only the selected kitten without changing general notes or weights', async () => {
  const { result } = renderHook(() => useUpdateKittenComplication(), { wrapper });
  await act(() => result.current.mutateAsync({ kittenId: 'chosen-kitten', complicationType: 'complications', description: '  Trengte hjelp ved fødselen  ' }));
  expect(chain.update).toHaveBeenCalledWith({ complication_type: 'complications', complication_notes: 'Trengte hjelp ved fødselen' });
  expect(chain.eq).toHaveBeenCalledWith('id', 'chosen-kitten');
  expect(chain.delete).not.toHaveBeenCalled();
});

it('clears an explicitly emptied description', async () => {
  const { result } = renderHook(() => useUpdateKittenComplication(), { wrapper });
  await act(() => result.current.mutateAsync({ kittenId: 'chosen-kitten', complicationType: null, description: '' }));
  expect(chain.update).toHaveBeenCalledWith({ complication_type: null, complication_notes: null });
});
it('deletes only the kitten the breeder removed, never one that is just missing from the form', async () => {
  api.rows = [{ id: 'kept' }, { id: 'removed' }, { id: 'from-photo' }];
  const { result } = renderHook(() => useSaveKittens(), { wrapper });
  await act(() => result.current.mutateAsync({ litterId: 'litter', kittens: [{ id: 'kept', litterId: 'litter' } as any], removedIds: ['removed'], syncCount: true }));
  expect(chain.delete).toHaveBeenCalledTimes(1);
  expect(chain.in).toHaveBeenCalledWith('id', ['removed']);
  expect(chain.update).toHaveBeenLastCalledWith({ kitten_count: 2 });
});

it('runs preparation even after a plain read of the same litter, and shares the prepared list', async () => {
  const plain = renderHook(() => useKittensByLitter('litter'), { wrapper });
  await waitFor(() => expect(plain.result.current.isSuccess).toBe(true));
  api.rpc.mockImplementation(async () => { api.rows = [{ id: 'prepared' }]; return { error: null }; });
  const prepared = renderHook(() => useKittensByLitter('litter', { prepareFromLitter: true }), { wrapper });
  await waitFor(() => expect(prepared.result.current.data).toHaveLength(1));
  expect(client.getQueryData(['kittens', 'litter'])).toHaveLength(1);
});

it.each([['cat-1'], [null]])('reports the kept kitten as a cat only when the cat exists (%s)', async (catId) => {
  chain.maybeSingle.mockResolvedValue({ data: catId ? { id: catId } : null, error: null });
  const { result } = renderHook(() => useUpdateKitten(), { wrapper });
  const saved = await act(() => result.current.mutateAsync({ id: 'k', litterId: 'litter', status: 'keeping' }));
  expect(chain.update).toHaveBeenCalledWith({ litter_id: 'litter', status: 'keeping', in_breeding: true });
  expect(saved).toEqual({ catId });
});
