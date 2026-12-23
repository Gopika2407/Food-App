import { assertSupabaseConfigured, supabase } from '../lib/supabaseClient';

export async function fetchAvailablePickupTasks() {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('pickups')
    .select(`
      *,
      request:requests(
        id, requested_quantity, approved_quantity, status, receiver_id,
        donation:donations(
          id, food_name, unit, image_url, pickup_address, latitude, longitude, safe_pickup_deadline, storage_conditions
        )
      )
    `)
    .eq('pickup_status', 'Scheduled')
    .is('volunteer_id', null)
    .order('pickup_datetime', { ascending: true });

  if (error) throw error;
  return (data || []).filter(
    (p) =>
      p.request?.donation?.safe_pickup_deadline &&
      new Date(p.request.donation.safe_pickup_deadline).getTime() > Date.now()
  );
}

export async function fetchVolunteerPickups(volunteerId) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('pickups')
    .select(`
      *,
      request:requests(
        id, requested_quantity, approved_quantity, status, notes,
        receiver:profiles!requests_receiver_id_fkey(id, full_name, organization_name, phone, address, latitude, longitude),
        donation:donations(
          id, food_name, unit, image_url, pickup_address, latitude, longitude, safe_pickup_deadline, storage_conditions, allergens,
          donor:profiles!donations_donor_id_fkey(id, full_name, organization_name, phone)
        )
      )
    `)
    .eq('volunteer_id', volunteerId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function fetchPickupDetails(pickupId) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('pickups')
    .select(`
      *,
      volunteer:profiles!pickups_volunteer_id_fkey(id, full_name, phone, email),
      request:requests(
        id, requested_quantity, approved_quantity, preferred_pickup_time, notes, status,
        receiver:profiles!requests_receiver_id_fkey(id, full_name, organization_name, phone, email, address, latitude, longitude),
        donation:donations(
          id, food_name, description, unit, image_url, pickup_address, latitude, longitude, safe_pickup_deadline, storage_conditions, allergens,
          donor:profiles!donations_donor_id_fkey(id, full_name, organization_name, phone, email)
        )
      )
    `)
    .eq('id', pickupId)
    .single();

  if (error) throw error;
  return data;
}

export async function acceptPickupTask(pickupId) {
  assertSupabaseConfigured();
  const { data, error } = await supabase.rpc('accept_pickup_task', {
    p_pickup_id: pickupId,
  });
  if (error) throw error;
  return data;
}

export async function verifyQrAndCollect(qrToken, pickupId = null) {
  assertSupabaseConfigured();
  const { data, error } = await supabase.rpc('verify_qr_and_collect', {
    p_qr_token: qrToken,
    p_pickup_id: pickupId,
  });
  if (error) throw error;
  return data;
}

export async function confirmDelivery(pickupId, deliveryNotes = '') {
  assertSupabaseConfigured();
  const { data, error } = await supabase.rpc('confirm_delivery', {
    p_pickup_id: pickupId,
    p_delivery_notes: deliveryNotes || null,
  });
  if (error) throw error;
  return data;
}
