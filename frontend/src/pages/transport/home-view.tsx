import { useEffect, useRef, useState } from 'react';
import { loadGoogleMaps } from '../../lib/google-maps';
import { useT, type TFunction } from '../../lib/i18n';
import type { RouteOfferResponse } from '../../types/api';

function co2Label(t: TFunction, meters?: number | null) {
  if (!meters) return null;
  const kg = ((meters / 1000) * 0.12).toFixed(1);
  return t('{kg} kg CO₂ tasarruf', { kg });
}

function timeLabel(iso: string) {
  try { return new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); }
  catch { return iso; }
}

interface Props {
  routes: RouteOfferResponse[];
  loading: boolean;
  onJoin: (route: RouteOfferResponse) => void;
  onSubscribe: () => void;
}

function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-2xl border border-[var(--kenar)] bg-[var(--kart)] p-4">
      <div className="mb-2 flex justify-between">
        <div className="h-4 w-32 rounded bg-[var(--kenar)]" />
        <div className="h-6 w-14 rounded-lg bg-[var(--kenar)]" />
      </div>
      <div className="mb-1 h-3 w-40 rounded bg-[var(--kenar)]" />
      <div className="h-3 w-36 rounded bg-[var(--kenar)]" />
    </div>
  );
}

function RoutesMap({ routes }: { routes: RouteOfferResponse[] }) {
  const t = useT();
  const mapDivRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadGoogleMaps().then(() => setReady(true)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!ready || !mapDivRef.current) return;

    const center = routes[0]
      ? { lat: routes[0].originLatitude, lng: routes[0].originLongitude }
      : { lat: 38.4192, lng: 27.1287 };

    if (!mapRef.current) {
      mapRef.current = new google.maps.Map(mapDivRef.current, {
        center,
        zoom: 12,
        disableDefaultUI: false,
        zoomControl: true,
        gestureHandling: 'greedy',
        styles: [{ featureType: 'poi', stylers: [{ visibility: 'off' }] }],
      });
    }

    // Clear previous markers
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];

    routes.forEach((r) => {
      const origin = new google.maps.Marker({
        map: mapRef.current!,
        position: { lat: r.originLatitude, lng: r.originLongitude },
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 7,
          fillColor: '#7A8B76',
          fillOpacity: 1,
          strokeColor: '#fff',
          strokeWeight: 2,
        },
        title: r.originStopName,
      });
      const dest = new google.maps.Marker({
        map: mapRef.current!,
        position: { lat: r.destinationLatitude, lng: r.destinationLongitude },
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 7,
          fillColor: '#D96C4A',
          fillOpacity: 1,
          strokeColor: '#fff',
          strokeWeight: 2,
        },
        title: r.destinationStopName,
      });
      markersRef.current.push(origin, dest);
    });
  }, [ready, routes]);

  if (!ready) {
    return (
      <div className="flex h-full items-center justify-center bg-[var(--kart)]">
        <p className="text-sm text-[var(--altmetin)]">{t('Harita yükleniyor…')}</p>
      </div>
    );
  }

  return <div ref={mapDivRef} className="h-full w-full" />;
}

export function HomeView({ routes, loading, onJoin, onSubscribe }: Props) {
  const t = useT();
  return (
    <div className="pb-4">
      <div className="mb-3">
        <h1 className="text-2xl font-bold text-[var(--baslik)]">{t('Ulaşım')}</h1>
        <p className="text-sm text-[var(--altmetin)]">{t('Bugün aktif rotalar')}</p>
      </div>

      {/* Google Maps thumbnail */}
      <div className="mb-4 h-[180px] overflow-hidden rounded-2xl border border-[var(--kenar)]">
        {loading ? (
          <div className="flex h-full items-center justify-center bg-[var(--kart)]">
            <p className="text-sm text-[var(--altmetin)]">{t('Yükleniyor…')}</p>
          </div>
        ) : routes.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-1 bg-[var(--kart)]">
            <p className="text-xl">🗺️</p>
            <p className="text-sm text-[var(--altmetin)]">{t('Aktif rota bulunmuyor')}</p>
          </div>
        ) : (
          <RoutesMap routes={routes} />
        )}
      </div>

      {/* Route list */}
      <div className="flex flex-col gap-3">
        {loading && [1, 2].map((i) => <SkeletonCard key={i} />)}

        {!loading && routes.length === 0 && (
          <div className="rounded-2xl border border-[var(--kenar)] bg-[var(--kart)] p-6 text-center">
            <p className="mb-1 text-sm font-medium text-[var(--baslik)]">{t('Şu an aktif rota yok')}</p>
            <p className="mb-3 text-xs text-[var(--altmetin)]">{t('Sabah/akşam commute saatlerinde rotalar aktifleşir')}</p>
            <button
              onClick={onSubscribe}
              className="rounded-xl bg-[var(--kiremit)] px-4 py-2 text-sm font-semibold text-white"
            >
              {t('Abonelik Oluştur')}
            </button>
          </div>
        )}

        {routes.map((route) => (
          <div key={route.id} className="rounded-2xl border border-[var(--kenar)] bg-[var(--kart)] p-4">
            <div className="mb-2 flex items-start justify-between">
              <div>
                <p className="font-semibold text-[var(--baslik)]">{route.driverName}</p>
                {route.companyName && (
                  <p className="text-xs text-[var(--altmetin)]">{route.companyName}</p>
                )}
              </div>
              <span className="rounded-lg bg-[var(--kiremit)] px-3 py-1 text-sm font-bold text-white">
                {timeLabel(route.departureTime)}
              </span>
            </div>

            <div className="mb-2 flex flex-col gap-1 pl-1">
              <div className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-[#7A8B76] ring-2 ring-[var(--kart)]" />
                <p className="text-sm text-[var(--baslik)]">{route.originStopName}</p>
              </div>
              <div className="ml-[4px] h-3 w-px bg-[var(--kenar)]" />
              <div className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-[var(--kiremit)] ring-2 ring-[var(--kart)]" />
                <p className="text-sm text-[var(--baslik)]">{route.destinationStopName}</p>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-xs text-[var(--adacayi)]">
                {co2Label(t, route.routeDistanceMeters) ?? t('{availableSeats} koltuk müsait', { availableSeats: route.availableSeats })}
              </p>
              <button
                onClick={() => { navigator.vibrate?.(8); onJoin(route); }}
                disabled={route.availableSeats === 0}
                className="rounded-xl bg-[var(--kiremit)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
              >
                {t('Katıl ({availableSeats} koltuk)', { availableSeats: route.availableSeats })}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
