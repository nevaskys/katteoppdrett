import { describe, expect, it } from 'vitest';
import { receiptPath } from './receiptPaths';

describe('receiptPath', () => {
  it('keeps a stored path as it is', () => {
    expect(receiptPath('user-1/receipt-1.jpg')).toBe('user-1/receipt-1.jpg');
  });

  it('finds the path inside an older open address', () => {
    expect(
      receiptPath('https://x.supabase.co/storage/v1/object/public/litter-receipts/user-1/kull%20a.jpg?t=1'),
    ).toBe('user-1/kull a.jpg');
  });

  it('gives no path for addresses outside the receipt storage', () => {
    expect(receiptPath('https://example.com/a.jpg')).toBeNull();
    expect(receiptPath('data:image/png;base64,AAA')).toBeNull();
    expect(receiptPath('')).toBeNull();
  });
});
