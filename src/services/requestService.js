import { assertSupabaseConfigured, supabase } from '../lib/supabaseClient';

export async function createFoodRequest({
  donationId,
  requestedQuantity,
  preferredPickupTime,
  notes,
}) {
  assertSupabaseConfigured();
  const { data, error } = await supabase.rpc('create_food_request', {
    p_donation_id: donationId,
    p_requested_quantity: Number(requestedQuantity),
    p_preferred_pickup_time: preferredPickupTime || null,
    p_notes: notes || null,
  });
  if (error) throw error;
  return data;
}

export async function respondToRequest({
  requestId,
  action,
  approvedQuantity = null,
  pickupDatetime = null,
}) {
  assertSupabaseConfigured();
  const { data, error } = await supabase.rpc('respond_to_request', {
    p_request_id: requestId,
    p_action: action,
    p_approved_quantity: approvedQuantity ? Number(approvedQuantity) : null,
    p_pickup_datetime: pickupDatetime || null,
  });
  if (error) throw error;
  return data;
}

export async function cancelFoodRequest(requestId) {
  assertSupabaseConfigured();
  const { data, error } = await supabase.rpc('cancel_request', {
    p_request_id: requestId,
  });
  if (error) throw error;
  return data;
}

export async function schedulePickupTime(pickupId, pickupDatetime) {
  assertSupabaseConfigured();
  const { data, error } = await supabase.rpc('schedule_pickup_time', {
    p_pickup_id: pickupId,
    p_pickup_datetime: pickupDatetime,
  });
  if (error) throw error;
  return data;
}

export async function fetchDonorRequests(donorId) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('requests')
    .select(`
      *,
      donation:donations!inner(id, donor_id, food_name, unit, quantity_total, quantity_reserved, quantity_collected, safe_pickup_deadline, pickup_address, image_url, status),
      receiver:profiles!requests_receiver_id_fkey(id, full_name, organization_name, phone, email, verification_status),
      pickup:pickups(*)
    `)
    .eq('donation.donor_id', donorId)
    .order('requested_at', { ascending: false });

  if (error) throw error;
  return (data || []).map((row) => ({
    ...row,
    pickup: Array.isArray(row.pickup) ? row.pickup[0] || null : row.pickup || null,
  }));
}

export async function fetchReceiverRequests(receiverId) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('requests')
    .select(`
      *,
      donation:donations(
        id, donor_id, food_name, unit, image_url, pickup_address, latitude, longitude, safe_pickup_deadline, storage_conditions, status
      ),
      pickup:pickups(
        *,
        volunteer:profiles!pickups_volunteer_id_fkey(id, full_name, phone)
      )
    `)
    .eq('receiver_id', receiverId)
    .order('requested_at', { ascending: false });

  if (error) throw error;
  return (data || []).map((row) => ({
    ...row,
    pickup: Array.isArray(row.pickup) ? row.pickup[0] || null : row.pickup || null,
  }));
}
