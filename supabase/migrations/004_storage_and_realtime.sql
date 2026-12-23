-- ============================================================================
-- FoodLoop – Migration 004: Storage Bucket Policies & Realtime Publication
-- ============================================================================

-- Create donation-images bucket with strict size & MIME limits
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'donation-images',
  'donation-images',
  true,
  5242880, -- 5 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public read access for donation images
DROP POLICY IF EXISTS "donation_images_public_read" ON storage.objects;
CREATE POLICY "donation_images_public_read"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'donation-images');

-- Donors can upload only into their own UID folder
DROP POLICY IF EXISTS "donation_images_donor_upload" ON storage.objects;
CREATE POLICY "donation_images_donor_upload"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'donation-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.current_user_role() IN ('donor', 'admin')
    AND public.is_active_user()
  );

-- Donors can update/delete their own uploaded images (or admin)
DROP POLICY IF EXISTS "donation_images_owner_update" ON storage.objects;
CREATE POLICY "donation_images_owner_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'donation-images'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );

DROP POLICY IF EXISTS "donation_images_owner_delete" ON storage.objects;
CREATE POLICY "donation_images_owner_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'donation-images'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );

-- ----------------------------------------------------------------------------
-- Enable Supabase Realtime on core workflow tables
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.donations;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.requests;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.pickups;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- Optional: Scheduled automatic expiry via pg_cron (enable pg_cron in Supabase Dashboard)
-- ----------------------------------------------------------------------------
-- SELECT cron.schedule(
--   'foodloop-expire-donations',
--   '*/5 * * * *',
--   $$SELECT public.expire_overdue_donations();$$
-- );
