import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  endRouteTrip,
  fetchMyRoutes,
  fetchRideRequests,
  startRouteTrip,
  updateRideRequestStatus,
} from '../../lib/api';
import type { RideRequestResponse, RouteOfferResponse } from '../../types/api';
import { formatDepartureTime, formatWalkMeters, navigationUrlForCoordinates } from '../../lib/transport-helpers';
import { GoogleMapCanvas, type MapMarker, type MapPolyline } from './google-map-canvas';

const ISTANBUL_FALLBACK = { latitude: 41.0082, longitude: 28.9784 };

export function DriverView() {
  const queryClient = useQueryClient();

  const myRoutesQuery = useQuery({
    queryKey: ['transport', 'driver-routes'],
    queryFn: fetchMyRoutes,
  });

  const inboxQuery = useQuery({
    queryKey: ['transport', 'ride-requests', 'driver'],
    queryFn: () => fetchRideRequests('driver'),
  });

  const startMutation = useMutation({
    mutationFn: (routeOfferId: number) => startRouteTrip(routeOfferId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transport', 'driver-routes'] });
    },
  });

  const endMutation = useMutation({
    mutationFn: (routeOfferId: number) => endRouteTrip(routeOfferId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transport', 'driver-routes'] });
      queryClient.invalidateQueries({ queryKey: ['transport', 'ride-requests'] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ rideRequestId, status }: { rideRequestId: number; status: string }) =>
      updateRideRequestStatus(rideRequestId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transport', 'driver-routes'] });
      queryClient.invalidateQueries({ queryKey: ['transport', 'ride-requests'] });
    },
  });

  const myRoutes = myRoutesQuery.data ?? [];
  const activeRoute = useMemo(() => myRoutes.find((r) => r.activeTripId), [myRoutes]);
  const upcomingRoutes = useMemo(() => myRoutes.filter((r) => !r.activeTripId), [myRoutes]);

  const inbox = inboxQuery.data ?? [];
  const approvedForActive = inbox.filter(
    (r) => activeRoute && r.routeOfferId === activeRoute.id && r.status === 'APPROVED',
  );
  const pendingForActive = inbox.filter(
    (r) => activeRoute && r.routeOfferId === activeRoute.id && r.status === 'PENDING',
  );

  const handleNavigate = (route: RouteOfferResponse, approved: RideRequestResponse[]) => {
    const url = navigationUrlForCoordinates(
      { latitude: route.originLatitude, longitude: route.originLongitude },
      { latitude: route.destinationLatitude, longitude: route.destinationLongitude },
      approved.flatMap((r) => [
        { latitude: r.originLatitude, longitude: r.originLongitude },
        { latitude: r.destinationLatitude, longitude: r.destinationLongitude },
      ]),
    );
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const mapMarkers: MapMarker[] = [];
  const mapPolylines: MapPolyline[] = [];
  if (activeRoute) {
    mapMarkers.push({
      id: 'route-origin',
      latitude: activeRoute.originLatitude,
      longitude: activeRoute.originLongitude,
      color: '#7A8B76',
    });
    mapMarkers.push({
      id: 'route-destination',
      latitude: activeRoute.destinationLatitude,
      longitude: activeRoute.destinationLongitude,
      color: '#D96C4A',
    });
    approvedForActive.forEach((r) => {
      mapMarkers.push({
        id: `pickup-${r.id}`,
        latitude: r.originLatitude,
        longitude: r.originLongitude,
        color: '#10b981',
        label: 'B',
      });
      mapMarkers.push({
        id: `dropoff-${r.id}`,
        latitude: r.destinationLatitude,
        longitude: r.destinationLongitude,
        color: '#ef4444',
        label: 'İ',
      });
    });
    if (activeRoute.routeEncodedPolyline || (activeRoute.routePath && activeRoute.routePath.length > 1)) {
      mapPolylines.push({
        id: 'active-route',
        encodedPolyline: activeRoute.routeEncodedPolyline,
        points: activeRoute.routePath?.map((p) => ({ latitude: p.latitude, longitude: p.longitude })),
        color: '#D96C4A',
      });
    }
  }

  const center = activeRoute
    ? { latitude: activeRoute.originLatitude, longitude: activeRoute.originLongitude }
    : ISTANBUL_FALLBACK;

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-[20px] font-semibold text-[var(--baslik)]">Sürücü Paneli</h2>
        <p className="text-[12px] text-[var(--altmetin)]">
          {activeRoute ? 'Aktif sürüşün ve gelen talepler' : 'Bir rota seçip sürüşü başlat'}
        </p>
      </div>

      {activeRoute ? (
        <article className="space-y-3 rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-emerald-700">Aktif sürüş</p>
              <h3 className="text-[15px] font-semibold text-[var(--baslik)]">
                {activeRoute.originStopName} → {activeRoute.destinationStopName}
              </h3>
              <p className="text-[11px] text-[var(--altmetin)]">
                {formatDepartureTime(activeRoute.activeTripStartedAt)} başladı · {activeRoute.availableSeats} koltuk
              </p>
            </div>
            <span className="rounded-full bg-emerald-100 px-3 py-[3px] text-[12px] font-semibold text-emerald-800">
              AKTİF
            </span>
          </div>

          <GoogleMapCanvas center={center} markers={mapMarkers} polylines={mapPolylines} height={200} />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleNavigate(activeRoute, approvedForActive)}
              className="flex-1 rounded-full bg-[var(--kiremit)] px-4 py-[8px] text-[13px] font-semibold text-white"
            >
              Google Maps'te Navigasyonu Aç
            </button>
            <button
              type="button"
              onClick={() => endMutation.mutate(activeRoute.id)}
              disabled={endMutation.isPending}
              className="rounded-full border border-[var(--kenar)] px-4 py-[8px] text-[13px] font-semibold text-[var(--baslik)] disabled:opacity-50"
            >
              {endMutation.isPending ? 'Bitiriliyor…' : 'Sürüşü Bitir'}
            </button>
          </div>
        </article>
      ) : (
        <div className="space-y-2">
          <p className="text-[13px] font-medium text-[var(--baslik)]">Rotalarım</p>
          {myRoutesQuery.isLoading ? (
            <p className="text-[12px] text-[var(--altmetin)]">Yükleniyor…</p>
          ) : upcomingRoutes.length === 0 ? (
            <p className="text-[12px] text-[var(--altmetin)]">Tanımlı rotan yok.</p>
          ) : (
            upcomingRoutes.map((route) => (
              <article
                key={route.id}
                className="flex items-center justify-between rounded-[14px] border border-[var(--kenar)] bg-[var(--kart)] p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-[var(--baslik)]">
                    {route.originStopName} → {route.destinationStopName}
                  </p>
                  <p className="text-[11px] text-[var(--altmetin)]">
                    {formatDepartureTime(route.departureTime)} · {route.availableSeats} koltuk
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startMutation.mutate(route.id)}
                  disabled={startMutation.isPending}
                  className="rounded-full bg-[var(--kiremit)] px-3 py-[6px] text-[12px] font-semibold text-white disabled:opacity-50"
                >
                  Başlat
                </button>
              </article>
            ))
          )}
        </div>
      )}

      {activeRoute ? (
        <div className="space-y-2">
          <p className="text-[13px] font-medium text-[var(--baslik)]">
            Bekleyen talepler {pendingForActive.length > 0 ? `(${pendingForActive.length})` : ''}
          </p>
          {pendingForActive.length === 0 ? (
            <p className="text-[12px] text-[var(--altmetin)]">Şu an bekleyen talep yok.</p>
          ) : (
            pendingForActive.map((request) => (
              <article key={request.id} className="space-y-2 rounded-[14px] border border-[var(--kenar)] bg-[var(--kart)] p-3">
                <div>
                  <p className="text-[13px] font-semibold text-[var(--baslik)]">{request.passengerName}</p>
                  <p className="text-[11px] text-[var(--altmetin)]">
                    Biniş: {formatWalkMeters(request.pickupWalkMeters)} yürüyecek · İniş: {formatWalkMeters(request.destinationWalkMeters)} yürüyecek
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => statusMutation.mutate({ rideRequestId: request.id, status: 'APPROVED' })}
                    disabled={statusMutation.isPending}
                    className="flex-1 rounded-full bg-[var(--kiremit)] px-3 py-[6px] text-[12px] font-semibold text-white disabled:opacity-50"
                  >
                    Kabul et
                  </button>
                  <button
                    type="button"
                    onClick={() => statusMutation.mutate({ rideRequestId: request.id, status: 'REJECTED' })}
                    disabled={statusMutation.isPending}
                    className="flex-1 rounded-full border border-[var(--kenar)] px-3 py-[6px] text-[12px] font-semibold text-[var(--baslik)] disabled:opacity-50"
                  >
                    Reddet
                  </button>
                </div>
              </article>
            ))
          )}

          {approvedForActive.length > 0 ? (
            <div className="rounded-[12px] bg-emerald-50 px-3 py-2 text-[11px] text-emerald-800">
              {approvedForActive.length} kabul edilmiş yolcu — Google Maps navigasyonunda waypoint olarak çıkacak.
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
