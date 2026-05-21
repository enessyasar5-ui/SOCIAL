import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createRideRequest, matchRoutes } from '../../lib/api';
import type { RouteMatchPayload, RouteMatchResponse } from '../../types/api';
import { useAppStore } from '../../store/app-store';
import { GoogleMapCanvas, type MapMarker, type MapPolyline } from './google-map-canvas';
import { ActiveRouteCard } from './active-route-card';

const ISTANBUL_FALLBACK = { latitude: 41.0082, longitude: 28.9784 };

interface SelectedPoint {
  latitude: number;
  longitude: number;
}

type SelectionStep = 'pickup' | 'dropoff' | 'ready';

const contextFor = (mode: 'individual' | 'corporate') =>
  (mode === 'corporate' ? 'COMPANY' : 'INDIVIDUAL') as RouteMatchPayload['context'];

export function PassengerView() {
  const mode = useAppStore((state) => state.mode);
  const queryClient = useQueryClient();
  const [pickup, setPickup] = useState<SelectedPoint | null>(null);
  const [dropoff, setDropoff] = useState<SelectedPoint | null>(null);
  const [step, setStep] = useState<SelectionStep>('pickup');
  const [pendingRouteId, setPendingRouteId] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const matchesEnabled = Boolean(pickup && dropoff);

  const matchesQuery = useQuery({
    queryKey: ['transport', 'matches', mode, pickup, dropoff],
    enabled: matchesEnabled,
    queryFn: () =>
      matchRoutes({
        context: contextFor(mode),
        pickupLatitude: pickup!.latitude,
        pickupLongitude: pickup!.longitude,
        destinationLatitude: dropoff!.latitude,
        destinationLongitude: dropoff!.longitude,
        requestedSeats: 1,
      }),
  });

  const requestMutation = useMutation({
    mutationFn: (match: RouteMatchResponse) =>
      createRideRequest({
        routeOfferId: match.routeOfferId,
        requestedSeats: 1,
        pickupLatitude: pickup!.latitude,
        pickupLongitude: pickup!.longitude,
        destinationLatitude: dropoff!.latitude,
        destinationLongitude: dropoff!.longitude,
      }),
    onMutate: (match) => {
      setPendingRouteId(match.routeOfferId);
      setErrorMessage(null);
    },
    onSuccess: () => {
      setPendingRouteId(null);
      queryClient.invalidateQueries({ queryKey: ['transport', 'matches'] });
      queryClient.invalidateQueries({ queryKey: ['transport', 'ride-requests'] });
    },
    onError: (err: any) => {
      setPendingRouteId(null);
      setErrorMessage(err?.response?.data?.message ?? 'Talep gönderilemedi.');
    },
  });

  const handleMapClick = (point: SelectedPoint) => {
    if (step === 'pickup' || !pickup) {
      setPickup(point);
      setStep('dropoff');
    } else if (step === 'dropoff' || !dropoff) {
      setDropoff(point);
      setStep('ready');
    } else {
      setPickup(point);
      setDropoff(null);
      setStep('dropoff');
    }
  };

  const resetSelection = () => {
    setPickup(null);
    setDropoff(null);
    setStep('pickup');
  };

  const matches = matchesQuery.data ?? [];
  const requestableMatches = useMemo(
    () => matches.slice().sort((a, b) => Number(b.requestable) - Number(a.requestable)),
    [matches],
  );

  const center = pickup ?? dropoff ?? ISTANBUL_FALLBACK;

  const mapMarkers: MapMarker[] = [];
  if (pickup) mapMarkers.push({ id: 'pickup', ...pickup, color: '#10b981', label: 'B' });
  if (dropoff) mapMarkers.push({ id: 'dropoff', ...dropoff, color: '#D96C4A', label: 'İ' });
  requestableMatches.forEach((match) => {
    if (match.pickupLatitude != null && match.pickupLongitude != null) {
      mapMarkers.push({
        id: `m-pickup-${match.routeOfferId}`,
        latitude: match.pickupLatitude,
        longitude: match.pickupLongitude,
        color: '#7A8B76',
      });
    }
  });

  const mapPolylines: MapPolyline[] = requestableMatches
    .filter((m) => m.routeEncodedPolyline || (m.routePath && m.routePath.length > 1))
    .slice(0, 1)
    .map((m) => ({
      id: `poly-${m.routeOfferId}`,
      encodedPolyline: m.routeEncodedPolyline,
      points: m.routePath?.map((p) => ({ latitude: p.latitude, longitude: p.longitude })),
      color: '#D96C4A',
    }));

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-[20px] font-semibold text-[var(--baslik)]">Ulaşım</h2>
        <p className="text-[12px] text-[var(--altmetin)]">Bugün aktif rotalar</p>
      </div>

      <GoogleMapCanvas
        center={center}
        markers={mapMarkers}
        polylines={mapPolylines}
        onMapClick={handleMapClick}
        height={220}
      />

      <div className="flex items-center justify-between gap-3 rounded-[12px] bg-[var(--kart)] px-3 py-2 text-[12px] text-[var(--altmetin)]">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--kiremit)] text-[10px] font-semibold text-white">
            {step === 'pickup' ? 1 : 2}
          </span>
          <span>
            {step === 'pickup' && 'Haritada biniş noktanı seç.'}
            {step === 'dropoff' && 'Şimdi iniş noktanı seç.'}
            {step === 'ready' && 'Noktalar hazır — aşağıdan rota seç.'}
          </span>
        </div>
        {pickup || dropoff ? (
          <button
            type="button"
            onClick={resetSelection}
            className="rounded-full border border-[var(--kenar)] px-3 py-[3px] text-[11px] font-medium text-[var(--baslik)] hover:bg-white/50"
          >
            Sıfırla
          </button>
        ) : null}
      </div>

      {errorMessage ? (
        <div className="rounded-[12px] border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-800">
          {errorMessage}
        </div>
      ) : null}

      {matchesEnabled ? (
        <div className="space-y-3">
          {matchesQuery.isLoading ? (
            <p className="text-center text-[12px] text-[var(--altmetin)]">Uygun rotalar aranıyor…</p>
          ) : requestableMatches.length === 0 ? (
            <p className="text-center text-[12px] text-[var(--altmetin)]">
              Bu güzergaha uyan aktif sürücü yok.
            </p>
          ) : (
            requestableMatches.map((match) => (
              <ActiveRouteCard
                key={match.routeOfferId}
                match={match}
                busy={pendingRouteId === match.routeOfferId && requestMutation.isPending}
                onJoin={(m) => requestMutation.mutate(m)}
              />
            ))
          )}
        </div>
      ) : null}
    </section>
  );
}
