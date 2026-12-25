import { renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useUpdateKittenWeights } from './useKittenWeights';
import { mergeManualWeight, type LoggedWeight } from '@/lib/weightNote';

const api = vi.hoisted(() => ({ updates: [] as { weight_log: unknown }[], filters: [] as string[] }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ single: async () => ({ data: { weight_log: [{ date: '2026-12-25', weight: 120, time: '08:30' }], updated_at: 'v2' }, error: null }) }) }),
      update: (values: { weight_log: unknown }) => {
        api.updates.push(values);
        const chain = {
          eq: (column: string, value: string) => { api.filters.push(`${column}=${value}`); return chain; },
          select: () => ({ maybeSingle: async () => ({ data: { id: 'k' }, error: null }) }),
        };
        return chain;
      },
    }),
  },
}));

describe('lagring av vekter', () => {
  it('legger veiingen til den nyeste lagrede loggen og skriver ikke uendrede kattunger', async () => {
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useUpdateKittenWeights(), { wrapper });
    await result.current.mutateAsync([
      { kittenId: 'k', change: (log: LoggedWeight[]) => mergeManualWeight(log, '2026-12-25', 130, '18:45') },
      { kittenId: 'other', change: (log: LoggedWeight[]) => log },
    ]);
    expect(api.updates).toHaveLength(1);
    expect((api.updates[0].weight_log as LoggedWeight[])[0].readings).toEqual([{ weight: 120, time: '08:30' }, { weight: 130, time: '18:45' }]);
    expect(api.filters).toContain('updated_at=v2');
  });
});
