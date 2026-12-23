export function getAvailableQuantity(donation) {
  if (!donation) return 0;
  const total = Number(donation.quantity_total || 0);
  const reserved = Number(donation.quantity_reserved || 0);
  const collected = Number(donation.quantity_collected || 0);
  return Math.max(0, Number((total - reserved - collected).toFixed(2)));
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatTimeRemaining(deadlineIso) {
  if (!deadlineIso) {
    return { text: 'No deadline', isExpired: false, isUrgent: false, minutesLeft: null };
  }
  const diffMs = new Date(deadlineIso).getTime() - Date.now();
  if (Number.isNaN(diffMs)) {
    return { text: 'Invalid date', isExpired: true, isUrgent: false, minutesLeft: 0 };
  }
  if (diffMs <= 0) {
    return { text: 'Expired', isExpired: true, isUrgent: false, minutesLeft: 0 };
  }

  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const mins = totalMinutes % 60;

  let text = '';
  if (days > 0) text = `${days}d ${hours}h left`;
  else if (hours > 0) text = `${hours}h ${mins}m left`;
  else text = `${Math.max(1, mins)}m left`;

  return {
    text,
    isExpired: false,
    isUrgent: totalMinutes <= 120,
    minutesLeft: totalMinutes,
  };
}

/**
 * Haversine distance in kilometers between two lat/lng points.
 */
export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  if (
    lat1 == null ||
    lon1 == null ||
    lat2 == null ||
    lon2 == null ||
    Number.isNaN(Number(lat1)) ||
    Number.isNaN(Number(lon1)) ||
    Number.isNaN(Number(lat2)) ||
    Number.isNaN(Number(lon2))
  ) {
    return null;
  }

  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(Number(lat2) - Number(lat1));
  const dLon = toRad(Number(lon2) - Number(lon1));
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(Number(lat1))) *
      Math.cos(toRad(Number(lat2))) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

/**
 * Clearly separates measured collected quantity from estimated environmental savings.
 * Standard heuristic: ~0.45 kg per serving, ~2.5 kg CO2e prevented per kg of food rescued.
 */
export function estimateEnvironmentalImpact(collectedQuantity) {
  const qty = Number(collectedQuantity || 0);
  const estimatedKgRescued = Number((qty * 0.45).toFixed(1));
  const estimatedCo2SavedKg = Number((estimatedKgRescued * 2.5).toFixed(1));
  return {
    measuredUnitsCollected: qty,
    estimatedKgRescued,
    estimatedCo2SavedKg,
  };
}

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function validateImageFile(file) {
  if (!file) return { valid: false, error: 'Please select an image file.' };
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return { valid: false, error: 'Only JPEG, PNG, and WebP images are allowed.' };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { valid: false, error: 'Image size must be 5 MB or less.' };
  }
  return { valid: true, error: null };
}

export function toLocalDateTimeInput(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
