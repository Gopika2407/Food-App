-- ============================================================================
-- FoodLoop – Smart Food Sharing and Donation Platform
-- Migration 001: Core Tables, Constraints, Indexes, and Helper Triggers
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. profiles
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  role TEXT NOT NULL CHECK (role IN ('donor', 'receiver', 'volunteer', 'admin')),
  organization_name TEXT,
  address TEXT,
  latitude DOUBLE PRECISION CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
  longitude DOUBLE PRECISION CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
  verification_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_verification ON public.profiles(verification_status);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. food_categories
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.food_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_name TEXT NOT NULL UNIQUE,
  description TEXT,
  icon TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. donations
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.donations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  food_name TEXT NOT NULL CHECK (char_length(trim(food_name)) >= 2),
  category_id UUID REFERENCES public.food_categories(id) ON DELETE SET NULL,
  description TEXT,
  quantity_total NUMERIC(10, 2) NOT NULL CHECK (quantity_total > 0),
  quantity_reserved NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (quantity_reserved >= 0),
  quantity_collected NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (quantity_collected >= 0),
  unit TEXT NOT NULL DEFAULT 'servings' CHECK (char_length(trim(unit)) >= 1),
  image_url TEXT,
  preparation_time TIMESTAMPTZ NOT NULL,
  safe_pickup_deadline TIMESTAMPTZ NOT NULL,
  storage_conditions TEXT NOT NULL DEFAULT 'Room Temperature',
  allergens TEXT DEFAULT 'None declared',
  pickup_address TEXT NOT NULL CHECK (char_length(trim(pickup_address)) >= 3),
  latitude DOUBLE PRECISION CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
  longitude DOUBLE PRECISION CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
  status TEXT NOT NULL DEFAULT 'Available'
    CHECK (status IN (
      'Available',
      'Partially Reserved',
      'Fully Reserved',
      'Collected',
      'Completed',
      'Expired',
      'Cancelled'
    )),
  expiry_reminder_sent BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_donation_quantities CHECK (quantity_reserved + quantity_collected <= quantity_total),
  CONSTRAINT chk_donation_deadline CHECK (safe_pickup_deadline > preparation_time)
);

CREATE INDEX IF NOT EXISTS idx_donations_donor_id ON public.donations(donor_id);
CREATE INDEX IF NOT EXISTS idx_donations_category_id ON public.donations(category_id);
CREATE INDEX IF NOT EXISTS idx_donations_status ON public.donations(status);
CREATE INDEX IF NOT EXISTS idx_donations_deadline ON public.donations(safe_pickup_deadline);
CREATE INDEX IF NOT EXISTS idx_donations_geo ON public.donations(latitude, longitude);

DROP TRIGGER IF EXISTS trg_donations_updated_at ON public.donations;
CREATE TRIGGER trg_donations_updated_at
  BEFORE UPDATE ON public.donations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. requests
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donation_id UUID NOT NULL REFERENCES public.donations(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  requested_quantity NUMERIC(10, 2) NOT NULL CHECK (requested_quantity > 0),
  approved_quantity NUMERIC(10, 2) CHECK (approved_quantity IS NULL OR approved_quantity >= 0),
  preferred_pickup_time TIMESTAMPTZ,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'Approved', 'Rejected', 'Cancelled', 'Completed')),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_requests_donation_id ON public.requests(donation_id);
CREATE INDEX IF NOT EXISTS idx_requests_receiver_id ON public.requests(receiver_id);
CREATE INDEX IF NOT EXISTS idx_requests_status ON public.requests(status);

DROP TRIGGER IF EXISTS trg_requests_updated_at ON public.requests;
CREATE TRIGGER trg_requests_updated_at
  BEFORE UPDATE ON public.requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. pickups
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pickups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL UNIQUE REFERENCES public.requests(id) ON DELETE CASCADE,
  volunteer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  pickup_datetime TIMESTAMPTZ,
  pickup_status TEXT NOT NULL DEFAULT 'Scheduled'
    CHECK (pickup_status IN (
      'Scheduled',
      'Volunteer Assigned',
      'Picked Up',
      'Delivered',
      'Completed',
      'Cancelled'
    )),
  qr_token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  qr_consumed BOOLEAN NOT NULL DEFAULT FALSE,
  collected_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  delivery_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pickups_volunteer_id ON public.pickups(volunteer_id);
CREATE INDEX IF NOT EXISTS idx_pickups_status ON public.pickups(pickup_status);
CREATE INDEX IF NOT EXISTS idx_pickups_qr_token ON public.pickups(qr_token);

DROP TRIGGER IF EXISTS trg_pickups_updated_at ON public.pickups;
CREATE TRIGGER trg_pickups_updated_at
  BEFORE UPDATE ON public.pickups
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. notifications
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info',
  related_id UUID,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications(user_id, is_read, created_at DESC);

-- ----------------------------------------------------------------------------
-- 7. reviews
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reviewer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reviewed_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_no_self_review CHECK (reviewer_id <> reviewed_user_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_reviewed_user ON public.reviews(reviewed_user_id);

-- ----------------------------------------------------------------------------
-- 8. complaints
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  donation_id UUID REFERENCES public.donations(id) ON DELETE SET NULL,
  description TEXT NOT NULL CHECK (char_length(trim(description)) >= 10),
  status TEXT NOT NULL DEFAULT 'Open'
    CHECK (status IN ('Open', 'Under Review', 'Resolved', 'Dismissed')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_complaints_status ON public.complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_user_id ON public.complaints(user_id);

DROP TRIGGER IF EXISTS trg_complaints_updated_at ON public.complaints;
CREATE TRIGGER trg_complaints_updated_at
  BEFORE UPDATE ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 9. volunteer_assignments
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.volunteer_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  volunteer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  pickup_id UUID NOT NULL REFERENCES public.pickups(id) ON DELETE CASCADE,
  assignment_status TEXT NOT NULL DEFAULT 'Accepted'
    CHECK (assignment_status IN ('Assigned', 'Accepted', 'Declined', 'Completed', 'Cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_volunteer_pickup UNIQUE (volunteer_id, pickup_id)
);

CREATE INDEX IF NOT EXISTS idx_vol_assignments_volunteer ON public.volunteer_assignments(volunteer_id);
CREATE INDEX IF NOT EXISTS idx_vol_assignments_pickup ON public.volunteer_assignments(pickup_id);

DROP TRIGGER IF EXISTS trg_vol_assignments_updated_at ON public.volunteer_assignments;
CREATE TRIGGER trg_vol_assignments_updated_at
  BEFORE UPDATE ON public.volunteer_assignments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 10. contact_messages (for Contact Us page persistence)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  email TEXT NOT NULL,
  subject TEXT NOT NULL CHECK (char_length(trim(subject)) >= 3),
  message TEXT NOT NULL CHECK (char_length(trim(message)) >= 10),
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Read', 'Replied')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- Safe Public View for Donor Display Info (avoids leaking private PII)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.public_donor_profiles AS
SELECT
  id,
  full_name,
  organization_name,
  role,
  verification_status,
  avatar_url
FROM public.profiles
WHERE is_suspended = FALSE;

GRANT SELECT ON public.public_donor_profiles TO anon, authenticated;
