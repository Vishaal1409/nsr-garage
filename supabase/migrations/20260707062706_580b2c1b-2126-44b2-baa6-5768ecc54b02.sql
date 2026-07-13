
-- Lock down SECURITY DEFINER helpers
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.seed_default_vehicles() FROM PUBLIC, anon, authenticated;

-- Storage RLS: users access only their own folder (name starts with <uid>/)
CREATE POLICY "own vehicle-images read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'vehicle-images' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "own vehicle-images write" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'vehicle-images' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "own vehicle-images update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'vehicle-images' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "own vehicle-images delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'vehicle-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "own documents read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "own documents write" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "own documents update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "own documents delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "own notes-attach read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'notes-attachments' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "own notes-attach write" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'notes-attachments' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "own notes-attach update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'notes-attachments' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "own notes-attach delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'notes-attachments' AND auth.uid()::text = (storage.foldername(name))[1]);
