import type { MatchRejectionCode, MatchWarningCode, RouteMatchResponse } from '../types/api';

const CO2_GRAMS_PER_KM_SOLO_CAR = 170;

export function estimatedCo2SavingsKg(distanceMeters: number | null | undefined): number {
  if (!distanceMeters || distanceMeters <= 0) return 0;
  const km = distanceMeters / 1_000;
  const grams = km * CO2_GRAMS_PER_KM_SOLO_CAR;
  return Math.round((grams / 1_000) * 10) / 10;
}

export function formatWalkMeters(meters: number | null | undefined): string {
  if (meters == null) return '—';
  if (meters < 1_000) return `${meters} m`;
  return `${(meters / 1_000).toFixed(1)} km`;
}

export function formatDepartureTime(iso: string | null | undefined): string {
  if (!iso) return '';
  try {
    const date = new Date(iso);
    return date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const rejectionMessage: Record<MatchRejectionCode, string> = {
  NO_SEATS: 'Boş koltuk kalmadı.',
  ROUTE_ORDER_MISMATCH: 'Yön ters — biniş, iniş noktanızdan sonra geliyor.',
  PICKUP_TOO_FAR: 'Biniş için yürüme mesafesi çok uzun.',
  DESTINATION_TOO_FAR: 'İniş için yürüme mesafesi çok uzun.',
  ROUTE_GEOMETRY_MISSING: 'Sürücünün rota bilgisi henüz hazır değil.',
};

export const warningMessage: Record<MatchWarningCode, string> = {
  LONG_PICKUP_WALK: 'Biniş için uzun yürüyüş gerekir.',
  LONG_DESTINATION_WALK: 'İniş için uzun yürüyüş gerekir.',
};

export function describeRejection(code: string | null | undefined): string | null {
  if (!code) return null;
  return rejectionMessage[code as MatchRejectionCode] ?? `Rota uygun değil (${code}).`;
}

export function describeWarning(code: string): string {
  return warningMessage[code as MatchWarningCode] ?? code;
}

export function googleMapsNavigationUrl(match: RouteMatchResponse): string {
  const params = new URLSearchParams();
  params.set('api', '1');
  params.set('travelmode', 'driving');
  params.set('dir_action', 'navigate');
  params.set('origin', `${match.routeOriginLatitude},${match.routeOriginLongitude}`);
  params.set('destination', `${match.routeDestinationLatitude},${match.routeDestinationLongitude}`);

  const waypoints: string[] = [];
  if (match.pickupLatitude != null && match.pickupLongitude != null) {
    waypoints.push(`${match.pickupLatitude},${match.pickupLongitude}`);
  }
  if (match.dropoffLatitude != null && match.dropoffLongitude != null) {
    waypoints.push(`${match.dropoffLatitude},${match.dropoffLongitude}`);
  }
  if (waypoints.length > 0) {
    params.set('waypoints', waypoints.join('|'));
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function navigationUrlForCoordinates(
  origin: { latitude: number; longitude: number },
  destination: { latitude: number; longitude: number },
  waypoints: Array<{ latitude: number; longitude: number }> = [],
): string {
  const params = new URLSearchParams();
  params.set('api', '1');
  params.set('travelmode', 'driving');
  params.set('dir_action', 'navigate');
  params.set('origin', `${origin.latitude},${origin.longitude}`);
  params.set('destination', `${destination.latitude},${destination.longitude}`);
  if (waypoints.length > 0) {
    params.set('waypoints', waypoints.map((w) => `${w.latitude},${w.longitude}`).join('|'));
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
