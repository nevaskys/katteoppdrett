import { renderHook, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { useAddCat } from './useCats';

const mocks = vi.hoisted(() => ({ from: vi.fn(), getUser: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: mocks.from, auth: { getUser: mocks.getUser } } }));
function wrapper({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
}
const cat = { name: "NO*NevaSky's Venus", breed: 'NEM', gender: 'female' as const, birthDate: '2026-02-11', color: '', images: [] };
function setup(error: Error | null = null) {
  mocks.getUser.mockResolvedValue({ data: { user: { id: 'owner' } } });
  const range = vi.fn().mockResolvedValueOnce({ data: [{ id: 'original', name: 'NO*NevaSky’s Venus', gender: 'female', date_of_birth: '2026-02-11' }], error })
    .mockResolvedValueOnce({ data: [], error: null });
  const query = { select: vi.fn(), eq: vi.fn(), order: vi.fn(), range, insert: vi.fn() };
  query.select.mockReturnValue(query); query.eq.mockReturnValue(query); query.order.mockReturnValue(query);
  mocks.from.mockReturnValue(query);
  return query;
}
describe('safe cat creation', () => {
  it('checks fresh owned rows before a diploma can create a cat', async () => {
    const query = setup();
    const { result } = renderHook(() => useAddCat({ reuseExisting: true }), { wrapper });
    let saved;
    await act(async () => { saved = await result.current.mutateAsync(cat); });
    expect(saved.id).toBe('original');
    expect(query.eq).toHaveBeenCalledWith('user_id', 'owner');
    expect(query.range).toHaveBeenCalledTimes(2);
    expect(query.insert).not.toHaveBeenCalled();
  });
  it('reuses the cat when an unknown title precedes the same cattery and name', async () => {
    const query = setup();
    const { result } = renderHook(() => useAddCat({ reuseExisting: true }), { wrapper });
    let saved;
    await act(async () => { saved = await result.current.mutateAsync({ ...cat, name: "HELTNYTITTEL NO*NevaSky's Venus" }); });
    expect(saved.id).toBe('original');
    expect(query.insert).not.toHaveBeenCalled();
  });
  it('does not create a duplicate from the manual cat form', async () => {
    const query = setup();
    const { result } = renderHook(() => useAddCat(), { wrapper });
    await act(async () => { await expect(result.current.mutateAsync(cat)).rejects.toThrow('finnes allerede'); });
    expect(query.insert).not.toHaveBeenCalled();
  });
  it('never assumes no matching cat exists when reading fails', async () => {
    const query = setup(new Error('Read failed'));
    const { result } = renderHook(() => useAddCat({ reuseExisting: true }), { wrapper });
    await act(async () => { await expect(result.current.mutateAsync(cat)).rejects.toThrow('Read failed'); });
    expect(query.insert).not.toHaveBeenCalled();
  });
});