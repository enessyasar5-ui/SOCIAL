import axios from 'axios';
import type {
  RouteDraftPayload,
  RouteOfferResponse,
  RoutePreviewAlternative,
  RoutePreviewPoint,
  RoutePreviewResponse,
  VirtualStopResponse,
} from '../types/api';

type StopLike = Pick<VirtualStopResponse, 'id' | 'name' | 'latitude' | 'longitude' | 'companyName'>;
type RoutePreviewLike = Pick<
  RoutePreviewResponse,
  | 'routeDistanceMeters'
  | 'routeDurationSeconds'
  | 'routingProvider'
  | 'routePath'
  | 'polyline'
  | 'estimatedDistanceKm'
  | 'estimatedDurationMinutes'
>;

function kmDistance(origin: StopLike, destination: StopLike) {
  const latKm = (origin.latitude - destination.latitude) * 111;
  const lngKm =
    (origin.longitude - destination.longitude)
    * (111 * Math.cos(((origin.latitude + destination.latitude) / 2) * Math.PI / 180));

  return Math.hypot(latKm, lngKm);
}

function normalizeDepartureTime(value: string) {
  return value.length === 16 ? `${value}:00` : value;
}

function metersToKm(value: number) {
  return Number((value / 1000).toFixed(1));
}

function secondsToMinutes(value: number) {
  return Math.max(1, Math.round(value / 60));
}

function resolvePreviewPath(preview?: Pick<RoutePreviewLike, 'routePath' | 'polyline'> | null) {
  if (preview?.routePath?.length) {
    return preview.routePath;
  }

  if (preview?.polyline?.length) {
    return preview.polyline;
  }

  return undefined;
}

function normalizePreviewAlternative(
  alternative: RoutePreviewAlternative,
  fallback: RoutePreviewResponse,
  index: number,
): RoutePreviewAlternative {
  const routePath = resolvePreviewPath(alternative) ?? fallback.polyline;
  const routeDistanceMeters =
    alternative.routeDistanceMeters
    ?? (typeof alternative.estimatedDistanceKm === 'number' ? Math.round(alternative.estimatedDistanceKm * 1000) : undefined)
    ?? fallback.routeDistanceMeters;
  const routeDurationSeconds =
    alternative.routeDurationSeconds
    ?? (typeof alternative.estimatedDurationMinutes === 'number' ? alternative.estimatedDurationMinutes * 60 : undefined)
    ?? fallback.routeDurationSeconds;

  return {
    ...alternative,
    id: alternative.id ?? `preview-option-${index + 1}`,
    label: alternative.label ?? `Alternatif ${index + 1}`,
    routeDistanceMeters,
    routeDurationSeconds,
    routingProvider: alternative.routingProvider ?? fallback.routingProvider,
    routePath,
    polyline: routePath,
    estimatedDistanceKm:
      alternative.estimatedDistanceKm
      ?? (typeof routeDistanceMeters === 'number' ? metersToKm(routeDistanceMeters) : fallback.estimatedDistanceKm),
    estimatedDurationMinutes:
      alternative.estimatedDurationMinutes
      ?? (typeof routeDurationSeconds === 'number'
        ? secondsToMinutes(routeDurationSeconds)
        : fallback.estimatedDurationMinutes),
    recommended: alternative.recommended ?? index === 0,
  };
}

function buildCurvedPolyline(origin: StopLike, destination: StopLike) {
  const midLatitude = (origin.latitude + destination.latitude) / 2;
  const midLongitude = (origin.longitude + destination.longitude) / 2;
  const controlPoint = {
    latitude: midLatitude + (destination.longitude - origin.longitude) * 0.18,
    longitude: midLongitude - (destination.latitude - origin.latitude) * 0.12,
  };

  return Array.from({ length: 7 }, (_, index) => {
    const progress = index / 6;
    const inverse = 1 - progress;

    return {
      latitude:
        inverse * inverse * origin.latitude
        + 2 * inverse * progress * controlPoint.latitude
        + progress * progress * destination.latitude,
      longitude:
        inverse * inverse * origin.longitude
        + 2 * inverse * progress * controlPoint.longitude
        + progress * progress * destination.longitude,
    } satisfies RoutePreviewPoint;
  });
}

export function buildLocalRoutePreview(
  payload: RouteDraftPayload,
  origin: StopLike,
  destination: StopLike,
): RoutePreviewResponse {
  const distanceKm = kmDistance(origin, destination);

  return {
    context: payload.context,
    departureTime: normalizeDepartureTime(payload.departureTime),
    availableSeats: payload.availableSeats,
    companyOnly: payload.companyOnly,
    originStopId: origin.id,
    originStopName: origin.name,
    originLatitude: origin.latitude,
    originLongitude: origin.longitude,
    destinationStopId: destination.id,
    destinationStopName: destination.name,
    destinationLatitude: destination.latitude,
    destinationLongitude: destination.longitude,
    routingProvider: 'LOCAL_DEMO',
    estimatedDistanceKm: Number(distanceKm.toFixed(1)),
    estimatedDurationMinutes: Math.max(8, Math.round((distanceKm / 28) * 60)),
    polyline: buildCurvedPolyline(origin, destination),
  };
}

export function resolveRoutePreview(
  preview: RoutePreviewResponse | null | undefined,
  payload: RouteDraftPayload,
  origin: StopLike,
  destination: StopLike,
): RoutePreviewResponse {
  const fallback = buildLocalRoutePreview(payload, origin, destination);

  const primaryPath = resolvePreviewPath(preview) ?? fallback.polyline;
  const normalizedPreview = {
    ...fallback,
    ...preview,
    departureTime: preview?.departureTime ?? fallback.departureTime,
    availableSeats: preview?.availableSeats ?? fallback.availableSeats,
    companyOnly: preview?.companyOnly ?? fallback.companyOnly,
    originStopId: preview?.originStopId ?? fallback.originStopId,
    originStopName: preview?.originStopName ?? fallback.originStopName,
    originLatitude: preview?.originLatitude ?? fallback.originLatitude,
    originLongitude: preview?.originLongitude ?? fallback.originLongitude,
    destinationStopId: preview?.destinationStopId ?? fallback.destinationStopId,
    destinationStopName: preview?.destinationStopName ?? fallback.destinationStopName,
    destinationLatitude: preview?.destinationLatitude ?? fallback.destinationLatitude,
    destinationLongitude: preview?.destinationLongitude ?? fallback.destinationLongitude,
    routeDistanceMeters:
      preview?.routeDistanceMeters
      ?? (typeof preview?.estimatedDistanceKm === 'number' ? Math.round(preview.estimatedDistanceKm * 1000) : fallback.routeDistanceMeters),
    routeDurationSeconds:
      preview?.routeDurationSeconds
      ?? (typeof preview?.estimatedDurationMinutes === 'number'
        ? preview.estimatedDurationMinutes * 60
        : fallback.routeDurationSeconds),
    routingProvider: preview?.routingProvider ?? fallback.routingProvider,
    routePath: primaryPath,
    estimatedDistanceKm:
      preview?.estimatedDistanceKm
      ?? (typeof preview?.routeDistanceMeters === 'number' ? metersToKm(preview.routeDistanceMeters) : fallback.estimatedDistanceKm),
    estimatedDurationMinutes:
      preview?.estimatedDurationMinutes
      ?? (typeof preview?.routeDurationSeconds === 'number'
        ? secondsToMinutes(preview.routeDurationSeconds)
        : fallback.estimatedDurationMinutes),
    polyline:
      preview?.polyline?.length
      ? preview.polyline
      : preview?.routePath?.length
        ? preview.routePath
        : fallback.polyline,
  };

  const rawAlternatives = preview?.alternatives ?? preview?.routeAlternatives ?? [];
  const alternatives = [
    {
      id: 'preview-primary',
      label: 'Ana rota',
      routeDistanceMeters: normalizedPreview.routeDistanceMeters,
      routeDurationSeconds: normalizedPreview.routeDurationSeconds,
      routingProvider: normalizedPreview.routingProvider,
      routePath: normalizedPreview.routePath,
      polyline: normalizedPreview.polyline,
      estimatedDistanceKm: normalizedPreview.estimatedDistanceKm,
      estimatedDurationMinutes: normalizedPreview.estimatedDurationMinutes,
      recommended: true,
    } satisfies RoutePreviewAlternative,
    ...rawAlternatives.map((alternative, index) => normalizePreviewAlternative(alternative, fallback, index + 1)),
  ];

  return {
    ...normalizedPreview,
    alternatives,
  };
}

export function buildLocalRouteOffer(
  payload: RouteDraftPayload,
  origin: StopLike,
  destination: StopLike,
  driverName: string,
  driverId?: number,
  companyName?: string | null,
  previewOverride?: RoutePreviewLike | RoutePreviewAlternative | null,
): RouteOfferResponse {
  const basePreview = buildLocalRoutePreview(payload, origin, destination);
  const preview = previewOverride
    ? {
        ...basePreview,
        ...previewOverride,
        routePath: resolvePreviewPath(previewOverride) ?? basePreview.polyline,
        polyline: resolvePreviewPath(previewOverride) ?? basePreview.polyline,
      }
    : basePreview;

  return {
    id: Date.now(),
    context: payload.context,
    driverId,
    driverName,
    companyName: companyName ?? origin.companyName ?? destination.companyName ?? null,
    originStopId: origin.id ?? Date.now(),
    originStopName: origin.name,
    originLatitude: origin.latitude,
    originLongitude: origin.longitude,
    destinationStopId: destination.id ?? Date.now() + 1,
    destinationStopName: destination.name,
    destinationLatitude: destination.latitude,
    destinationLongitude: destination.longitude,
    departureTime: normalizeDepartureTime(payload.departureTime),
    availableSeats: payload.availableSeats,
    companyOnly: payload.companyOnly,
    routeDistanceMeters:
      preview.routeDistanceMeters
      ?? (typeof preview.estimatedDistanceKm === 'number' ? Math.round(preview.estimatedDistanceKm * 1000) : undefined),
    routeDurationSeconds:
      preview.routeDurationSeconds
      ?? (typeof preview.estimatedDurationMinutes === 'number' ? preview.estimatedDurationMinutes * 60 : undefined),
    routingProvider: preview.routingProvider ?? 'LOCAL_DEMO',
    routePath: preview.routePath ?? preview.polyline,
    notes:
      payload.notes
      ?? `${origin.name} - ${destination.name} ${payload.companyOnly ? 'servis' : 'paylasimli'} rotasi`,
  };
}

export function isTransportServiceUnavailable(error: unknown) {
  if (!axios.isAxiosError(error)) {
    return true;
  }

  if (!error.response) {
    return true;
  }

  return [403, 404, 405, 502, 503, 504].includes(error.response.status);
}

export function extractTransportErrorMessage(error: unknown, fallbackMessage: string) {
  if (!axios.isAxiosError(error)) {
    return fallbackMessage;
  }

  const payload = error.response?.data;
  if (typeof payload === 'string' && payload.trim().length > 0) {
    return payload;
  }

  if (payload && typeof payload === 'object' && 'message' in payload && typeof payload.message === 'string') {
    return payload.message;
  }

  return error.message || fallbackMessage;
}
