import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useReceiptUrls } from './useReceiptUrls';

const storage = vi.hoisted(() => ({
  from: vi.fn(),
  createSignedUrls: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { storage: { from: storage.from } },
}));

beforeEach(() => {
  vi.clearAllMocks();
  storage.from.mockReturnValue({ createSignedUrls: storage.createSignedUrls });
});

it('resolves new receipt paths and old public addresses to private signed URLs', async () => {
  const path = 'owner/new.jpg';
  const oldAddress = 'https://example.com/storage/v1/object/public/litter-receipts/owner/old.jpg';
  storage.createSignedUrls.mockResolvedValue({
    data: [
      { path, signedUrl: 'https://example.com/new.jpg?token=new' },
      { path: 'owner/old.jpg', signedUrl: 'https://example.com/old.jpg?token=old' },
    ],
    error: null,
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { result } = renderHook(() => useReceiptUrls([path, oldAddress]), {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  await waitFor(() => expect(result.current[path]).toBe('https://example.com/new.jpg?token=new'));
  expect(result.current[oldAddress]).toBe('https://example.com/old.jpg?token=old');
  expect(storage.from).toHaveBeenCalledWith('litter-receipts');
  expect(storage.createSignedUrls).toHaveBeenCalledWith(['owner/new.jpg', 'owner/old.jpg'], 3600);
  client.clear();
});