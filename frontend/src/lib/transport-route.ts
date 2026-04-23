import { buildGoogleMapsDirectionsUrl } from './google-maps';
import type { RideRequestResponse, RouteOfferResponse } from '../types/api';

type RoutePoint = {
  latitude: number;
  longitude: number;
};

type RouteStop = RoutePoint & {
  id?: number | null;
  name: string;
};

function projectPointOntoSegment(point: RoutePoint, start: RoutePoint, end: RoutePoint) {
  const latScale = 111;
  const lngScale = 111 * Math.cos(((point.latitude + start.latitude + end.latitude) / 3) * Math.PI / 180);
  const px = point.longitude * lngScale;
  const py = point.latitude * latScale;
  const sx = start.longitude * lngScale;
  const sy = start.latitude * latScale;
  const ex = end.longitude * lngScale;
  const ey = end.latitude * latScale;
  const segmentLengthSquared = (ex - sx) ** 2 + (ey - sy) ** 2;

  if (segmentLengthSquared === 0) {
    return {
      distanceKm: Math.hypot(px - sx, py - sy),
      ratio: 0,
    };
  }

  const ratio = Math.max(0, Math.min(1, ((px - sx) * (ex - sx) + (py - sy) * (ey - sy)) / segmentLengthSquared));
  const closestX = sx + (ex - sx) * ratio;
  const closestY = sy + (ey - sy) * ratio;

  return {
    distanceKm: Math.hypot(px - closestX, py - closestY),
    ratio,
  };
}

function kmDistance(a: RoutePoint, b: RoutePoint) {
  const latKm = (a.latitude - b.latitude) * 111;
  const lngKm = (a.longitude - b.longitude) * (111 * Math.cos(((a.latitude + b.latitude) / 2) * Math.PI / 180));
  return Math.hypot(latKm, lngKm);
}

function routeStopKey(stop: RouteStop) {
  return `${stop.id ?? stop.name}:${stop.latitude.toFixed(6)}:${stop.longitude.toFixed(6)}`;
}

export function getRoutePath(route: RouteOfferResponse): Array<[number, number]> {
  if (route.routePath?.length) {
    return route.routePath.map((point) => [point.latitude, point.longitude]);
  }

  return [
    [route.originLatitude, route.originLongitude],
    [route.destinationLatitude, route.destinationLongitude],
  ];
}

export function routePointProgress(point: RoutePoint, path: Array<[number, number]>) {
  if (path.length === 0) {
    return Number.POSITIVE_INFINITY;
  }

  if (path.length === 1) {
    return kmDistance(point, {
      latitude: path[0][0],
      longitude: path[0][1],
    });
  }

  let traversedKm = 0;
  let bestProgress = Number.POSITIVE_INFINITY;
  let bestDistanceKm = Number.POSITIVE_INFINITY;

  for (let index = 0; index < path.length - 1; index += 1) {
    const start = { latitude: path[index][0], longitude: path[index][1] };
    const end = { latitude: path[index + 1][0], longitude: path[index + 1][1] };
    const projection = projectPointOntoSegment(point, start, end);
    const segmentLengthKm = kmDistance(start, end);
    const progressKm = traversedKm + segmentLengthKm * projection.ratio;

    if (projection.distanceKm < bestDistanceKm) {
      bestDistanceKm = projection.distanceKm;
      bestProgress = progressKm;
    }

    traversedKm += segmentLengthKm;
  }

  return bestProgress;
}

export function buildDriverNavigationStops(route: RouteOfferResponse, rideRequests: RideRequestResponse[]) {
  const routePath = getRoutePath(route);
  const orderedStops = [
    {
      id: route.originStopId,
      name: route.originStopName,
      latitude: route.originLatitude,
      longitude: route.originLongitude,
    },
    ...rideRequests.flatMap((request) => [
      {
        id: request.originStopId,
        name: request.originStopName,
        latitude: request.originLatitude,
        longitude: request.originLongitude,
      },
      {
        id: request.destinationStopId,
        name: request.destinationStopName,
        latitude: request.destinationLatitude,
        longitude: request.destinationLongitude,
      },
    ]),
    {
      id: route.destinationStopId,
      name: route.destinationStopName,
      latitude: route.destinationLatitude,
      longitude: route.destinationLongitude,
    },
  ]
    .filter((stop) => Number.isFinite(stop.latitude) && Number.isFinite(stop.longitude))
    .sort(
      (left, right) =>
        routePointProgress(left, routePath) - routePointProgress(right, routePath),
    );

  const uniqueStops: RouteStop[] = [];
  const seenKeys = new Set<string>();

  orderedStops.forEach((stop) => {
    const key = routeStopKey(stop);
    if (seenKeys.has(key)) {
      return;
    }

    uniqueStops.push(stop);
    seenKeys.add(key);
  });

  return uniqueStops;
}

export function buildDriverNavigationUrl(route: RouteOfferResponse, rideRequests: RideRequestResponse[]) {
  const approvedRequests = rideRequests.filter((request) => request.status === 'APPROVED');
  const orderedStops = buildDriverNavigationStops(route, approvedRequests);

  if (orderedStops.length === 0) {
    return buildGoogleMapsDirectionsUrl({
      destination: {
        latitude: route.destinationLatitude,
        longitude: route.destinationLongitude,
      },
    });
  }

  if (orderedStops.length === 1) {
    return buildGoogleMapsDirectionsUrl({
      destination: {
        latitude: orderedStops[0].latitude,
        longitude: orderedStops[0].longitude,
      },
    });
  }

  const origin = orderedStops[0];
  const destination = orderedStops[orderedStops.length - 1];
  const waypoints = orderedStops.slice(1, -1).map((stop) => ({
    latitude: stop.latitude,
    longitude: stop.longitude,
  }));

  return buildGoogleMapsDirectionsUrl({
    origin: {
      latitude: origin.latitude,
      longitude: origin.longitude,
    },
    destination: {
      latitude: destination.latitude,
      longitude: destination.longitude,
    },
    waypoints,
  });
}
