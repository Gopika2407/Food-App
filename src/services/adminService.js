import { assertSupabaseConfigured, supabase } from '../lib/supabaseClient';

export async function fetchAllProfiles() {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function adminUpdateUserStatus({ userId, verificationStatus = null, isSuspended = null }) {
  assertSupabaseConfigured();
  const { data, error } = await supabase.rpc('admin_update_user_status', {
    p_user_id: userId,
    p_verification_status: verificationStatus,
    p_is_suspended: isSuspended,
  });
  if (error) throw error;
  return data;
}

export async function fetchAllDonationsAdmin() {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('donations')
    .select(`
      *,
      category:food_categories(id, category_name),
      donor:profiles!donations_donor_id_fkey(id, full_name, organization_name, email, verification_status)
    `)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function adminRemoveDonation(donationId, reason) {
  assertSupabaseConfigured();
  const { data, error } = await supabase.rpc('admin_remove_donation', {
    p_donation_id: donationId,
    p_reason: reason || 'Removed by administrator',
  });
  if (error) throw error;
  return data;
}

export async function fetchAllRequestsAdmin() {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('requests')
    .select(`
      *,
      donation:donations(id, food_name, unit, status, donor_id),
      receiver:profiles!requests_receiver_id_fkey(id, full_name, organization_name, email)
    `)
    .order('requested_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function fetchAllPickupsAdmin() {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('pickups')
    .select(`
      *,
      volunteer:profiles!pickups_volunteer_id_fkey(id, full_name, email, phone),
      request:requests(
        id, approved_quantity, status,
        receiver:profiles!requests_receiver_id_fkey(id, full_name, organization_name),
        donation:donations(id, food_name, unit, pickup_address)
      )
    `)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function adminAssignVolunteer(pickupId, volunteerId) {
  assertSupabaseConfigured();
  const { data, error } = await supabase.rpc('admin_assign_volunteer', {
    p_pickup_id: pickupId,
    p_volunteer_id: volunteerId,
  });
  if (error) throw error;
  return data;
}

export async function fetchAllComplaintsAdmin() {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('complaints')
    .select(`
      *,
      reporter:profiles!complaints_user_id_fkey(id, full_name, email, role),
      donation:donations(id, food_name, status)
    `)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function updateComplaintAdmin(complaintId, { status, admin_notes }) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('complaints')
    .update({ status, admin_notes })
    .eq('id', complaintId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function fetchContactMessagesAdmin() {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}
