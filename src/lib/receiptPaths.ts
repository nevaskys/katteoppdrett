const BUCKET = 'litter-receipts';

/**
 * Storage path of a stored receipt. New receipts are stored as paths; older
 * ones may hold the full address from when the files were openly readable.
 */
export function receiptPath(value: string): string | null {
  if (!value) return null;
  if (value.startsWith('data:')) return null;
  if (!/^https?:\/\//i.test(value)) return value;
  const marker = `/${BUCKET}/`;
  const at = value.indexOf(marker);
  if (at === -1) return null;
  const path = value.slice(at + marker.length).split('?')[0];
  return path ? decodeURIComponent(path) : null;
}

/** PDF attachments keep their suffix in a private storage path. */
export function receiptIsPdf(value: string): boolean { return /\.pdf(?:[?#]|$)/i.test(value) || value.startsWith('data:application/pdf'); }
