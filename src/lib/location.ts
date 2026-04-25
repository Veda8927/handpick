/**
 * Calculate distance between two points using the Haversine formula.
 * Returns distance in miles.
 */
export function calculateDistanceMiles(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 3959; // Earth's radius in miles
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Check if a customer address is within a provider's home visit radius.
 * Uses a simple geocoding approach with the provider's stored lat/lng.
 *
 * In the pilot, we do a basic check: if the provider has a radius set,
 * we compare against it. Without real geocoding of the customer address,
 * we return true (allow) and let the provider handle distance confirmation.
 *
 * Full geocoding (Mapbox) is Phase 2.
 */
export function isWithinRadius(
  providerLat: number | null,
  providerLng: number | null,
  customerLat: number | null,
  customerLng: number | null,
  radiusMiles: number | null
): { within: boolean; distance: number | null } {
  if (!radiusMiles) return { within: true, distance: null };

  if (
    providerLat == null ||
    providerLng == null ||
    customerLat == null ||
    customerLng == null
  ) {
    // Can't calculate - allow and let provider confirm
    return { within: true, distance: null };
  }

  const distance = calculateDistanceMiles(
    providerLat,
    providerLng,
    customerLat,
    customerLng
  );

  return {
    within: distance <= radiusMiles,
    distance: Math.round(distance * 10) / 10,
  };
}
