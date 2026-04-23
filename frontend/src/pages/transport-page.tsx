import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { TransportMap } from '../components/transport-map';
import {
  createRideRequest,
  createRoute,
  fetchRideRequests,
  fetchRoutes,
  fetchStops,
  previewRoute,
  updateRideRequestStatus,
} from '../lib/api';
import { buildGoogleMapsSearchUrl } from '../lib/google-maps';
import { buildDriverNavigationUrl, getRoutePath } from '../lib/transport-route';
import { extractTransportErrorMessage } from '../lib/transport-route-preview';
import { useAppStore } from '../store/app-store';
import type {
  AppMode,
  RideRequestCreatePayload,
  RideRequestResponse,
  RouteDraftPayload,
  RouteOfferResponse,
  RoutePreviewResponse,
  VirtualStopResponse,
} from '../types/api';

const userLocation = {
  name: 'Naldoken test konumu',
  latitude: 38.4766,
  longitude: 27.1768,
};

const seatOptions = [1, 2, 3, 4, 5, 6];

type Point = {
  latitude: number;
  longitude: number;
};

type RoutePlannerState = {
  originStopId: number | null;
  destinationStopId: number | null;
  departureTime: string;
  availableSeats: number;
};

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function createDefaultDepartureValue() {
  const date = new Date();
  date.setMinutes(date.getMinutes() + 20, 0, 0);

  const pad = (value: number) => String(value).padStart(2, '0');

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function normalizeLocalDateTimeValue(value: string) {
  return value.length === 16 ? `${value}:00` : value;
}

function routeContext(mode: AppMode) {
  return mode === 'corporate' ? 'COMPANY' : 'INDIVIDUAL';
}

function isSelectableStop(stop: VirtualStopResponse): stop is VirtualStopResponse & { id: number } {
  return typeof stop.id === 'number';
}

function routePoint(stop: Pick<VirtualStopResponse, 'latitude' | 'longitude'> | Point) {
  return {
    latitude: stop.latitude,
    longitude: stop.longitude,
  };
}

function buildRouteStop(stop: {
  id?: number | null;
  name: string;
  latitude: number;
  longitude: number;
  companyName?: string | null;
}): VirtualStopResponse {
  return {
    id: stop.id ?? undefined,
    name: stop.name,
    stopType: stop.companyName ? 'COMPANY' : 'PUBLIC',
    latitude: stop.latitude,
    longitude: stop.longitude,
    radiusMeters: 150,
    active: true,
    companyName: stop.companyName ?? undefined,
  };
}

function mergeStops(baseStops: VirtualStopResponse[], localStops: VirtualStopResponse[]) {
  const map = new Map<string, VirtualStopResponse>();

  [...baseStops, ...localStops].forEach((stop) => {
    const key = stop.id != null ? `id-${stop.id}` : `${stop.name}-${stop.latitude}-${stop.longitude}`;
    map.set(key, stop);
  });

  return Array.from(map.values());
}

function deriveStopsFromRoutes(routes: RouteOfferResponse[]) {
  const routeStops = routes.flatMap((route) => [
    {
      id: route.originStopId,
      name: route.originStopName,
      stopType: route.companyOnly ? 'COMPANY' : 'PUBLIC',
      latitude: route.originLatitude,
      longitude: route.originLongitude,
      radiusMeters: 150,
      active: true,
      companyName: route.companyName ?? undefined,
    } satisfies VirtualStopResponse,
    {
      id: route.destinationStopId,
      name: route.destinationStopName,
      stopType: route.companyOnly ? 'COMPANY' : 'PUBLIC',
      latitude: route.destinationLatitude,
      longitude: route.destinationLongitude,
      radiusMeters: 150,
      active: true,
      companyName: route.companyName ?? undefined,
    } satisfies VirtualStopResponse,
  ]);

  return mergeStops([], routeStops);
}

function formatDistanceLabel(route: {
  routeDistanceMeters?: number | null;
  estimatedDistanceKm?: number;
}) {
  if (typeof route.routeDistanceMeters === 'number') {
    const distanceKm = route.routeDistanceMeters / 1000;
    return `${distanceKm >= 10 ? distanceKm.toFixed(0) : distanceKm.toFixed(1)} km`;
  }

  if (typeof route.estimatedDistanceKm === 'number') {
    return `${route.estimatedDistanceKm.toFixed(1)} km`;
  }

  return null;
}

function formatDurationLabel(route: {
  routeDurationSeconds?: number | null;
  estimatedDurationMinutes?: number;
}) {
  if (typeof route.routeDurationSeconds === 'number') {
    return `${Math.max(1, Math.round(route.routeDurationSeconds / 60))} dk`;
  }

  if (typeof route.estimatedDurationMinutes === 'number') {
    return `${route.estimatedDurationMinutes} dk`;
  }

  return null;
}

function kmDistance(a: Point, b: Point) {
  const latKm = (a.latitude - b.latitude) * 111;
  const lngKm = (a.longitude - b.longitude) * (111 * Math.cos(((a.latitude + b.latitude) / 2) * Math.PI / 180));
  return Math.hypot(latKm, lngKm);
}

function pointToSegmentDistanceKm(point: Point, start: Point, end: Point) {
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
    return Math.hypot(px - sx, py - sy);
  }

  const ratio = Math.max(0, Math.min(1, ((px - sx) * (ex - sx) + (py - sy) * (ey - sy)) / segmentLengthSquared));
  const closestX = sx + (ex - sx) * ratio;
  const closestY = sy + (ey - sy) * ratio;

  return Math.hypot(px - closestX, py - closestY);
}

function distanceToPathKm(point: Point, path: Array<[number, number]>) {
  if (path.length === 0) {
    return Number.POSITIVE_INFINITY;
  }

  if (path.length === 1) {
    return kmDistance(point, { latitude: path[0][0], longitude: path[0][1] });
  }

  let minDistance = Number.POSITIVE_INFINITY;

  for (let index = 0; index < path.length - 1; index += 1) {
    const start = { latitude: path[index][0], longitude: path[index][1] };
    const end = { latitude: path[index + 1][0], longitude: path[index + 1][1] };
    minDistance = Math.min(minDistance, pointToSegmentDistanceKm(point, start, end));
  }

  return minDistance;
}

function walkingMinutes(distanceKm: number) {
  return Math.max(2, Math.round((distanceKm * 1000) / 80));
}

function routeMatchesCurrentDriver(route: RouteOfferResponse, profile: { id?: number; fullName?: string } | null) {
  if (!profile) {
    return false;
  }

  if (route.driverId != null && profile.id != null) {
    return route.driverId === profile.id;
  }

  return route.driverName === profile.fullName;
}

function routePassesNearPoint(route: RouteOfferResponse, point: Point, maxDistanceKm = 0.35) {
  return distanceToPathKm(point, getRoutePath(route)) <= maxDistanceKm;
}

function routeTimestamp(route: RouteOfferResponse) {
  return new Date(route.departureTime).getTime();
}

function dedupeLatestRoutes(routes: RouteOfferResponse[]) {
  const latestRoutes = new Map<string, RouteOfferResponse>();

  routes.forEach((route) => {
    const key = [
      route.driverId ?? route.driverName,
      route.context,
      route.originStopId,
      route.destinationStopId,
    ].join(':');
    const previous = latestRoutes.get(key);

    if (!previous || routeTimestamp(route) >= routeTimestamp(previous)) {
      latestRoutes.set(key, route);
    }
  });

  return Array.from(latestRoutes.values()).sort((left, right) => routeTimestamp(left) - routeTimestamp(right));
}

function selectDriverPublishedRoutes(
  routes: RouteOfferResponse[],
  homePoint: Point,
  commutePoint: Point | null,
) {
  if (routes.length <= 2) {
    return routes;
  }

  const sortedRoutes = [...routes].sort((left, right) => {
    const leftViaCommute = commutePoint ? routePassesNearPoint(left, commutePoint) : false;
    const rightViaCommute = commutePoint ? routePassesNearPoint(right, commutePoint) : false;

    if (leftViaCommute !== rightViaCommute) {
      return leftViaCommute ? -1 : 1;
    }

    return routeTimestamp(right) - routeTimestamp(left);
  });

  const picked = new Map<'outbound' | 'return', RouteOfferResponse>();

  sortedRoutes.forEach((route) => {
    if (picked.size === 2) {
      return;
    }

    const originDistance = kmDistance(homePoint, {
      latitude: route.originLatitude,
      longitude: route.originLongitude,
    });
    const destinationDistance = kmDistance(homePoint, {
      latitude: route.destinationLatitude,
      longitude: route.destinationLongitude,
    });
    const direction = destinationDistance >= originDistance ? 'outbound' : 'return';

    if (!picked.has(direction)) {
      picked.set(direction, route);
    }
  });

  if (picked.size < 2) {
    sortedRoutes.forEach((route) => {
      if (picked.size === 2 || Array.from(picked.values()).some((entry) => entry.id === route.id)) {
        return;
      }

      const key = picked.has('outbound') ? 'return' : 'outbound';
      picked.set(key, route);
    });
  }

  return Array.from(picked.values()).sort((left, right) => routeTimestamp(left) - routeTimestamp(right));
}

function previewBadgeTone(mode: AppMode) {
  return mode === 'corporate'
    ? 'border border-[var(--corp-accent)]/35 bg-[rgba(42,74,106,0.12)] text-[var(--baslik)]'
    : 'border border-[var(--kiremit)]/30 bg-[rgba(217,108,74,0.1)] text-[var(--baslik)]';
}

function requestStatusLabel(status: string) {
  switch (status) {
    case 'PENDING':
      return 'Bekliyor';
    case 'APPROVED':
      return 'Onaylandi';
    case 'REJECTED':
      return 'Reddedildi';
    case 'COMPLETED':
      return 'Tamamlandi';
    case 'CANCELLED':
      return 'Iptal edildi';
    default:
      return status;
  }
}

function requestStatusTone(status: string) {
  switch (status) {
    case 'APPROVED':
      return 'border-[var(--adacayi)] bg-[rgba(122,139,118,0.12)] text-[var(--adacayi)]';
    case 'REJECTED':
    case 'CANCELLED':
      return 'border-[var(--kiremit)] bg-[rgba(217,108,74,0.08)] text-[var(--kiremit)]';
    case 'COMPLETED':
      return 'border-[var(--corp-accent)] bg-[rgba(42,74,106,0.12)] text-[var(--corp-accent)]';
    default:
      return 'border-[var(--kenar)] bg-transparent text-[var(--baslik)]';
  }
}

function DriverRouteCard({
  route,
  pendingCount,
  approvedCount,
  active,
  googleUrl,
  onSelect,
}: {
  route: RouteOfferResponse;
  pendingCount: number;
  approvedCount: number;
  active: boolean;
  googleUrl: string;
  onSelect: () => void;
}) {
  return (
    <article
      className={`space-y-3 rounded-[16px] border p-4 ${
        active ? 'border-[var(--kiremit)]' : 'border-[var(--kenar)]'
      } bg-[var(--kart)]`}
      onClick={onSelect}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-[var(--baslik)]">
            {`${route.originStopName} -> ${route.destinationStopName}`}
          </h3>
          <p className="text-sm text-[var(--altmetin)]">
            {formatTime(route.departureTime)} / {[formatDurationLabel(route), formatDistanceLabel(route)].filter(Boolean).join(' / ') || 'Rota hazir'}
          </p>
        </div>
        <span className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${active ? 'border-[var(--kiremit)] text-[var(--kiremit)]' : 'border-[var(--kenar)] text-[var(--baslik)]'}`}>
          {active ? 'Secili rota' : 'Rota'}
        </span>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        <span className="rounded-full border border-[var(--kenar)] px-3 py-1 text-[var(--baslik)]">{route.availableSeats} koltuk</span>
        <span className="rounded-full border border-[var(--kenar)] px-3 py-1 text-[var(--baslik)]">{pendingCount} bekleyen talep</span>
        <span className="rounded-full border border-[var(--kenar)] px-3 py-1 text-[var(--baslik)]">{approvedCount} onayli durak</span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <a
          href={googleUrl}
          target="_blank"
          rel="noreferrer"
          className="flex h-[40px] items-center justify-center rounded-[12px] bg-[var(--kiremit)] px-3 text-sm font-semibold text-white"
          onClick={(event) => event.stopPropagation()}
        >
          Google Maps'te ac
        </a>
        <button
          type="button"
          className="h-[40px] rounded-[12px] border border-[var(--kenar)] px-3 text-sm font-semibold text-[var(--baslik)]"
          onClick={(event) => {
            event.stopPropagation();
            onSelect();
          }}
        >
          Detayi goster
        </button>
      </div>
    </article>
  );
}

function PassengerRouteCard({
  route,
  selectedPickupStop,
  request,
  onSelect,
  onRequest,
}: {
  route: RouteOfferResponse;
  selectedPickupStop: VirtualStopResponse;
  request: RideRequestResponse | null;
  onSelect: () => void;
  onRequest: () => void;
}) {
  const status = request?.status ?? null;
  const hasActiveRequest = status === 'PENDING' || status === 'APPROVED';
  const actionLabel = !status || hasActiveRequest
    ? status ? requestStatusLabel(status) : 'Talep gonder'
    : 'Yeniden talep gonder';

  return (
    <article
      className="space-y-3 rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] p-4"
      onClick={onSelect}
    >
      <div className="space-y-1">
        <h3 className="text-base font-semibold text-[var(--baslik)]">{route.driverName}</h3>
        <p className="text-sm text-[var(--altmetin)]">
          {`${route.originStopName} -> ${route.destinationStopName}`}
        </p>
        <p className="text-xs text-[var(--altmetin)]">
          {formatTime(route.departureTime)} / {[formatDurationLabel(route), formatDistanceLabel(route)].filter(Boolean).join(' / ') || 'Rota hazir'}
        </p>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        <span className="rounded-full border border-[var(--adacayi)] px-3 py-1 font-semibold text-[var(--adacayi)]">
          {selectedPickupStop.name} uzerinden geciyor
        </span>
        <span className="rounded-full border border-[var(--kenar)] px-3 py-1 text-[var(--baslik)]">{route.availableSeats} koltuk</span>
        {status ? (
          <span className={`rounded-full border px-3 py-1 font-semibold ${requestStatusTone(status)}`}>
            {requestStatusLabel(status)}
          </span>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className={`h-[40px] rounded-[12px] px-3 text-sm font-semibold text-white ${
            hasActiveRequest ? 'bg-[var(--adacayi)]' : 'bg-[var(--kiremit)]'
          }`}
          onClick={(event) => {
            event.stopPropagation();
            onRequest();
          }}
          disabled={hasActiveRequest}
        >
          {actionLabel}
        </button>

        <a
          href={buildGoogleMapsSearchUrl(routePoint(selectedPickupStop), selectedPickupStop.name)}
          target="_blank"
          rel="noreferrer"
          className="flex h-[40px] items-center justify-center rounded-[12px] border border-[var(--kenar)] px-3 text-sm font-semibold text-[var(--baslik)]"
          onClick={(event) => event.stopPropagation()}
        >
          Duragi ac
        </a>
      </div>
    </article>
  );
}

export function TransportPage() {
  const queryClient = useQueryClient();
  const mode = useAppStore((state) => state.mode);
  const profile = useAppStore((state) => state.profile);
  const isApprovedDriver = profile?.driverStatus === 'APPROVED';
  const pendingRequestIdsRef = useRef<string>('');

  const [activeRouteId, setActiveRouteId] = useState<number | null>(null);
  const [selectedPickupStopId, setSelectedPickupStopId] = useState<number | null>(null);
  const [passengerMessage, setPassengerMessage] = useState<string | null>(null);
  const [passengerError, setPassengerError] = useState<string | null>(null);
  const [driverMessage, setDriverMessage] = useState<string | null>(null);
  const [driverError, setDriverError] = useState<string | null>(null);
  const [driverInboxNotice, setDriverInboxNotice] = useState<string | null>(null);
  const [driverDraft, setDriverDraft] = useState<RoutePlannerState>({
    originStopId: null,
    destinationStopId: null,
    departureTime: createDefaultDepartureValue(),
    availableSeats: 2,
  });
  const [driverPreviewData, setDriverPreviewData] = useState<RoutePreviewResponse | null>(null);
  const [selectedPreviewAlternativeId, setSelectedPreviewAlternativeId] = useState<string | null>(null);

  const routeFetchOptions = isApprovedDriver
    ? undefined
    : {
        nearLatitude: userLocation.latitude,
        nearLongitude: userLocation.longitude,
        radiusKm: 5,
      };

  const routesQuery = useQuery({
    queryKey: [
      'transport-routes',
      mode,
      profile?.id ?? 'guest',
      isApprovedDriver ? 'driver' : 'passenger',
      routeFetchOptions?.nearLatitude ?? 'all',
      routeFetchOptions?.nearLongitude ?? 'all',
      routeFetchOptions?.radiusKm ?? 'all',
    ],
    queryFn: () => fetchRoutes(mode, routeFetchOptions),
    retry: 1,
  });

  const stopsQuery = useQuery({
    queryKey: ['transport-stops', mode, profile?.id ?? 'guest'],
    queryFn: () => fetchStops(mode),
    retry: 1,
  });

  const rideRequestsQuery = useQuery({
    queryKey: ['transport-ride-requests', isApprovedDriver ? 'driver' : 'passenger', profile?.id ?? 'guest'],
    queryFn: () => fetchRideRequests(isApprovedDriver ? 'driver' : 'passenger'),
    enabled: Boolean(profile?.id),
    retry: 1,
    refetchInterval: isApprovedDriver ? 5000 : 10000,
  });

  const routePool = routesQuery.data ?? [];
  const routeDerivedStops = useMemo(() => deriveStopsFromRoutes(routePool), [routePool]);
  const persistedStops = useMemo(
    () => mergeStops(routeDerivedStops, stopsQuery.data ?? []),
    [routeDerivedStops, stopsQuery.data],
  );
  const plannerStops = useMemo(
    () => persistedStops.filter(isSelectableStop),
    [persistedStops],
  );
  const stopById = useMemo(
    () => new Map(plannerStops.map((stop) => [stop.id, stop])),
    [plannerStops],
  );
  const scopedRoutes = useMemo(
    () => (isApprovedDriver ? routePool.filter((route) => routeMatchesCurrentDriver(route, profile)) : routePool),
    [isApprovedDriver, profile, routePool],
  );

  const rideRequests = rideRequestsQuery.data ?? [];
  const rideRequestsByRouteId = useMemo(() => {
    const map = new Map<number, RideRequestResponse[]>();
    rideRequests.forEach((request) => {
      const current = map.get(request.routeOfferId) ?? [];
      current.push(request);
      map.set(request.routeOfferId, current);
    });
    return map;
  }, [rideRequests]);

  const passengerRequestsByRouteId = useMemo(() => {
    const map = new Map<number, RideRequestResponse>();
    rideRequests.forEach((request) => {
      const previous = map.get(request.routeOfferId);
      if (!previous || new Date(request.createdAt).getTime() > new Date(previous.createdAt).getTime()) {
        map.set(request.routeOfferId, request);
      }
    });
    return map;
  }, [rideRequests]);

  const passengerBoardingStops = useMemo(
    () => (
      isApprovedDriver
        ? []
        : plannerStops
          .map((stop) => ({
            ...stop,
            distanceKm: kmDistance(userLocation, routePoint(stop)),
          }))
          .filter((stop) => stop.distanceKm <= 3.8)
          .filter((stop) =>
            scopedRoutes.some((route) =>
              distanceToPathKm(routePoint(stop), getRoutePath(route)) <= 0.45,
            ))
          .sort((left, right) => left.distanceKm - right.distanceKm)
          .slice(0, 6)
    ),
    [isApprovedDriver, plannerStops, scopedRoutes],
  );

  useEffect(() => {
    if (isApprovedDriver) {
      setSelectedPickupStopId(null);
      return;
    }

    if (passengerBoardingStops.length === 0) {
      setSelectedPickupStopId(null);
      return;
    }

    setSelectedPickupStopId((current) => (
      current != null && passengerBoardingStops.some((stop) => stop.id === current)
        ? current
        : passengerBoardingStops[0].id
    ));
  }, [isApprovedDriver, passengerBoardingStops]);

  const selectedPickupStop = useMemo(
    () => passengerBoardingStops.find((stop) => stop.id === selectedPickupStopId) ?? null,
    [passengerBoardingStops, selectedPickupStopId],
  );

  const visibleRoutes = useMemo(() => {
    if (isApprovedDriver) {
      return scopedRoutes;
    }

    if (!selectedPickupStop) {
      return [];
    }

    return scopedRoutes.filter((route) =>
      distanceToPathKm(routePoint(selectedPickupStop), getRoutePath(route)) <= 0.45,
    );
  }, [isApprovedDriver, scopedRoutes, selectedPickupStop]);

  useEffect(() => {
    if (visibleRoutes.length === 0) {
      setActiveRouteId(null);
      return;
    }

    setActiveRouteId((current) => (
      current && visibleRoutes.some((route) => route.id === current)
        ? current
        : visibleRoutes[0].id
    ));
  }, [visibleRoutes]);

  const activeRoute = useMemo(
    () => visibleRoutes.find((route) => route.id === activeRouteId) ?? visibleRoutes[0] ?? null,
    [activeRouteId, visibleRoutes],
  );

  useEffect(() => {
    if (!isApprovedDriver || plannerStops.length < 2) {
      return;
    }

    const nearestStops = [...plannerStops].sort(
      (left, right) => kmDistance(userLocation, routePoint(left)) - kmDistance(userLocation, routePoint(right)),
    );

    setDriverDraft((current) => {
      const nextOriginId =
        current.originStopId != null && stopById.has(current.originStopId)
          ? current.originStopId
          : nearestStops[0].id;
      const nextDestinationId =
        current.destinationStopId != null
        && current.destinationStopId !== nextOriginId
        && stopById.has(current.destinationStopId)
          ? current.destinationStopId
          : nearestStops.find((stop) => stop.id !== nextOriginId)?.id ?? null;

      if (current.originStopId === nextOriginId && current.destinationStopId === nextDestinationId) {
        return current;
      }

      return {
        ...current,
        originStopId: nextOriginId,
        destinationStopId: nextDestinationId,
      };
    });
  }, [isApprovedDriver, plannerStops, stopById]);

  const selectedOriginStop = driverDraft.originStopId != null ? stopById.get(driverDraft.originStopId) ?? null : null;
  const selectedDestinationStop = driverDraft.destinationStopId != null ? stopById.get(driverDraft.destinationStopId) ?? null : null;

  const driverValidationError = useMemo(() => {
    if (!selectedOriginStop || !selectedDestinationStop) {
      return 'Baslangic ve varis duraklarini sec.';
    }

    if (selectedOriginStop.id === selectedDestinationStop.id) {
      return 'Baslangic ve varis ayni durak olamaz.';
    }

    return null;
  }, [selectedDestinationStop, selectedOriginStop]);

  const driverDraftPayload = useMemo<RouteDraftPayload | null>(() => {
    if (!selectedOriginStop || !selectedDestinationStop || selectedOriginStop.id === selectedDestinationStop.id) {
      return null;
    }

    return {
      context: routeContext(mode),
      departureTime: normalizeLocalDateTimeValue(driverDraft.departureTime),
      originStopId: selectedOriginStop.id,
      destinationStopId: selectedDestinationStop.id,
      availableSeats: driverDraft.availableSeats,
      companyOnly: mode === 'corporate',
      notes:
        mode === 'corporate'
          ? `${selectedOriginStop.name} - ${selectedDestinationStop.name} servis rotasi`
          : `${selectedOriginStop.name} - ${selectedDestinationStop.name} paylasimli rota`,
    };
  }, [driverDraft.availableSeats, driverDraft.departureTime, mode, selectedDestinationStop, selectedOriginStop]);

  function clearDriverPlannerState(keepMessage?: boolean) {
    setDriverError(null);
    setSelectedPreviewAlternativeId(null);
    if (!keepMessage) {
      setDriverMessage(null);
    }
    setDriverPreviewData(null);
  }

  function updateDriverDraft(nextState: Partial<RoutePlannerState>) {
    clearDriverPlannerState();
    setDriverDraft((current) => ({
      ...current,
      ...nextState,
    }));
  }

  const previewRouteMutation = useMutation({
    mutationFn: (payload: RouteDraftPayload) =>
      previewRoute({
        context: payload.context,
        originStopId: payload.originStopId,
        destinationStopId: payload.destinationStopId,
      }),
    onSuccess: (data) => {
      setDriverPreviewData(data);
      setSelectedPreviewAlternativeId(data.alternatives?.[0]?.id ?? null);
      setDriverMessage(
        data.alternatives && data.alternatives.length > 1
          ? 'Rota hazir. Alternatiflerden birini secip dogrudan Google Maps ile baslatabilirsin.'
          : 'Rota hazir.',
      );
      setDriverError(null);
    },
    onError: (error) => {
      setDriverPreviewData(null);
      setSelectedPreviewAlternativeId(null);
      setDriverMessage(null);
      setDriverError(extractTransportErrorMessage(error, 'Rota onizlemesi alinamadi.'));
    },
  });

  const previewAlternatives = useMemo(
    () => driverPreviewData?.alternatives ?? [],
    [driverPreviewData],
  );

  const selectedPreviewAlternative = useMemo(() => {
    if (previewAlternatives.length === 0) {
      return null;
    }

    if (selectedPreviewAlternativeId) {
      return previewAlternatives.find((alternative) => alternative.id === selectedPreviewAlternativeId) ?? previewAlternatives[0];
    }

    return previewAlternatives[0];
  }, [previewAlternatives, selectedPreviewAlternativeId]);

  const activePreview = useMemo<RoutePreviewResponse | null>(() => {
    if (!driverPreviewData) {
      return null;
    }

    if (!selectedPreviewAlternative) {
      return driverPreviewData;
    }

    const routePath = selectedPreviewAlternative.routePath ?? selectedPreviewAlternative.polyline;

    return {
      ...driverPreviewData,
      routeDistanceMeters: selectedPreviewAlternative.routeDistanceMeters ?? driverPreviewData.routeDistanceMeters,
      routeDurationSeconds: selectedPreviewAlternative.routeDurationSeconds ?? driverPreviewData.routeDurationSeconds,
      routingProvider: selectedPreviewAlternative.routingProvider ?? driverPreviewData.routingProvider,
      routePath: routePath ?? driverPreviewData.routePath,
      polyline: routePath ?? driverPreviewData.polyline,
      estimatedDistanceKm: selectedPreviewAlternative.estimatedDistanceKm ?? driverPreviewData.estimatedDistanceKm,
      estimatedDurationMinutes: selectedPreviewAlternative.estimatedDurationMinutes ?? driverPreviewData.estimatedDurationMinutes,
    };
  }, [driverPreviewData, selectedPreviewAlternative]);

  const selectedPreviewAlternativeIndex = useMemo(() => {
    if (!selectedPreviewAlternative) {
      return undefined;
    }

    const alternativeId = selectedPreviewAlternative.id ?? null;
    const index = previewAlternatives.findIndex((alternative, alternativeIndex) => (
      (alternative.id ?? `preview-option-${alternativeIndex + 1}`) === alternativeId
    ));
    return index >= 0 ? index : undefined;
  }, [previewAlternatives, selectedPreviewAlternative]);

  const createRouteMutation = useMutation({
    mutationFn: createRoute,
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ['transport-routes'] });
      setActiveRouteId(data.id);
      setDriverPreviewData(null);
      setSelectedPreviewAlternativeId(null);
      setDriverError(null);
      setDriverMessage(`${data.originStopName} -> ${data.destinationStopName} rotasi kaydedildi. Google Maps acildi.`);

      if (typeof window !== 'undefined') {
        window.open(buildDriverNavigationUrl(data, []), '_blank', 'noopener,noreferrer');
      }
    },
    onError: (error) => {
      setDriverMessage(null);
      setDriverError(extractTransportErrorMessage(error, 'Rota kaydi olusturulamadi.'));
    },
  });

  const rideRequestMutation = useMutation({
    mutationFn: createRideRequest,
    onSuccess: (data, payload: RideRequestCreatePayload) => {
      void queryClient.invalidateQueries({ queryKey: ['transport-ride-requests'] });
      setPassengerMessage(`${data.originStopName} duragindan ${data.driverName} surucusune talep gonderildi.`);
      setPassengerError(null);
      setActiveRouteId(payload.routeOfferId);
    },
    onError: (error) => {
      setPassengerMessage(null);
      setPassengerError(extractTransportErrorMessage(error, 'Talep gonderilemedi.'));
    },
  });

  const requestStatusMutation = useMutation({
    mutationFn: ({ rideRequestId, status }: { rideRequestId: number; status: string }) =>
      updateRideRequestStatus(rideRequestId, status),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ['transport-ride-requests'] });

      if (data.status === 'APPROVED') {
        const route = scopedRoutes.find((entry) => entry.id === data.routeOfferId);
        const existingRequests = rideRequestsByRouteId.get(data.routeOfferId) ?? [];
        const mergedRequests = [
          ...existingRequests.filter((entry) => entry.id !== data.id),
          data,
        ];

        if (route && typeof window !== 'undefined') {
          window.open(buildDriverNavigationUrl(route, mergedRequests), '_blank', 'noopener,noreferrer');
        }

        setDriverInboxNotice(`${data.passengerName} icin durak onaylandi. Google Maps guncellendi.`);
        setDriverMessage(null);
        return;
      }

      if (data.status === 'REJECTED') {
        setDriverInboxNotice(`${data.passengerName} talebi reddedildi.`);
        return;
      }

      if (data.status === 'COMPLETED') {
        setDriverInboxNotice(`${data.passengerName} yolculugu tamamlandi.`);
      }
    },
    onError: (error) => {
      setDriverInboxNotice(null);
      setDriverError(extractTransportErrorMessage(error, 'Talep guncellenemedi.'));
    },
  });

  useEffect(() => {
    if (!isApprovedDriver || !driverDraftPayload || createRouteMutation.isPending) {
      return;
    }

    const timer = window.setTimeout(() => {
      previewRouteMutation.mutate(driverDraftPayload);
    }, 250);

    return () => window.clearTimeout(timer);
  }, [createRouteMutation.isPending, driverDraftPayload, isApprovedDriver, previewRouteMutation]);

  useEffect(() => {
    if (!isApprovedDriver || rideRequestsQuery.isLoading) {
      return;
    }

    const pendingRequests = rideRequests
      .filter((request) => request.status === 'PENDING')
      .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime());

    const nextIds = pendingRequests.map((request) => String(request.id)).join(',');
    const previousIds = pendingRequestIdsRef.current;

    if (previousIds) {
      const previousIdSet = new Set(previousIds.split(',').filter(Boolean));
      const newestRequest = pendingRequests.find((request) => !previousIdSet.has(String(request.id)));

      if (newestRequest) {
        setDriverInboxNotice(`${newestRequest.passengerName} ${newestRequest.originStopName} duragindan yeni talep gonderdi.`);
      }
    }

    pendingRequestIdsRef.current = nextIds;
  }, [isApprovedDriver, rideRequests, rideRequestsQuery.isLoading]);

  const previewRoutePath = useMemo(
    () => (activePreview?.routePath ?? activePreview?.polyline ?? []).map((point) => [point.latitude, point.longitude] as [number, number]),
    [activePreview],
  );

  const previewRouteAlternatives = useMemo(
    () =>
      previewAlternatives
        .map((alternative, index) => ({
          id: alternative.id ?? `preview-option-${index + 1}`,
          label: alternative.label ?? `Alternatif ${index + 1}`,
          path: (alternative.routePath ?? alternative.polyline ?? []).map(
            (point) => [point.latitude, point.longitude] as [number, number],
          ),
          selected:
            (selectedPreviewAlternative?.id ?? previewAlternatives[0]?.id ?? null)
            === (alternative.id ?? `preview-option-${index + 1}`),
        }))
        .filter((alternative) => alternative.path.length > 1),
    [previewAlternatives, selectedPreviewAlternative],
  );

  const previewRouteStops = useMemo(() => {
    if (!activePreview) {
      return [];
    }

    const overlayStops: Array<{ id: string; name: string; latitude: number; longitude: number }> = [];

    if (activePreview.originLatitude != null && activePreview.originLongitude != null) {
      overlayStops.push({
        id: `preview-origin-${activePreview.originStopId ?? 'draft'}`,
        name: activePreview.originStopName ?? selectedOriginStop?.name ?? 'Baslangic',
        latitude: activePreview.originLatitude,
        longitude: activePreview.originLongitude,
      });
    }

    if (activePreview.destinationLatitude != null && activePreview.destinationLongitude != null) {
      overlayStops.push({
        id: `preview-destination-${activePreview.destinationStopId ?? 'draft'}`,
        name: activePreview.destinationStopName ?? selectedDestinationStop?.name ?? 'Varis',
        latitude: activePreview.destinationLatitude,
        longitude: activePreview.destinationLongitude,
      });
    }

    return overlayStops;
  }, [activePreview, selectedDestinationStop?.name, selectedOriginStop?.name]);

  const previewRouteLabel = activePreview
    ? `${activePreview.originStopName ?? selectedOriginStop?.name ?? 'Baslangic'} -> ${activePreview.destinationStopName ?? selectedDestinationStop?.name ?? 'Varis'}${selectedPreviewAlternative?.label ? ` / ${selectedPreviewAlternative.label}` : ''}`
    : null;

  const activeRouteRequests = useMemo(
    () => (activeRoute ? rideRequestsByRouteId.get(activeRoute.id) ?? [] : []),
    [activeRoute, rideRequestsByRouteId],
  );

  const pendingActiveRouteRequests = useMemo(
    () => activeRouteRequests.filter((request) => request.status === 'PENDING'),
    [activeRouteRequests],
  );

  const approvedActiveRouteRequests = useMemo(
    () => activeRouteRequests.filter((request) => request.status === 'APPROVED'),
    [activeRouteRequests],
  );

  const mapRoutes = useMemo(
    () => (activeRoute ? [activeRoute] : []),
    [activeRoute],
  );

  const mapStops = useMemo(() => {
    const stops: VirtualStopResponse[] = [];

    if (selectedPickupStop && !isApprovedDriver) {
      stops.push(selectedPickupStop);
    }

    if (activeRoute) {
      stops.push(buildRouteStop({
        id: activeRoute.originStopId,
        name: activeRoute.originStopName,
        latitude: activeRoute.originLatitude,
        longitude: activeRoute.originLongitude,
        companyName: activeRoute.companyName,
      }));
      stops.push(buildRouteStop({
        id: activeRoute.destinationStopId,
        name: activeRoute.destinationStopName,
        latitude: activeRoute.destinationLatitude,
        longitude: activeRoute.destinationLongitude,
        companyName: activeRoute.companyName,
      }));
    }

    if (isApprovedDriver) {
      activeRouteRequests
        .filter((request) => request.status === 'PENDING' || request.status === 'APPROVED')
        .forEach((request) => {
        stops.push(buildRouteStop({
          id: request.originStopId,
          name: request.originStopName,
          latitude: request.originLatitude,
          longitude: request.originLongitude,
        }));
        stops.push(buildRouteStop({
          id: request.destinationStopId,
          name: request.destinationStopName,
          latitude: request.destinationLatitude,
          longitude: request.destinationLongitude,
        }));
        });
    }

    return mergeStops([], stops);
  }, [activeRoute, activeRouteRequests, isApprovedDriver, selectedPickupStop]);

  const mapLabel = previewRouteAlternatives.length > 1
    ? `${previewRouteAlternatives.length} rota alternatifi`
    : previewRoutePath.length > 1
      ? 'Onizlenen rota'
      : activeRoute
        ? isApprovedDriver
          ? `${pendingActiveRouteRequests.length} bekleyen / ${approvedActiveRouteRequests.length} onayli durak`
          : `${selectedPickupStop?.name ?? 'Secili durak'} uzerinden gecen rota`
        : isApprovedDriver
          ? 'Yeni rota planla'
          : 'Once durak sec';

  const routeDataNote = routesQuery.isPending
    ? 'Canli rotalar yukleniyor.'
    : routesQuery.isError
      ? extractTransportErrorMessage(routesQuery.error, 'Canli rota verisi alinamadi.')
      : isApprovedDriver
        ? visibleRoutes.length > 0
          ? 'Sadece senin rotalarin listeleniyor.'
          : 'Henuz yayinladigin rota yok.'
        : selectedPickupStop
          ? visibleRoutes.length > 0
            ? 'Secili duraktan gecen suruculer listeleniyor.'
            : 'Secili duraktan gecen surucu bulunmadi.'
          : 'Once bir durak sec.';

  const stopDataNote = stopsQuery.isPending
    ? 'Duraklar yukleniyor.'
    : stopsQuery.isError
      ? extractTransportErrorMessage(stopsQuery.error, 'Durak verisi alinamadi.')
      : 'Duraklar hazir.';

  return (
    <div className="space-y-5">
      <section className="space-y-3">
        <div className="space-y-1">
          <h1 className="text-[24px] font-semibold text-[var(--baslik)]">Ulasim</h1>
          <p className="text-sm text-[var(--altmetin)]">
            {isApprovedDriver
              ? 'Rota olustur, Google Maps ile baslat, gelen talepleri onayla.'
              : 'Once yolunun uzerindeki duragi sec, sonra surucuye talep gonder.'}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(isApprovedDriver
            ? [
                { index: '01', title: 'Rota olustur' },
                { index: '02', title: 'Talebi onayla' },
                { index: '03', title: 'Google ile git' },
              ]
            : [
                { index: '01', title: 'Durak sec' },
                { index: '02', title: 'Surucu sec' },
                { index: '03', title: 'Talep gonder' },
              ]).map((item) => (
            <div
              key={item.title}
              className="rounded-[14px] border border-[var(--kenar)] bg-[var(--kart)] px-3 py-3"
            >
              <p className="text-[10px] text-[var(--altmetin)]">{item.index}</p>
              <p className="mt-1 text-sm font-semibold text-[var(--baslik)]">{item.title}</p>
            </div>
          ))}
        </div>

        <div className="rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] px-4 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-[16px] font-semibold text-[var(--baslik)]">
                {isApprovedDriver ? 'Surucu akisi' : 'Yolcu akisi'}
              </h2>
              <p className="text-sm text-[var(--altmetin)]">
                {isApprovedDriver
                  ? 'Diger suruculer gizli. Ekran sadece senin rota ve talep akisini gosterir.'
                  : 'Harita sadece secili durak ve secili rota uzerinde sade kalir.'}
              </p>
            </div>
            <span className="rounded-full border border-[var(--kenar)] px-3 py-1 text-[11px] text-[var(--baslik)]">
              {routeDataNote}
            </span>
          </div>
        </div>
      </section>

      {isApprovedDriver ? (
        <section className="space-y-4 rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] p-4">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[18px] font-semibold text-[var(--baslik)]">1. Yeni rota olustur</h2>
              <span className={`rounded-full px-3 py-1 text-[11px] font-semibold ${previewBadgeTone(mode)}`}>
                Onayli surucu
              </span>
            </div>
            <p className="text-sm text-[var(--altmetin)]">
              Rota kaydi backend'e yazilir. Olusunca Google Maps otomatik acilir.
            </p>
          </div>

          {plannerStops.length >= 2 ? (
            <>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="space-y-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--altmetin)]">Baslangic</span>
                  <select
                    value={driverDraft.originStopId ?? ''}
                    onChange={(event) => updateDriverDraft({ originStopId: Number(event.target.value) })}
                    className="h-[44px] w-full rounded-[12px] border border-[var(--kenar)] bg-transparent px-3 text-sm text-[var(--baslik)]"
                  >
                    {plannerStops.map((stop) => (
                      <option key={stop.id} value={stop.id}>
                        {stop.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--altmetin)]">Varis</span>
                  <select
                    value={driverDraft.destinationStopId ?? ''}
                    onChange={(event) => updateDriverDraft({ destinationStopId: Number(event.target.value) })}
                    className="h-[44px] w-full rounded-[12px] border border-[var(--kenar)] bg-transparent px-3 text-sm text-[var(--baslik)]"
                  >
                    {plannerStops.map((stop) => (
                      <option key={stop.id} value={stop.id}>
                        {stop.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--altmetin)]">Saat</span>
                  <input
                    type="datetime-local"
                    value={driverDraft.departureTime}
                    onChange={(event) => updateDriverDraft({ departureTime: event.target.value })}
                    className="h-[44px] w-full rounded-[12px] border border-[var(--kenar)] bg-transparent px-3 text-sm text-[var(--baslik)]"
                  />
                </label>

                <label className="space-y-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--altmetin)]">Koltuk</span>
                  <select
                    value={driverDraft.availableSeats}
                    onChange={(event) => updateDriverDraft({ availableSeats: Number(event.target.value) })}
                    className="h-[44px] w-full rounded-[12px] border border-[var(--kenar)] bg-transparent px-3 text-sm text-[var(--baslik)]"
                  >
                    {seatOptions.map((seatCount) => (
                      <option key={seatCount} value={seatCount}>
                        {seatCount} koltuk
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {driverValidationError ? (
                <div className="rounded-[14px] border border-[var(--kiremit)]/30 bg-[rgba(217,108,74,0.08)] px-4 py-3 text-sm text-[var(--baslik)]">
                  {driverValidationError}
                </div>
              ) : null}

              {activePreview ? (
                <div className="space-y-3 rounded-[16px] border border-[var(--kenar)] bg-black/5 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold text-[var(--baslik)]">Rota onizlemesi</h3>
                      <p className="text-xs text-[var(--altmetin)]">
                        {[formatDurationLabel(activePreview), formatDistanceLabel(activePreview)].filter(Boolean).join(' / ') || 'Sadece geometri hazir'}
                      </p>
                    </div>
                    {activePreview.routingProvider ? (
                      <span className={`rounded-full px-3 py-1 text-[11px] font-semibold ${previewBadgeTone(mode)}`}>
                        {activePreview.routingProvider}
                      </span>
                    ) : null}
                  </div>

                  {previewAlternatives.length > 1 ? (
                    <div className="grid gap-2">
                      {previewAlternatives.map((alternative, index) => {
                        const alternativeId = alternative.id ?? `preview-option-${index + 1}`;
                        const selected = (selectedPreviewAlternative?.id ?? previewAlternatives[0]?.id) === alternativeId;

                        return (
                          <button
                            key={alternativeId}
                            type="button"
                            className={`rounded-[14px] border px-4 py-3 text-left ${
                              selected
                                ? mode === 'corporate'
                                  ? 'border-[var(--corp-accent)] bg-[rgba(42,74,106,0.12)]'
                                  : 'border-[var(--kiremit)] bg-[rgba(217,108,74,0.08)]'
                                : 'border-[var(--kenar)] bg-black/5'
                            }`}
                            onClick={() => setSelectedPreviewAlternativeId(alternativeId)}
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="space-y-1">
                                <p className="text-sm font-semibold text-[var(--baslik)]">
                                  {alternative.label ?? `Alternatif ${index + 1}`}
                                </p>
                                <p className="text-xs text-[var(--altmetin)]">
                                  {[formatDurationLabel(alternative), formatDistanceLabel(alternative)].filter(Boolean).join(' / ') || 'Detay yok'}
                                </p>
                              </div>
                              <span className={`rounded-full px-3 py-1 text-[11px] font-semibold ${selected ? 'bg-[var(--kiremit)] text-white' : 'border border-[var(--kenar)] text-[var(--baslik)]'}`}>
                                {selected ? 'Secili' : 'Sec'}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {driverMessage ? (
                <div className="rounded-[14px] border border-[var(--adacayi)]/35 bg-[rgba(122,139,118,0.12)] px-4 py-3 text-sm text-[var(--baslik)]">
                  {driverMessage}
                </div>
              ) : null}

              {driverError ? (
                <div className="rounded-[14px] border border-[var(--kiremit)]/30 bg-[rgba(217,108,74,0.08)] px-4 py-3 text-sm text-[var(--baslik)]">
                  {driverError}
                </div>
              ) : null}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="h-[42px] rounded-[12px] border border-[var(--kenar)] px-3 text-sm font-semibold text-[var(--baslik)]"
                  onClick={() => {
                    if (!driverDraftPayload) {
                      setDriverError(driverValidationError ?? 'Rota onizlemesi icin secim yap.');
                      return;
                    }

                    previewRouteMutation.mutate(driverDraftPayload);
                  }}
                  disabled={!driverDraftPayload || previewRouteMutation.isPending || createRouteMutation.isPending}
                >
                  {previewRouteMutation.isPending ? 'Onizleniyor...' : 'Rota onizle'}
                </button>

                <button
                  type="button"
                  className="h-[42px] rounded-[12px] bg-[var(--kiremit)] px-3 text-sm font-semibold text-white"
                  onClick={() => {
                    if (!driverDraftPayload) {
                      setDriverError(driverValidationError ?? 'Rota olusturmak icin secim yap.');
                      return;
                    }

                    createRouteMutation.mutate({
                      ...driverDraftPayload,
                      selectedAlternativeIndex: selectedPreviewAlternativeIndex,
                    });
                  }}
                  disabled={!driverDraftPayload || previewRouteMutation.isPending || createRouteMutation.isPending}
                >
                  {createRouteMutation.isPending ? 'Kaydediliyor...' : 'Rotayi olustur'}
                </button>
              </div>
            </>
          ) : (
            <div className="rounded-[14px] border border-[var(--kenar)] px-4 py-3 text-sm text-[var(--altmetin)]">
              {stopsQuery.isPending
                ? 'Duraklar yukleniyor.'
                : 'Rota olusturmak icin en az iki aktif durak gerekiyor.'}
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-3 rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] p-4">
          <div className="space-y-1">
            <h2 className="text-[18px] font-semibold text-[var(--baslik)]">1. Yol ustundeki duragi sec</h2>
            <p className="text-sm text-[var(--altmetin)]">
              Test konumu Naldoken'de. Ilk adimda sana yakin ve secili rotalarin uzerindeki duraklardan birini seciyorsun.
            </p>
          </div>

          {passengerBoardingStops.length > 0 ? (
            <div className="grid gap-3 md:grid-cols-2">
              {passengerBoardingStops.map((stop, index) => {
                const selected = stop.id === selectedPickupStopId;

                return (
                  <article
                    key={stop.id}
                    className={`space-y-3 rounded-[16px] border p-4 ${
                      selected
                        ? 'border-[var(--kiremit)] bg-[rgba(217,108,74,0.08)]'
                        : 'border-[var(--kenar)] bg-[var(--kart)]'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <strong className="text-sm font-semibold text-[var(--baslik)]">{stop.name}</strong>
                        {index === 0 ? (
                          <span className="rounded-full border border-[var(--adacayi)] px-2 py-0.5 text-[10px] font-semibold text-[var(--adacayi)]">
                            En yakin
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs text-[var(--altmetin)]">
                        {walkingMinutes(stop.distanceKm)} dk yuru / {stop.stopType === 'COMPANY' ? 'Servis duragi' : 'Yolcu duragi'}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        className={`h-[38px] rounded-[12px] px-3 text-sm font-semibold ${
                          selected
                            ? 'bg-[var(--kiremit)] text-white'
                            : 'border border-[var(--kenar)] bg-transparent text-[var(--baslik)]'
                        }`}
                        onClick={() => {
                          setSelectedPickupStopId(stop.id);
                          setPassengerMessage(null);
                          setPassengerError(null);
                        }}
                      >
                        {selected ? 'Secili durak' : 'Bu duragi sec'}
                      </button>

                      <a
                        href={buildGoogleMapsSearchUrl(routePoint(stop), stop.name)}
                        target="_blank"
                        rel="noreferrer"
                        className="flex h-[38px] items-center justify-center rounded-[12px] border border-[var(--kenar)] px-3 text-sm font-semibold text-[var(--baslik)]"
                      >
                        Google Maps
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-[14px] border border-[var(--kenar)] px-4 py-3 text-sm text-[var(--altmetin)]">
              {stopDataNote}
            </div>
          )}
        </section>
      )}

      {isApprovedDriver && driverInboxNotice ? (
        <div className="rounded-[14px] border border-[var(--adacayi)]/40 bg-[var(--kart)] px-4 py-3 text-sm text-[var(--baslik)]">
          {driverInboxNotice}
        </div>
      ) : null}

      <TransportMap
        routes={mapRoutes}
        stops={mapStops}
        activeRouteId={activeRoute?.id ?? null}
        previewStops={[]}
        previewRoutePath={previewRoutePath}
        previewRouteAlternatives={previewRouteAlternatives}
        previewRouteStops={previewRouteStops}
        previewRouteLabel={previewRouteLabel}
        mode={mode}
        mapLabel={mapLabel}
        userLocation={userLocation}
      />

      {!isApprovedDriver && passengerMessage ? (
        <div className="rounded-[14px] border border-[var(--adacayi)]/40 bg-[var(--kart)] px-4 py-3 text-sm text-[var(--baslik)]">
          {passengerMessage}
        </div>
      ) : null}

      {!isApprovedDriver && passengerError ? (
        <div className="rounded-[14px] border border-[var(--kiremit)]/30 bg-[rgba(217,108,74,0.08)] px-4 py-3 text-sm text-[var(--baslik)]">
          {passengerError}
        </div>
      ) : null}

      {isApprovedDriver ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h2 className="text-[18px] font-semibold text-[var(--baslik)]">2. Gelen talepler</h2>
              <p className="text-xs text-[var(--altmetin)]">
                Talebi onaylayinca Google Maps guncel durak sirasi ile yeniden acilir.
              </p>
            </div>
            <span className="text-xs text-[var(--altmetin)]">{pendingActiveRouteRequests.length} bekleyen</span>
          </div>

          {activeRoute ? (
            pendingActiveRouteRequests.length > 0 ? (
              <div className="grid gap-3">
                {pendingActiveRouteRequests.map((request) => (
                  <article key={request.id} className="space-y-3 rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <h3 className="text-base font-semibold text-[var(--baslik)]">{request.passengerName}</h3>
                        <p className="text-sm text-[var(--altmetin)]">
                          {`${request.originStopName} -> ${request.destinationStopName}`}
                        </p>
                        <p className="text-xs text-[var(--altmetin)]">
                          {formatDateTime(request.createdAt)} / {request.requestedSeats} koltuk
                        </p>
                      </div>
                      <span className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${requestStatusTone(request.status)}`}>
                        {requestStatusLabel(request.status)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        className="h-[40px] rounded-[12px] bg-[var(--kiremit)] px-3 text-sm font-semibold text-white"
                        onClick={() => {
                          setActiveRouteId(request.routeOfferId);
                          requestStatusMutation.mutate({ rideRequestId: request.id, status: 'APPROVED' });
                        }}
                        disabled={requestStatusMutation.isPending}
                      >
                        Onayla ve Google Maps'i guncelle
                      </button>
                      <button
                        type="button"
                        className="h-[40px] rounded-[12px] border border-[var(--kenar)] px-3 text-sm font-semibold text-[var(--baslik)]"
                        onClick={() => requestStatusMutation.mutate({ rideRequestId: request.id, status: 'REJECTED' })}
                        disabled={requestStatusMutation.isPending}
                      >
                        Reddet
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] p-4 text-sm text-[var(--altmetin)]">
                Secili rota icin bekleyen talep yok.
              </div>
            )
          ) : (
            <div className="rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] p-4 text-sm text-[var(--altmetin)]">
              Once bir rota sec veya yeni rota olustur.
            </div>
          )}
        </section>
      ) : null}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="text-[18px] font-semibold text-[var(--baslik)]">
              {isApprovedDriver ? '3. Yayinladigin rotalar' : '2. Secili duraktan gecen suruculer'}
            </h2>
            <p className="text-xs text-[var(--altmetin)]">
              {isApprovedDriver
                ? "Sadece senin rotalarin var. Her rota kendi onayli duraklariyla Google Maps'e acilir."
                : 'Talep butonu secili durakla backend uzerinden islenir.'}
            </p>
          </div>
          <span className="text-xs text-[var(--altmetin)]">{visibleRoutes.length} rota</span>
        </div>

        {visibleRoutes.length > 0 ? (
          <div className="grid gap-3">
            {visibleRoutes.map((route) => {
              const active = route.id === activeRoute?.id;
              const routeRequests = rideRequestsByRouteId.get(route.id) ?? [];
              const pendingCount = routeRequests.filter((request) => request.status === 'PENDING').length;
              const approvedCount = routeRequests.filter((request) => request.status === 'APPROVED').length;

              if (isApprovedDriver) {
                return (
                  <DriverRouteCard
                    key={route.id}
                    route={route}
                    pendingCount={pendingCount}
                    approvedCount={approvedCount}
                    active={active}
                    googleUrl={buildDriverNavigationUrl(route, routeRequests)}
                    onSelect={() => {
                      setActiveRouteId(route.id);
                      setDriverError(null);
                    }}
                  />
                );
              }

              if (!selectedPickupStop) {
                return null;
              }

              return (
                <PassengerRouteCard
                  key={route.id}
                  route={route}
                  selectedPickupStop={selectedPickupStop}
                  request={passengerRequestsByRouteId.get(route.id) ?? null}
                  onSelect={() => {
                    setActiveRouteId(route.id);
                    setPassengerMessage(null);
                    setPassengerError(null);
                  }}
                  onRequest={() => {
                    rideRequestMutation.mutate({
                      routeOfferId: route.id,
                      requestedSeats: 1,
                      originStopId: selectedPickupStop.id,
                      destinationStopId: route.destinationStopId,
                    });
                  }}
                />
              );
            })}
          </div>
        ) : (
          <div className="rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] p-4 text-sm text-[var(--altmetin)]">
            {routeDataNote}
          </div>
        )}
      </section>

      {!isApprovedDriver ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h2 className="text-[18px] font-semibold text-[var(--baslik)]">3. Taleplerim</h2>
              <p className="text-xs text-[var(--altmetin)]">
                Gonderdigin taleplerin durumu burada kalici olarak gorunur.
              </p>
            </div>
            <span className="text-xs text-[var(--altmetin)]">{rideRequests.length} talep</span>
          </div>

          {rideRequests.length > 0 ? (
            <div className="grid gap-3">
              {rideRequests
                .slice()
                .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())
                .map((request) => (
                  <article key={request.id} className="space-y-2 rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <h3 className="text-base font-semibold text-[var(--baslik)]">{request.driverName}</h3>
                        <p className="text-sm text-[var(--altmetin)]">
                          {`${request.originStopName} -> ${request.destinationStopName}`}
                        </p>
                        <p className="text-xs text-[var(--altmetin)]">{formatDateTime(request.createdAt)}</p>
                      </div>
                      <span className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${requestStatusTone(request.status)}`}>
                        {requestStatusLabel(request.status)}
                      </span>
                    </div>
                  </article>
                ))}
            </div>
          ) : (
            <div className="rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] p-4 text-sm text-[var(--altmetin)]">
              Henuz gonderdigin talep yok.
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
