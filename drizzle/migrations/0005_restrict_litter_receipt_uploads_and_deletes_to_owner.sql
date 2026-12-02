DROP POLICY IF EXISTS "Authenticated users can upload litter receipts" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete litter receipts" ON storage.objects;

CREATE POLICY "Users can upload own litter receipts"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'litter-receipts'
  AND (storage.foldername(name))[1] = (select auth.uid()::text)
);

CREATE POLICY "Users can delete own litter receipts"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'litter-receipts'
  AND (
    owner_id = (select auth.uid()::text)
    OR (storage.foldername(name))[1] = (select auth.uid()::text)
  )
);