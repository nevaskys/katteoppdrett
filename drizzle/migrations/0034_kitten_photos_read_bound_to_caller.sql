DROP POLICY "Read photos of kittens I can see" ON storage.objects;

CREATE POLICY "Read photos of own or shared kittens" ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'kitten-photos'
    AND (
      (storage.foldername(name))[2] IN (SELECT k.id::text FROM public.kittens k WHERE k.user_id = (select auth.uid()))
      OR (storage.foldername(name))[2] IN (SELECT public.shared_kitten_ids()::text)
    )
  );