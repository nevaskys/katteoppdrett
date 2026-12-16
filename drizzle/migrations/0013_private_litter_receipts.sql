DROP POLICY IF EXISTS "Authenticated users can view litter receipts" ON storage.objects;

CREATE POLICY "Users can view own litter receipts"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'litter-receipts' AND (storage.foldername(name))[1] = (SELECT auth.uid()::text));