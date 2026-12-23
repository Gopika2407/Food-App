-- ============================================================================
-- FoodLoop – Migration 002: Row Level Security (RLS) & Access Helpers
-- ============================================================================

-- Helper functions (SECURITY DEFINER to avoid RLS recursion)
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_suspended = FALSE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_suspended = FALSE
  );
$$;

CREATE OR REPLACE FUNCTION public.can_view_profile(target_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    auth.uid() = target_id
    OR public.is_admin()
    -- Donor viewing receiver or assigned volunteer on their donations
    OR EXISTS (
      SELECT 1
      FROM public.requests r
      JOIN public.donations d ON d.id = r.donation_id
      LEFT JOIN public.pickups p ON p.request_id = r.id
      WHERE d.donor_id = auth.uid()
        AND (r.receiver_id = target_id OR p.volunteer_id = target_id)
    )
    -- Receiver viewing donor (for approved/active requests) or assigned volunteer
    OR EXISTS (
      SELECT 1
      FROM public.requests r
      JOIN public.donations d ON d.id = r.donation_id
      LEFT JOIN public.pickups p ON p.request_id = r.id
      WHERE r.receiver_id = auth.uid()
        AND (
          (d.donor_id = target_id AND r.status IN ('Approved', 'Completed'))
          OR p.volunteer_id = target_id
        )
    )
    -- Volunteer viewing donor or receiver for pickups they are assigned to
    OR EXISTS (
      SELECT 1
      FROM public.pickups p
      JOIN public.requests r ON r.id = p.request_id
      JOIN public.donations d ON d.id = r.donation_id
      WHERE p.volunteer_id = auth.uid()
        AND (d.donor_id = target_id OR r.receiver_id = target_id)
    );
$$;

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pickups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.volunteer_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- profiles policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_select_authorized" ON public.profiles;
CREATE POLICY "profiles_select_authorized" ON public.profiles
  FOR SELECT TO authenticated
  USING (public.can_view_profile(id));

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id AND is_suspended = FALSE)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_admin_update" ON public.profiles;
CREATE POLICY "profiles_admin_update" ON public.profiles
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Prevent direct client-side inserts into profiles (handled by auth trigger)
-- Admins/service_role bypass via trigger or service role.

-- ----------------------------------------------------------------------------
-- food_categories policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "categories_select_all" ON public.food_categories;
CREATE POLICY "categories_select_all" ON public.food_categories
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "categories_admin_manage" ON public.food_categories;
CREATE POLICY "categories_admin_manage" ON public.food_categories
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- donations policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "donations_select_public_available" ON public.donations;
CREATE POLICY "donations_select_public_available" ON public.donations
  FOR SELECT TO anon, authenticated
  USING (
    status IN ('Available', 'Partially Reserved')
    OR donor_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.requests r
      WHERE r.donation_id = donations.id AND r.receiver_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1
      FROM public.requests r
      JOIN public.pickups p ON p.request_id = r.id
      WHERE r.donation_id = donations.id
        AND (
          p.volunteer_id = auth.uid()
          OR (public.current_user_role() = 'volunteer' AND p.pickup_status = 'Scheduled')
        )
    )
  );

DROP POLICY IF EXISTS "donations_insert_donor" ON public.donations;
CREATE POLICY "donations_insert_donor" ON public.donations
  FOR INSERT TO authenticated
  WITH CHECK (
    donor_id = auth.uid()
    AND public.current_user_role() = 'donor'
    AND public.is_active_user()
  );

DROP POLICY IF EXISTS "donations_update_donor_or_admin" ON public.donations;
CREATE POLICY "donations_update_donor_or_admin" ON public.donations
  FOR UPDATE TO authenticated
  USING (
    (donor_id = auth.uid() AND public.is_active_user())
    OR public.is_admin()
  )
  WITH CHECK (
    (donor_id = auth.uid() AND public.is_active_user())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "donations_delete_donor_or_admin" ON public.donations;
CREATE POLICY "donations_delete_donor_or_admin" ON public.donations
  FOR DELETE TO authenticated
  USING (
    (donor_id = auth.uid() AND status = 'Available' AND quantity_reserved = 0 AND quantity_collected = 0)
    OR public.is_admin()
  );

-- ----------------------------------------------------------------------------
-- requests policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "requests_select_authorized" ON public.requests;
CREATE POLICY "requests_select_authorized" ON public.requests
  FOR SELECT TO authenticated
  USING (
    receiver_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.donations d
      WHERE d.id = requests.donation_id AND d.donor_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.pickups p
      WHERE p.request_id = requests.id
        AND (
          p.volunteer_id = auth.uid()
          OR (public.current_user_role() = 'volunteer' AND p.pickup_status = 'Scheduled')
        )
    )
  );

-- Direct inserts/updates are gated through transactional RPCs,
-- but we keep strict RLS as defense-in-depth.
DROP POLICY IF EXISTS "requests_insert_receiver" ON public.requests;
CREATE POLICY "requests_insert_receiver" ON public.requests
  FOR INSERT TO authenticated
  WITH CHECK (
    receiver_id = auth.uid()
    AND public.current_user_role() = 'receiver'
    AND public.is_active_user()
  );

DROP POLICY IF EXISTS "requests_update_admin" ON public.requests;
CREATE POLICY "requests_update_admin" ON public.requests
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- pickups policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "pickups_select_authorized" ON public.pickups;
CREATE POLICY "pickups_select_authorized" ON public.pickups
  FOR SELECT TO authenticated
  USING (
    volunteer_id = auth.uid()
    OR public.is_admin()
    OR (public.current_user_role() = 'volunteer' AND public.is_active_user() AND pickup_status = 'Scheduled' AND volunteer_id IS NULL)
    OR EXISTS (
      SELECT 1 FROM public.requests r
      JOIN public.donations d ON d.id = r.donation_id
      WHERE r.id = pickups.request_id
        AND (r.receiver_id = auth.uid() OR d.donor_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "pickups_update_admin" ON public.pickups;
CREATE POLICY "pickups_update_admin" ON public.pickups
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- volunteer_assignments policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "vol_assignments_select_authorized" ON public.volunteer_assignments;
CREATE POLICY "vol_assignments_select_authorized" ON public.volunteer_assignments
  FOR SELECT TO authenticated
  USING (
    volunteer_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.pickups p
      JOIN public.requests r ON r.id = p.request_id
      JOIN public.donations d ON d.id = r.donation_id
      WHERE p.id = volunteer_assignments.pickup_id
        AND (d.donor_id = auth.uid() OR r.receiver_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "vol_assignments_admin_manage" ON public.volunteer_assignments;
CREATE POLICY "vol_assignments_admin_manage" ON public.volunteer_assignments
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- notifications policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own" ON public.notifications
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own" ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- reviews policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "reviews_select_all" ON public.reviews;
CREATE POLICY "reviews_select_all" ON public.reviews
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "reviews_insert_own" ON public.reviews;
CREATE POLICY "reviews_insert_own" ON public.reviews
  FOR INSERT TO authenticated
  WITH CHECK (reviewer_id = auth.uid() AND public.is_active_user());

-- ----------------------------------------------------------------------------
-- complaints policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "complaints_select_own_or_admin" ON public.complaints;
CREATE POLICY "complaints_select_own_or_admin" ON public.complaints
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "complaints_insert_own" ON public.complaints;
CREATE POLICY "complaints_insert_own" ON public.complaints
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.is_active_user());

DROP POLICY IF EXISTS "complaints_update_admin" ON public.complaints;
CREATE POLICY "complaints_update_admin" ON public.complaints
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- contact_messages policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "contact_insert_public" ON public.contact_messages;
CREATE POLICY "contact_insert_public" ON public.contact_messages
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "contact_select_admin" ON public.contact_messages;
CREATE POLICY "contact_select_admin" ON public.contact_messages
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "contact_update_admin" ON public.contact_messages;
CREATE POLICY "contact_update_admin" ON public.contact_messages
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
