import { useEffect, useRef, useState } from 'react';
import { loadGoogleMaps, googleMapsUrl } from '../../lib/google-maps';
import { useT } from '../../lib/i18n';
import { POINT_BRAND } from '../../lib/points';
import { getStompClient } from '../../lib/websocket';
import type { RideRequestResponse, RouteOfferResponse } from '../../types/api';

interface PassengerIntent {
  passengerId: number;
  passengerName: string;
  virtualStopId: number;
  stopName: string;
  stopLatitude: number;
  stopLongitude: number;
  routeOfferId: number;
  distanceMeters: number;
}

const PHONE = 'fixed top-0 bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] overflow-hidden';

/** SVG circle marker with a number label */
function numberedMarkerIcon(num: number, color = '#D96C4A'): google.maps.Icon {
  const encoded = encodeURIComponent(
    `<svg width="32" height="32" xmlns="http://www.w3.org/2000/svg">` +
    `<circle cx="16" cy="16" r="14" fill="${color}" stroke="white" stroke-width="3"/>` +
    `<text x="16" y="21" text-anchor="middle" fill="white" font-size="13" font-weight="bold">${num}</text>` +
    `</svg>`,
  );
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encoded}`,
    scaledSize: new google.maps.Size(32, 32),
    anchor: new google.maps.Point(16, 16),
  };
}

interface Props {
  route: RouteOfferResponse;
  driverId: number;
  approvedRequests: RideRequestResponse[];
  pendingRequest: RideRequestResponse | null;
  onAccept: (id: number) => void;
  onSkip: (id: number) => void;
  onEndTrip: () => void;
}

export function DriverActiveView({
  route,
  driverId,
  approvedRequests,
  pendingRequest,
  onAccept,
  onSkip,
  onEndTrip,
}: Props) {
  const t = useT();
  const mapDivRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const dirRendererRef = useRef<google.maps.DirectionsRenderer | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const [mapsReady, setMapsReady] = useState(false);
  const [mapsError, setMapsError] = useState<string | null>(null);
  const [mapCreated, setMapCreated] = useState(false);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [passengerIntents, setPassengerIntents] = useState<PassengerIntent[]>([]);
  const intentMarkerRef = useRef<google.maps.Marker[]>([]);

  // Load Google Maps API
  useEffect(() => {
    loadGoogleMaps().then(() => setMapsReady(true)).catch((e: Error) => setMapsError(e.message));
  }, []);

  // WebSocket: subscribe to passenger intents for this driver
  useEffect(() => {
    const client = getStompClient();

    function subscribe() {
      client.subscribe(
        `/topic/driver/${driverId}/passenger-intents`,
        (message) => {
          try {
            const intent: PassengerIntent = JSON.parse(message.body);
            navigator.vibrate?.([50, 80, 50]);
            setPassengerIntents((prev) => {
              // deduplicate by virtualStopId
              const exists = prev.some((p) => p.virtualStopId === intent.virtualStopId);
              return exists ? prev : [intent, ...prev];
            });
          } catch (e) {
            console.error('Intent parse error', e);
          }
        },
      );
    }

    if (client.active) {
      subscribe();
    } else {
      client.onConnect = subscribe;
      client.activate();
    }

    return () => {
      if (client.active) client.deactivate();
    };
  }, [driverId]);

  // Initialize map + draw route
  useEffect(() => {
    if (!mapsReady || !mapDivRef.current || mapRef.current) return;

    mapRef.current = new google.maps.Map(mapDivRef.current, {
      center: { lat: route.originLatitude, lng: route.originLongitude },
      zoom: 13,
      disableDefaultUI: true,
      gestureHandling: 'greedy',
      styles: [{ featureType: 'poi', stylers: [{ visibility: 'off' }] }],
    });

    dirRendererRef.current = new google.maps.DirectionsRenderer({
      suppressMarkers: false,
      polylineOptions: { strokeColor: '#D96C4A', strokeWeight: 5 },
    });
    dirRendererRef.current.setMap(mapRef.current);

    new google.maps.DirectionsService().route(
      {
        origin: { lat: route.originLatitude, lng: route.originLongitude },
        destination: { lat: route.destinationLatitude, lng: route.destinationLongitude },
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === 'OK' && result && dirRendererRef.current) {
          dirRendererRef.current.setDirections(result);
        }
      },
    );

    setMapCreated(true);
  }, [mapsReady, route]);

  // Sync approved-passenger markers
  useEffect(() => {
    if (!mapCreated || !mapRef.current) return;
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];
    approvedRequests.forEach((req, i) => {
      const marker = new google.maps.Marker({
        map: mapRef.current!,
        position: { lat: req.originLatitude, lng: req.originLongitude },
        icon: numberedMarkerIcon(i + 1),
        title: req.passengerName,
      });
      markersRef.current.push(marker);
    });
  }, [mapCreated, approvedRequests]);

  // Sync passenger-intent markers (pulsing blue dots)
  useEffect(() => {
    if (!mapCreated || !mapRef.current) return;
    intentMarkerRef.current.forEach((m) => m.setMap(null));
    intentMarkerRef.current = [];
    passengerIntents.forEach((intent) => {
      const encoded = encodeURIComponent(
        `<svg width="20" height="20" xmlns="http://www.w3.org/2000/svg">` +
        `<circle cx="10" cy="10" r="8" fill="#2563EB" stroke="white" stroke-width="2.5" opacity="0.85"/>` +
        `</svg>`,
      );
      const marker = new google.maps.Marker({
        map: mapRef.current!,
        position: { lat: intent.stopLatitude, lng: intent.stopLongitude },
        icon: {
          url: `data:image/svg+xml;charset=UTF-8,${encoded}`,
          scaledSize: new google.maps.Size(20, 20),
          anchor: new google.maps.Point(10, 10),
        },
        title: `${intent.passengerName} — ${intent.stopName}`,
      });
      intentMarkerRef.current.push(marker);
    });
  }, [mapCreated, passengerIntents]);

  const totalItems = (pendingRequest ? 1 : 0) + approvedRequests.length;

  function timeLabel(iso: string) {
    try {
      return new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return iso;
    }
  }

  return (
    <div className={PHONE} style={{ zIndex: 10 }}>
      {/* Map fills entire screen */}
      <div ref={mapDivRef} className="absolute inset-0" style={{ zIndex: 0 }} />

      {!mapsReady && !mapsError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[var(--zemin)]">
          <p className="text-sm text-[var(--altmetin)]">{t('Harita yükleniyor…')}</p>
        </div>
      )}
      {mapsError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[var(--zemin)] px-6 text-center" style={{ zIndex: 20 }}>
          <p className="text-2xl">🗺️</p>
          <p className="text-sm font-semibold text-[var(--baslik)]">{t('Harita açılamadı')}</p>
          <p className="text-xs text-[var(--altmetin)]">{mapsError}</p>
        </div>
      )}

      {/* Top bar */}
      <div className="absolute left-0 right-0 top-0 z-30 bg-[var(--kart)]/90 px-4 pb-3 pt-12 backdrop-blur-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--adacayi)]">
              {t('Aktif Sürüş')}
            </p>
            <p className="line-clamp-1 text-sm font-semibold text-[var(--baslik)]">
              {route.originStopName} → {route.destinationStopName}
            </p>
            {route.departureTime && (
              <p className="text-xs text-[var(--altmetin)]">{timeLabel(route.departureTime)}</p>
            )}
          </div>
          <button
            onClick={() => {
              navigator.vibrate?.(6);
              onEndTrip();
            }}
            className="rounded-xl bg-[var(--kiremit)]/15 px-4 py-2 text-xs font-semibold text-[var(--kiremit)]"
          >
            {t('Sürüşü Bitir')}
          </button>
        </div>
      </div>

      {/* Navigation shortcut */}
      <div className="absolute right-4 z-30" style={{ top: '110px' }}>
        <button
          onClick={() =>
            window.open(
              googleMapsUrl(
                route.originLatitude,
                route.originLongitude,
                route.destinationLatitude,
                route.destinationLongitude,
              ),
              '_blank',
              'noopener',
            )
          }
          className="flex items-center gap-1.5 rounded-full bg-[var(--kart)]/90 px-3 py-2 text-xs font-semibold text-[var(--baslik)] shadow backdrop-blur-sm"
        >
          {t('🗺 Navigasyon')}
        </button>
      </div>

      {/* ── Talepler bottom sheet ── */}
      <div
        className={`absolute bottom-[52px] left-0 right-0 z-30 overflow-hidden rounded-t-[22px] bg-[var(--kart)] shadow-[0_-8px_32px_rgba(0,0,0,0.18)] transition-[max-height] duration-300 ease-in-out ${
          sheetExpanded ? 'max-h-[65%]' : 'max-h-[230px]'
        }`}
      >
        {/* Handle + header */}
        <button
          className="flex w-full flex-col items-center px-4 pb-2 pt-3"
          onClick={() => setSheetExpanded((p) => !p)}
        >
          <div className="mb-2 h-1 w-10 rounded-full bg-[var(--kenar)]" />
          <div className="flex w-full items-center justify-between">
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-[var(--baslik)]">{t('Talepler')}</p>
              {totalItems > 0 && (
                <span className="rounded-full bg-[var(--kiremit)] px-2 py-0.5 text-[10px] font-bold text-white">
                  {totalItems}
                </span>
              )}
            </div>
            <span className="text-xs text-[var(--altmetin)]">
              {sheetExpanded ? '▼' : '▲'}
            </span>
          </div>
        </button>

        {/* Scrollable content */}
        <div
          className="overflow-y-auto px-4 pb-4"
          style={{ maxHeight: sheetExpanded ? 'calc(65vh - 80px)' : '160px' }}
        >
          {/* Passenger intent cards (WebSocket push) */}
          {passengerIntents.length > 0 && (
            <div className="mb-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
                {t('Yakında Yolcu ({count})', { count: passengerIntents.length })}
              </p>
              <div className="flex flex-col gap-2">
                {passengerIntents.map((intent) => (
                  <div
                    key={intent.virtualStopId}
                    className="flex items-center justify-between rounded-xl border border-[#2563EB]/20 bg-[#2563EB]/5 px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-xs font-bold text-white">
                        {intent.passengerName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[var(--baslik)]">{intent.passengerName}</p>
                        <p className="text-[11px] text-[var(--altmetin)]">
                          {intent.stopName} · {intent.distanceMeters < 1000
                            ? `${intent.distanceMeters}m`
                            : `${(intent.distanceMeters / 1000).toFixed(1)}km`} {t('uzakta')}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setPassengerIntents((prev) =>
                        prev.filter((p) => p.virtualStopId !== intent.virtualStopId)
                      )}
                      className="text-xs text-[var(--altmetin)]"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Pending request card */}
          {pendingRequest && (
            <div className="mb-3 rounded-2xl border border-[var(--kiremit)]/30 bg-[var(--kiremit)]/5 p-3">
              <div className="mb-2.5 flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold text-[var(--baslik)]">
                    {pendingRequest.passengerName}
                  </p>
                  <p className="text-xs text-[var(--altmetin)]">{pendingRequest.originStopName}</p>
                </div>
                <span className="shrink-0 rounded-full bg-[var(--kiremit)]/15 px-2 py-0.5 text-[10px] font-semibold text-[var(--kiremit)]">
                  +{pendingRequest.driverRewardPointsAwarded || 50} {POINT_BRAND}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    navigator.vibrate?.(10);
                    onAccept(pendingRequest.id);
                  }}
                  className="flex-1 rounded-xl bg-[#2D6A4F] py-2.5 text-sm font-semibold text-white"
                >
                  {t('✓ Kabul Et')}
                </button>
                <button
                  onClick={() => {
                    navigator.vibrate?.(6);
                    onSkip(pendingRequest.id);
                  }}
                  className="flex-1 rounded-xl bg-[var(--zemin)] py-2.5 text-sm font-medium text-[var(--altmetin)]"
                >
                  {t('Geç')}
                </button>
              </div>
            </div>
          )}

          {/* Approved passengers list */}
          {approvedRequests.length > 0 && (
            <>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--altmetin)]">
                {t('Onaylı Yolcular ({count})', { count: approvedRequests.length })}
              </p>
              <div className="flex flex-col gap-2">
                {approvedRequests.map((req, i) => (
                  <div
                    key={req.id}
                    className="flex items-center gap-3 rounded-xl bg-[var(--zemin)] px-3 py-2.5"
                  >
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--adacayi)] text-xs font-bold text-white">
                      {i + 1}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--baslik)]">
                        {req.passengerName}
                      </p>
                      <p className="truncate text-[11px] text-[var(--altmetin)]">
                        {req.originStopName}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Empty state */}
          {!pendingRequest && approvedRequests.length === 0 && (
            <div className="py-4 text-center">
              <p className="text-sm text-[var(--altmetin)]">{t('Henüz talep yok')}</p>
              <p className="mt-1 text-[11px] text-[var(--altmetin)]/60">
                {t('Rotandan geçen yolcuların talepleri burada görünecek')}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
