DROP POLICY IF EXISTS "Authenticated can read avatars" ON storage.objects;
CREATE POLICY "Owners and contacts can read avatars" ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'avatars' AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR public.shares_conversation(auth.uid(), ((storage.foldername(name))[1])::uuid)
  )
);