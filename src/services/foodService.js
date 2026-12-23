import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { validateImageFile } from '../lib/formatters';

export async function fetchCategories() {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('food_categories')
    .select('*')
    .order('category_name');
  if (error) throw error;
  return data || [];
}

export async function fetchAvailableDonations({ search = '', categoryId = '', includeAllActive = false } = {}) {
  if (!isSupabaseConfigured) return [];

  let query = supabase
    .from('donations')
    .select(`
      *,
      category:food_categories(id, category_name, icon),
      donor:public_donor_profiles!donations_donor_id_fkey(id, full_name, organization_name, verification_status)
    `)
    .gt('safe_pickup_deadline', new Date().toISOString())
    .order('created_at', { ascending: false });

  if (includeAllActive) {
    query = query.in('status', ['Available', 'Partially Reserved', 'Fully Reserved']);
  } else {
    query = query.in('status', ['Available', 'Partially Reserved']);
  }

  if (categoryId) {
    query = query.eq('category_id', categoryId);
  }

  if (search.trim()) {
    query = query.ilike('food_name', `%${search.trim()}%`);
  }

  const { data, error } = await query;
  if (error) {
    // Fallback query without view foreign key join if PostgREST relation hint differs
    const fallback = await supabase
      .from('donations')
      .select('*, category:food_categories(id, category_name, icon)')
      .in('status', ['Available', 'Partially Reserved'])
      .gt('safe_pickup_deadline', new Date().toISOString())
      .order('created_at', { ascending: false });
    if (fallback.error) throw fallback.error;
    return fallback.data || [];
  }
  return data || [];
}

export async function fetchDonorDonations(donorId) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('donations')
    .select('*, category:food_categories(id, category_name, icon)')
    .eq('donor_id', donorId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function fetchDonationById(donationId) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('donations')
    .select('*, category:food_categories(id, category_name, icon)')
    .eq('id', donationId)
    .single();
  if (error) throw error;

  // Fetch safe donor summary
  const { data: donorSummary } = await supabase
    .from('public_donor_profiles')
    .select('*')
    .eq('id', data.donor_id)
    .maybeSingle();

  return { ...data, donor: donorSummary || null };
}

export async function uploadDonationImage(file, userId) {
  assertSupabaseConfigured();
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('donation-images')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });

  if (uploadError) throw uploadError;

  const { data: urlData } = supabase.storage
    .from('donation-images')
    .getPublicUrl(filePath);

  return urlData.publicUrl;
}

export async function createDonation(payload) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('donations')
    .insert(payload)
    .select('*, category:food_categories(id, category_name)')
    .single();
  if (error) throw error;
  return data;
}

export async function updateDonation(donationId, payload) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('donations')
    .update(payload)
    .eq('id', donationId)
    .select('*, category:food_categories(id, category_name)')
    .single();
  if (error) throw error;
  return data;
}

export async function deleteDonation(donationId) {
  assertSupabaseConfigured();
  const { error } = await supabase.from('donations').delete().eq('id', donationId);
  if (error) throw error;
}

export async function analyzeFoodImageWithAI(file) {
  assertSupabaseConfigured();
  const validation = validateImageFile(file);
  if (!validation.valid) throw new Error(validation.error);

  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      resolve(result.split(',')[1] || '');
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

  const { data, error } = await supabase.functions.invoke('analyze-food-image', {
    body: { imageBase64: base64, mimeType: file.type },
  });

  if (error) {
    throw new Error(error.message || 'AI image analysis service is unavailable');
  }
  if (data?.error) {
    throw new Error(data.error);
  }
  return data;
}

export async function triggerExpiryCheck() {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase.rpc('expire_overdue_donations');
  if (error) return null;
  return data;
}

export async function fetchPlatformAnalytics() {
  if (!isSupabaseConfigured) {
    return {
      total_donations: 0,
      completed_donations: 0,
      total_quantity: 0,
      collected_quantity: 0,
      active_volunteers: 0,
      total_donors: 0,
      total_receivers: 0,
      completed_pickups: 0,
      category_distribution: [],
      monthly_trends: [],
    };
  }
  const { data, error } = await supabase.rpc('get_platform_analytics');
  if (error) throw error;
  return data;
}

export async function submitComplaint({ userId, donationId, description }) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('complaints')
    .insert({
      user_id: userId,
      donation_id: donationId || null,
      description,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function submitContactMessage({ name, email, subject, message }) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('contact_messages')
    .insert({ name, email, subject, message })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function fetchUserReviews(userId) {
  if (!isSupabaseConfigured || !userId) return [];
  const { data, error } = await supabase
    .from('reviews')
    .select('*')
    .eq('reviewed_user_id', userId)
    .order('created_at', { ascending: false });
  if (error) return [];
  return data || [];
}

export async function createReview({ reviewerId, reviewedUserId, rating, comment }) {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('reviews')
    .insert({
      reviewer_id: reviewerId,
      reviewed_user_id: reviewedUserId,
      rating,
      comment,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}
