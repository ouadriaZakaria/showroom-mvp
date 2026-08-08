
CREATE POLICY "vphotos_select" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'vehicle-photos');
CREATE POLICY "vphotos_insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'vehicle-photos' AND public.can_write(auth.uid()));
CREATE POLICY "vphotos_update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'vehicle-photos' AND public.can_write(auth.uid()));
CREATE POLICY "vphotos_delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'vehicle-photos' AND public.can_write(auth.uid()));
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_vehicle_status() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.check_paid_stage() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon;
REVOKE EXECUTE ON FUNCTION public.can_write(uuid) FROM anon;
