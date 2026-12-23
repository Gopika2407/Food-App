-- ============================================================================
-- FoodLoop – Migration 003: Auth Triggers, Transactional RPCs, Analytics
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Safe Auth Signup Trigger (prevents privilege escalation to admin)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_requested_role TEXT;
  v_safe_role TEXT;
  v_full_name TEXT;
BEGIN
  v_requested_role := LOWER(COALESCE(NEW.raw_user_meta_data->>'role', 'receiver'));

  -- Never allow self-registration as admin from client metadata
  IF v_requested_role IN ('donor', 'receiver', 'volunteer') THEN
    v_safe_role := v_requested_role;
  ELSE
    v_safe_role := 'receiver';
  END IF;

  v_full_name := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'full_name', '')), '');
  IF v_full_name IS NULL THEN
    v_full_name := SPLIT_PART(COALESCE(NEW.email, 'FoodLoop User'), '@', 1);
  END IF;

  INSERT INTO public.profiles (
    id,
    full_name,
    email,
    phone,
    role,
    organization_name,
    address,
    verification_status
  )
  VALUES (
    NEW.id,
    v_full_name,
    NEW.email,
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'phone', '')), ''),
    v_safe_role,
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'organization_name', '')), ''),
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'address', '')), ''),
    CASE WHEN v_safe_role = 'volunteer' THEN 'verified' ELSE 'pending' END
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. Protect Sensitive Profile Columns on Update
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.protect_profile_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_jwt_role TEXT;
BEGIN
  v_jwt_role := current_setting('request.jwt.claim.role', true);

  -- Allow SQL Editor (auth.uid() IS NULL) or service_role full control
  IF auth.uid() IS NULL OR v_jwt_role = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Non-admins cannot alter role, verification_status, is_suspended, or email
  IF NOT public.is_admin() THEN
    NEW.role := OLD.role;
    NEW.verification_status := OLD.verification_status;
    NEW.is_suspended := OLD.is_suspended;
    NEW.email := OLD.email;
  ELSE
    -- Even admins via client JWT cannot promote accounts to 'admin'
    IF NEW.role = 'admin' AND OLD.role <> 'admin' THEN
      RAISE EXCEPTION 'Admin role provisioning must be done via secure backend SQL/service role';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_columns ON public.profiles;
CREATE TRIGGER trg_protect_profile_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_sensitive_columns();

-- ----------------------------------------------------------------------------
-- 3. Internal Notification Helper
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_notification(
  p_user_id UUID,
  p_title TEXT,
  p_message TEXT,
  p_type TEXT DEFAULT 'info',
  p_related_id UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_notif_id UUID;
BEGIN
  INSERT INTO public.notifications (user_id, title, message, type, related_id)
  VALUES (p_user_id, p_title, p_message, p_type, p_related_id)
  RETURNING id INTO v_notif_id;

  RETURN v_notif_id;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. Receiver Creates Food Request (with concurrency lock & expiry check)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_food_request(
  p_donation_id UUID,
  p_requested_quantity NUMERIC,
  p_preferred_pickup_time TIMESTAMPTZ DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_donation public.donations%ROWTYPE;
  v_available NUMERIC;
  v_request_id UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND OR v_profile.is_suspended THEN
    RAISE EXCEPTION 'Account is inactive or suspended';
  END IF;
  IF v_profile.role <> 'receiver' THEN
    RAISE EXCEPTION 'Only receiver accounts can request food';
  END IF;

  IF p_requested_quantity IS NULL OR p_requested_quantity <= 0 THEN
    RAISE EXCEPTION 'Requested quantity must be greater than zero';
  END IF;

  -- Lock donation row to prevent race conditions
  SELECT * INTO v_donation
  FROM public.donations
  WHERE id = p_donation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Donation not found';
  END IF;

  IF v_donation.safe_pickup_deadline <= NOW() THEN
    UPDATE public.donations SET status = 'Expired' WHERE id = p_donation_id;
    RAISE EXCEPTION 'This donation has passed its safe pickup deadline';
  END IF;

  IF v_donation.status NOT IN ('Available', 'Partially Reserved') THEN
    RAISE EXCEPTION 'Donation is no longer available for requests (status: %)', v_donation.status;
  END IF;

  v_available := v_donation.quantity_total - v_donation.quantity_reserved - v_donation.quantity_collected;
  IF p_requested_quantity > v_available THEN
    RAISE EXCEPTION 'Requested quantity (%) exceeds available quantity (%)', p_requested_quantity, v_available;
  END IF;

  INSERT INTO public.requests (
    donation_id,
    receiver_id,
    requested_quantity,
    preferred_pickup_time,
    notes,
    status
  )
  VALUES (
    p_donation_id,
    v_uid,
    p_requested_quantity,
    p_preferred_pickup_time,
    NULLIF(TRIM(COALESCE(p_notes, '')), ''),
    'Pending'
  )
  RETURNING id INTO v_request_id;

  PERFORM public.create_notification(
    v_donation.donor_id,
    'New Food Request Received',
    format('%s requested %s %s of %s.', v_profile.full_name, p_requested_quantity, v_donation.unit, v_donation.food_name),
    'request',
    v_request_id
  );

  RETURN v_request_id;
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. Donor Approves or Rejects Request (Atomic Reservation + QR Generation)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.respond_to_request(
  p_request_id UUID,
  p_action TEXT,
  p_approved_quantity NUMERIC DEFAULT NULL,
  p_pickup_datetime TIMESTAMPTZ DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_req public.requests%ROWTYPE;
  v_donation public.donations%ROWTYPE;
  v_available NUMERIC;
  v_approve_qty NUMERIC;
  v_new_reserved NUMERIC;
  v_new_status TEXT;
  v_pickup_id UUID;
  v_qr_token TEXT;
  v_pickup_time TIMESTAMPTZ;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_req FROM public.requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not found';
  END IF;

  SELECT * INTO v_donation FROM public.donations WHERE id = v_req.donation_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Donation not found';
  END IF;

  IF v_donation.donor_id <> v_uid AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only the donation owner can respond to this request';
  END IF;

  IF v_req.status <> 'Pending' THEN
    RAISE EXCEPTION 'Request has already been processed (status: %)', v_req.status;
  END IF;

  IF LOWER(p_action) = 'reject' THEN
    UPDATE public.requests
    SET status = 'Rejected', approved_quantity = 0
    WHERE id = p_request_id;

    PERFORM public.create_notification(
      v_req.receiver_id,
      'Food Request Declined',
      format('Your request for %s was declined by the donor.', v_donation.food_name),
      'request_rejected',
      p_request_id
    );

    RETURN jsonb_build_object('status', 'Rejected', 'request_id', p_request_id);
  END IF;

  IF LOWER(p_action) <> 'approve' THEN
    RAISE EXCEPTION 'Invalid action. Use approve or reject.';
  END IF;

  IF v_donation.safe_pickup_deadline <= NOW() THEN
    UPDATE public.donations SET status = 'Expired' WHERE id = v_donation.id;
    RAISE EXCEPTION 'Cannot approve request: donation safe pickup deadline has expired';
  END IF;

  v_approve_qty := COALESCE(p_approved_quantity, v_req.requested_quantity);
  IF v_approve_qty <= 0 OR v_approve_qty > v_req.requested_quantity THEN
    RAISE EXCEPTION 'Approved quantity must be between 0 and requested quantity (%)', v_req.requested_quantity;
  END IF;

  v_available := v_donation.quantity_total - v_donation.quantity_reserved - v_donation.quantity_collected;
  IF v_approve_qty > v_available THEN
    RAISE EXCEPTION 'Insufficient available quantity (% remaining)', v_available;
  END IF;

  v_new_reserved := v_donation.quantity_reserved + v_approve_qty;
  IF (v_new_reserved + v_donation.quantity_collected) >= v_donation.quantity_total THEN
    v_new_status := 'Fully Reserved';
  ELSE
    v_new_status := 'Partially Reserved';
  END IF;

  UPDATE public.donations
  SET quantity_reserved = v_new_reserved,
      status = v_new_status
  WHERE id = v_donation.id;

  UPDATE public.requests
  SET status = 'Approved',
      approved_quantity = v_approve_qty
  WHERE id = p_request_id;

  v_pickup_time := COALESCE(p_pickup_datetime, v_req.preferred_pickup_time, NOW() + INTERVAL '1 hour');
  v_qr_token := encode(gen_random_bytes(24), 'hex');

  INSERT INTO public.pickups (
    request_id,
    pickup_datetime,
    pickup_status,
    qr_token
  )
  VALUES (
    p_request_id,
    v_pickup_time,
    'Scheduled',
    v_qr_token
  )
  RETURNING id INTO v_pickup_id;

  PERFORM public.create_notification(
    v_req.receiver_id,
    'Food Request Approved!',
    format('Your request for %s %s of %s has been approved. Pickup QR is ready.', v_approve_qty, v_donation.unit, v_donation.food_name),
    'request_approved',
    v_pickup_id
  );

  RETURN jsonb_build_object(
    'status', 'Approved',
    'request_id', p_request_id,
    'pickup_id', v_pickup_id,
    'approved_quantity', v_approve_qty,
    'donation_status', v_new_status
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- 6. Receiver Cancels Eligible Request
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cancel_request(p_request_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_req public.requests%ROWTYPE;
  v_donation public.donations%ROWTYPE;
  v_pickup public.pickups%ROWTYPE;
  v_new_reserved NUMERIC;
  v_new_status TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_req FROM public.requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not found';
  END IF;

  IF v_req.receiver_id <> v_uid AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized to cancel this request';
  END IF;

  IF v_req.status NOT IN ('Pending', 'Approved') THEN
    RAISE EXCEPTION 'Only Pending or Approved requests can be cancelled';
  END IF;

  SELECT * INTO v_donation FROM public.donations WHERE id = v_req.donation_id FOR UPDATE;

  IF v_req.status = 'Approved' THEN
    SELECT * INTO v_pickup FROM public.pickups WHERE request_id = p_request_id FOR UPDATE;
    IF FOUND AND v_pickup.pickup_status IN ('Picked Up', 'Delivered', 'Completed') THEN
      RAISE EXCEPTION 'Cannot cancel after food has been collected';
    END IF;

    IF FOUND THEN
      UPDATE public.pickups SET pickup_status = 'Cancelled' WHERE id = v_pickup.id;
      UPDATE public.volunteer_assignments
      SET assignment_status = 'Cancelled'
      WHERE pickup_id = v_pickup.id AND assignment_status IN ('Assigned', 'Accepted');

      IF v_pickup.volunteer_id IS NOT NULL THEN
        PERFORM public.create_notification(
          v_pickup.volunteer_id,
          'Pickup Cancelled',
          format('The pickup for %s was cancelled by the receiver.', v_donation.food_name),
          'pickup_cancelled',
          v_pickup.id
        );
      END IF;
    END IF;

    v_new_reserved := GREATEST(0, v_donation.quantity_reserved - COALESCE(v_req.approved_quantity, 0));
    IF v_donation.safe_pickup_deadline <= NOW() THEN
      v_new_status := 'Expired';
    ELSIF v_new_reserved = 0 AND v_donation.quantity_collected = 0 THEN
      v_new_status := 'Available';
    ELSE
      v_new_status := 'Partially Reserved';
    END IF;

    UPDATE public.donations
    SET quantity_reserved = v_new_reserved,
        status = v_new_status
    WHERE id = v_donation.id;
  END IF;

  UPDATE public.requests SET status = 'Cancelled' WHERE id = p_request_id;

  PERFORM public.create_notification(
    v_donation.donor_id,
    'Request Cancelled',
    format('A receiver cancelled their request for %s.', v_donation.food_name),
    'request_cancelled',
    p_request_id
  );

  RETURN jsonb_build_object('status', 'Cancelled', 'request_id', p_request_id);
END;
$$;

-- ----------------------------------------------------------------------------
-- 7. Receiver Updates Scheduled Pickup Time
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.schedule_pickup_time(
  p_pickup_id UUID,
  p_pickup_datetime TIMESTAMPTZ
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_pickup public.pickups%ROWTYPE;
  v_req public.requests%ROWTYPE;
  v_donation public.donations%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_pickup FROM public.pickups WHERE id = p_pickup_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pickup record not found';
  END IF;

  SELECT * INTO v_req FROM public.requests WHERE id = v_pickup.request_id;
  SELECT * INTO v_donation FROM public.donations WHERE id = v_req.donation_id;

  IF v_req.receiver_id <> v_uid AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only the receiver can update pickup time';
  END IF;

  IF v_pickup.pickup_status NOT IN ('Scheduled', 'Volunteer Assigned') THEN
    RAISE EXCEPTION 'Cannot reschedule after collection';
  END IF;

  IF p_pickup_datetime > v_donation.safe_pickup_deadline THEN
    RAISE EXCEPTION 'Pickup time must be before the safe pickup deadline';
  END IF;

  UPDATE public.pickups SET pickup_datetime = p_pickup_datetime WHERE id = p_pickup_id;

  PERFORM public.create_notification(
    v_donation.donor_id,
    'Pickup Time Updated',
    format('Pickup for %s scheduled for %s.', v_donation.food_name, to_char(p_pickup_datetime, 'Mon DD, HH24:MI')),
    'pickup_update',
    p_pickup_id
  );

  IF v_pickup.volunteer_id IS NOT NULL THEN
    PERFORM public.create_notification(
      v_pickup.volunteer_id,
      'Pickup Time Updated',
      format('Pickup for %s updated to %s.', v_donation.food_name, to_char(p_pickup_datetime, 'Mon DD, HH24:MI')),
      'pickup_update',
      p_pickup_id
    );
  END IF;

  RETURN jsonb_build_object('pickup_id', p_pickup_id, 'pickup_datetime', p_pickup_datetime);
END;
$$;

-- ----------------------------------------------------------------------------
-- 8. Volunteer Accepts Available Pickup Task
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.accept_pickup_task(p_pickup_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_pickup public.pickups%ROWTYPE;
  v_req public.requests%ROWTYPE;
  v_donation public.donations%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND OR v_profile.is_suspended OR v_profile.role <> 'volunteer' THEN
    RAISE EXCEPTION 'Only active volunteer accounts can accept tasks';
  END IF;

  SELECT * INTO v_pickup FROM public.pickups WHERE id = p_pickup_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pickup task not found';
  END IF;

  IF v_pickup.volunteer_id IS NOT NULL OR v_pickup.pickup_status <> 'Scheduled' THEN
    RAISE EXCEPTION 'This pickup task has already been claimed or is unavailable';
  END IF;

  SELECT * INTO v_req FROM public.requests WHERE id = v_pickup.request_id;
  SELECT * INTO v_donation FROM public.donations WHERE id = v_req.donation_id;

  IF v_donation.safe_pickup_deadline <= NOW() THEN
    RAISE EXCEPTION 'Cannot accept task: donation safe pickup deadline has expired';
  END IF;

  UPDATE public.pickups
  SET volunteer_id = v_uid,
      pickup_status = 'Volunteer Assigned'
  WHERE id = p_pickup_id;

  INSERT INTO public.volunteer_assignments (volunteer_id, pickup_id, assignment_status)
  VALUES (v_uid, p_pickup_id, 'Accepted')
  ON CONFLICT (volunteer_id, pickup_id)
  DO UPDATE SET assignment_status = 'Accepted';

  PERFORM public.create_notification(
    v_donation.donor_id,
    'Volunteer Assigned',
    format('%s accepted the pickup for %s.', v_profile.full_name, v_donation.food_name),
    'volunteer_assigned',
    p_pickup_id
  );

  PERFORM public.create_notification(
    v_req.receiver_id,
    'Volunteer Assigned',
    format('%s will collect and deliver your %s.', v_profile.full_name, v_donation.food_name),
    'volunteer_assigned',
    p_pickup_id
  );

  RETURN jsonb_build_object('pickup_id', p_pickup_id, 'pickup_status', 'Volunteer Assigned');
END;
$$;

-- ----------------------------------------------------------------------------
-- 9. QR Code Pickup Verification & Food Collection (Single-use token)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.verify_qr_and_collect(
  p_qr_token TEXT,
  p_pickup_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_pickup public.pickups%ROWTYPE;
  v_req public.requests%ROWTYPE;
  v_donation public.donations%ROWTYPE;
  v_qty NUMERIC;
  v_new_reserved NUMERIC;
  v_new_collected NUMERIC;
  v_new_status TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_qr_token IS NULL OR length(trim(p_qr_token)) < 8 THEN
    RAISE EXCEPTION 'Invalid QR verification token';
  END IF;

  SELECT * INTO v_pickup
  FROM public.pickups
  WHERE qr_token = trim(p_qr_token)
    AND (p_pickup_id IS NULL OR id = p_pickup_id)
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'QR token does not match any active pickup';
  END IF;

  IF v_pickup.qr_consumed THEN
    RAISE EXCEPTION 'This QR verification token has already been used';
  END IF;

  IF v_pickup.pickup_status NOT IN ('Scheduled', 'Volunteer Assigned') THEN
    RAISE EXCEPTION 'Pickup is not eligible for collection (status: %)', v_pickup.pickup_status;
  END IF;

  SELECT * INTO v_req FROM public.requests WHERE id = v_pickup.request_id FOR UPDATE;
  SELECT * INTO v_donation FROM public.donations WHERE id = v_req.donation_id FOR UPDATE;

  -- Authorize assigned volunteer, donation owner (handoff), or admin
  IF NOT (
    v_pickup.volunteer_id = v_uid
    OR v_donation.donor_id = v_uid
    OR public.is_admin()
  ) THEN
    RAISE EXCEPTION 'You are not authorized to verify collection for this pickup';
  END IF;

  v_qty := COALESCE(v_req.approved_quantity, v_req.requested_quantity);
  v_new_reserved := GREATEST(0, v_donation.quantity_reserved - v_qty);
  v_new_collected := v_donation.quantity_collected + v_qty;

  IF v_new_collected >= v_donation.quantity_total THEN
    v_new_status := 'Collected';
  ELSIF v_new_reserved > 0 THEN
    v_new_status := 'Partially Reserved';
  ELSE
    v_new_status := v_donation.status;
  END IF;

  UPDATE public.pickups
  SET qr_consumed = TRUE,
      pickup_status = 'Picked Up',
      collected_at = NOW()
  WHERE id = v_pickup.id;

  UPDATE public.donations
  SET quantity_reserved = v_new_reserved,
      quantity_collected = v_new_collected,
      status = v_new_status
  WHERE id = v_donation.id;

  PERFORM public.create_notification(
    v_donation.donor_id,
    'Food Collected',
    format('%s %s of %s has been verified via QR and collected.', v_qty, v_donation.unit, v_donation.food_name),
    'pickup_collected',
    v_pickup.id
  );

  PERFORM public.create_notification(
    v_req.receiver_id,
    'Food On The Way',
    format('Your %s (%s %s) was collected and is on the way!', v_donation.food_name, v_qty, v_donation.unit),
    'pickup_collected',
    v_pickup.id
  );

  RETURN jsonb_build_object(
    'pickup_id', v_pickup.id,
    'pickup_status', 'Picked Up',
    'collected_at', NOW(),
    'donation_status', v_new_status
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- 10. Confirm Delivery & Complete Workflow
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.confirm_delivery(
  p_pickup_id UUID,
  p_delivery_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_pickup public.pickups%ROWTYPE;
  v_req public.requests%ROWTYPE;
  v_donation public.donations%ROWTYPE;
  v_pending_or_active INTEGER;
  v_final_donation_status TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_pickup FROM public.pickups WHERE id = p_pickup_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pickup not found';
  END IF;

  SELECT * INTO v_req FROM public.requests WHERE id = v_pickup.request_id FOR UPDATE;
  SELECT * INTO v_donation FROM public.donations WHERE id = v_req.donation_id FOR UPDATE;

  IF NOT (
    v_pickup.volunteer_id = v_uid
    OR v_req.receiver_id = v_uid
    OR public.is_admin()
  ) THEN
    RAISE EXCEPTION 'Unauthorized to confirm delivery';
  END IF;

  IF v_pickup.pickup_status <> 'Picked Up' THEN
    RAISE EXCEPTION 'Food must be verified and picked up before confirming delivery';
  END IF;

  UPDATE public.pickups
  SET pickup_status = 'Completed',
      delivered_at = NOW(),
      delivery_notes = NULLIF(TRIM(COALESCE(p_delivery_notes, '')), '')
  WHERE id = p_pickup_id;

  UPDATE public.requests
  SET status = 'Completed'
  WHERE id = v_req.id;

  IF v_pickup.volunteer_id IS NOT NULL THEN
    UPDATE public.volunteer_assignments
    SET assignment_status = 'Completed'
    WHERE pickup_id = p_pickup_id AND volunteer_id = v_pickup.volunteer_id;
  END IF;

  -- Check if all food is collected and no active pickups remain
  SELECT COUNT(*) INTO v_pending_or_active
  FROM public.requests r
  LEFT JOIN public.pickups p ON p.request_id = r.id
  WHERE r.donation_id = v_donation.id
    AND (r.status = 'Pending' OR (r.status = 'Approved' AND COALESCE(p.pickup_status, '') NOT IN ('Completed', 'Delivered', 'Cancelled')));

  IF v_donation.quantity_collected >= v_donation.quantity_total AND v_pending_or_active = 0 THEN
    v_final_donation_status := 'Completed';
  ELSE
    v_final_donation_status := v_donation.status;
  END IF;

  UPDATE public.donations SET status = v_final_donation_status WHERE id = v_donation.id;

  PERFORM public.create_notification(
    v_donation.donor_id,
    'Donation Delivered!',
    format('Your donation of %s has been successfully delivered.', v_donation.food_name),
    'delivery_completed',
    p_pickup_id
  );

  PERFORM public.create_notification(
    v_req.receiver_id,
    'Delivery Completed',
    format('Delivery for %s is complete. Thank you for reducing food waste!', v_donation.food_name),
    'delivery_completed',
    p_pickup_id
  );

  RETURN jsonb_build_object(
    'pickup_id', p_pickup_id,
    'pickup_status', 'Completed',
    'donation_status', v_final_donation_status
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- 11. Automatic Food Expiry & Expiry Reminders
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.expire_overdue_donations()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_expired_count INTEGER := 0;
  v_reminded_count INTEGER := 0;
  rec RECORD;
BEGIN
  -- Expire overdue donations
  FOR rec IN
    SELECT id, donor_id, food_name
    FROM public.donations
    WHERE safe_pickup_deadline <= NOW()
      AND status IN ('Available', 'Partially Reserved')
    FOR UPDATE
  LOOP
    UPDATE public.donations
    SET status = 'Expired'
    WHERE id = rec.id;

    UPDATE public.requests
    SET status = 'Rejected'
    WHERE donation_id = rec.id AND status = 'Pending';

    PERFORM public.create_notification(
      rec.donor_id,
      'Donation Expired',
      format('Your donation "%s" passed its safe pickup deadline and is now marked Expired.', rec.food_name),
      'expiry',
      rec.id
    );

    v_expired_count := v_expired_count + 1;
  END LOOP;

  -- Send 2-hour expiry reminders
  FOR rec IN
    SELECT id, donor_id, food_name, safe_pickup_deadline
    FROM public.donations
    WHERE safe_pickup_deadline > NOW()
      AND safe_pickup_deadline <= NOW() + INTERVAL '2 hours'
      AND status IN ('Available', 'Partially Reserved')
      AND expiry_reminder_sent = FALSE
    FOR UPDATE
  LOOP
    UPDATE public.donations
    SET expiry_reminder_sent = TRUE
    WHERE id = rec.id;

    PERFORM public.create_notification(
      rec.donor_id,
      'Pickup Deadline Approaching',
      format('Your donation "%s" expires in less than 2 hours.', rec.food_name),
      'expiry_reminder',
      rec.id
    );

    v_reminded_count := v_reminded_count + 1;
  END LOOP;

  RETURN jsonb_build_object(
    'expired_count', v_expired_count,
    'reminded_count', v_reminded_count
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- 12. Admin Management RPCs (Strictly guarded by is_admin())
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_update_user_status(
  p_user_id UUID,
  p_verification_status TEXT DEFAULT NULL,
  p_is_suspended BOOLEAN DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator privileges required';
  END IF;

  IF p_user_id = auth.uid() AND p_is_suspended = TRUE THEN
    RAISE EXCEPTION 'Administrators cannot suspend their own account';
  END IF;

  UPDATE public.profiles
  SET
    verification_status = COALESCE(p_verification_status, verification_status),
    is_suspended = COALESCE(p_is_suspended, is_suspended)
  WHERE id = p_user_id;

  IF p_verification_status IS NOT NULL THEN
    PERFORM public.create_notification(
      p_user_id,
      'Account Verification Update',
      format('Your account verification status is now: %s.', p_verification_status),
      'account_status',
      p_user_id
    );
  END IF;

  RETURN jsonb_build_object('user_id', p_user_id, 'updated', TRUE);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_assign_volunteer(
  p_pickup_id UUID,
  p_volunteer_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_vol public.profiles%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator privileges required';
  END IF;

  SELECT * INTO v_vol FROM public.profiles WHERE id = p_volunteer_id;
  IF NOT FOUND OR v_vol.role <> 'volunteer' OR v_vol.is_suspended THEN
    RAISE EXCEPTION 'Target user is not an active volunteer';
  END IF;

  UPDATE public.pickups
  SET volunteer_id = p_volunteer_id,
      pickup_status = CASE WHEN pickup_status = 'Scheduled' THEN 'Volunteer Assigned' ELSE pickup_status END
  WHERE id = p_pickup_id;

  INSERT INTO public.volunteer_assignments (volunteer_id, pickup_id, assignment_status)
  VALUES (p_volunteer_id, p_pickup_id, 'Assigned')
  ON CONFLICT (volunteer_id, pickup_id)
  DO UPDATE SET assignment_status = 'Assigned';

  PERFORM public.create_notification(
    p_volunteer_id,
    'New Admin Assignment',
    'An administrator assigned you to a food pickup task. Check My Assignments for details.',
    'volunteer_assigned',
    p_pickup_id
  );

  RETURN jsonb_build_object('pickup_id', p_pickup_id, 'volunteer_id', p_volunteer_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_remove_donation(
  p_donation_id UUID,
  p_reason TEXT DEFAULT 'Removed by administrator'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_donation public.donations%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator privileges required';
  END IF;

  SELECT * INTO v_donation FROM public.donations WHERE id = p_donation_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Donation not found';
  END IF;

  UPDATE public.donations SET status = 'Cancelled' WHERE id = p_donation_id;
  UPDATE public.requests SET status = 'Rejected' WHERE donation_id = p_donation_id AND status = 'Pending';

  PERFORM public.create_notification(
    v_donation.donor_id,
    'Donation Removed by Admin',
    format('Your listing "%s" was cancelled: %s', v_donation.food_name, p_reason),
    'admin_action',
    p_donation_id
  );

  RETURN jsonb_build_object('donation_id', p_donation_id, 'status', 'Cancelled');
END;
$$;

-- ----------------------------------------------------------------------------
-- 13. Platform Impact & Analytics RPC (Safe public aggregate + admin metrics)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_platform_analytics()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_donations INTEGER;
  v_completed_donations INTEGER;
  v_total_quantity NUMERIC;
  v_collected_quantity NUMERIC;
  v_active_volunteers INTEGER;
  v_total_donors INTEGER;
  v_total_receivers INTEGER;
  v_completed_pickups INTEGER;
  v_categories JSONB;
  v_monthly JSONB;
BEGIN
  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE status IN ('Collected', 'Completed')),
    COALESCE(SUM(quantity_total), 0),
    COALESCE(SUM(quantity_collected), 0)
  INTO v_total_donations, v_completed_donations, v_total_quantity, v_collected_quantity
  FROM public.donations;

  SELECT
    COUNT(*) FILTER (WHERE role = 'volunteer' AND is_suspended = FALSE),
    COUNT(*) FILTER (WHERE role = 'donor' AND is_suspended = FALSE),
    COUNT(*) FILTER (WHERE role = 'receiver' AND is_suspended = FALSE)
  INTO v_active_volunteers, v_total_donors, v_total_receivers
  FROM public.profiles;

  SELECT COUNT(*) INTO v_completed_pickups
  FROM public.pickups
  WHERE pickup_status IN ('Delivered', 'Completed');

  SELECT COALESCE(jsonb_agg(cat_row), '[]'::jsonb)
  INTO v_categories
  FROM (
    SELECT
      COALESCE(fc.category_name, 'Other') AS name,
      COUNT(d.id) AS count,
      COALESCE(SUM(d.quantity_total), 0) AS quantity
    FROM public.donations d
    LEFT JOIN public.food_categories fc ON fc.id = d.category_id
    GROUP BY COALESCE(fc.category_name, 'Other')
    ORDER BY count DESC
  ) AS cat_row;

  SELECT COALESCE(jsonb_agg(month_row ORDER BY month_row.month_key), '[]'::jsonb)
  INTO v_monthly
  FROM (
    SELECT
      to_char(date_trunc('month', created_at), 'YYYY-MM') AS month_key,
      to_char(date_trunc('month', created_at), 'Mon YYYY') AS month,
      COUNT(*) AS donations,
      COALESCE(SUM(quantity_total), 0) AS total_quantity,
      COALESCE(SUM(quantity_collected), 0) AS collected_quantity
    FROM public.donations
    WHERE created_at >= NOW() - INTERVAL '12 months'
    GROUP BY date_trunc('month', created_at)
  ) AS month_row;

  RETURN jsonb_build_object(
    'total_donations', v_total_donations,
    'completed_donations', v_completed_donations,
    'total_quantity', v_total_quantity,
    'collected_quantity', v_collected_quantity,
    'active_volunteers', v_active_volunteers,
    'total_donors', v_total_donors,
    'total_receivers', v_total_receivers,
    'completed_pickups', v_completed_pickups,
    'category_distribution', v_categories,
    'monthly_trends', v_monthly
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_platform_analytics() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_food_request(UUID, NUMERIC, TIMESTAMPTZ, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_to_request(UUID, TEXT, NUMERIC, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_request(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.schedule_pickup_time(UUID, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_pickup_task(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_qr_and_collect(TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_delivery(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.expire_overdue_donations() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_user_status(UUID, TEXT, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_assign_volunteer(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_remove_donation(UUID, TEXT) TO authenticated;
