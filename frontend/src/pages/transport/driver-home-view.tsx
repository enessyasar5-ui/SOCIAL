import { useEffect, useRef, useState } from 'react';
import { loadGoogleMaps, googleMapsUrl } from '../../lib/google-maps';
import { useT } from '../../lib/i18n';
import type { DriverProfileResponse, RouteOfferResponse } from '../../types/api';

const PHONE = 'fixed top-0 bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] overflow-hidden';

/* ── helpers ── */
function timeLabel(iso: string) {
  try { return new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); }
  catch { return iso; }
}

/* ── Live Google Maps — direct origin → destination ── */
type Direction = 'to-home' | 'to-work';

interface MapViewProps {
  driverProfile: DriverProfileResponse;
  routes: RouteOfferResponse[];
  direction: Direction;
  onStartTrip: (routeId: number) => void;
  onViewRewards: () => void;
  onBack: () => void;
}

/** Find an existing route offer whose origin/destination roughly matches the home↔work pair */
function findMatchingRoute(
  routes: RouteOfferResponse[],
  origin: { lat: number; lng: number },
  dest: { lat: number; lng: number },
): RouteOfferResponse | null {
  const TOL = 0.015; // ~1.5km
  return routes.find((r) =>
    Math.hypot(r.originLatitude - origin.lat, r.originLongitude - origin.lng) < TOL &&
    Math.hypot(r.destinationLatitude - dest.lat, r.destinationLongitude - dest.lng) < TOL,
  ) ?? routes[0] ?? null;
}

function LiveMapView({ driverProfile, routes, direction, onStartTrip, onViewRewards, onBack }: MapViewProps) {
  const t = useT();
  const mapDivRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const dirRendererRef = useRef<google.maps.DirectionsRenderer | null>(null);
  const [mapsReady, setMapsReady] = useState(false);
  const [mapsError, setMapsError] = useState<string | null>(null);
  const [tripStarted, setTripStarted] = useState(false);

  const home = { lat: driverProfile.homeLatitude!, lng: driverProfile.homeLongitude! };
  const work = { lat: driverProfile.workLatitude!, lng: driverProfile.workLongitude! };
  const origin = direction === 'to-home' ? work : home;
  const destination = direction === 'to-home' ? home : work;
  const matchedRoute = findMatchingRoute(routes, origin, destination);

  useEffect(() => {
    loadGoogleMaps().then(() => setMapsReady(true)).catch((e: Error) => setMapsError(e.message));
  }, []);

  // Init map + draw route in a single effect so the route always renders
  useEffect(() => {
    if (!mapsReady || !mapDivRef.current || mapRef.current) return;

    mapRef.current = new google.maps.Map(mapDivRef.current, {
      center: origin,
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
        origin,
        destination,
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === 'OK' && result && dirRendererRef.current) {
          dirRendererRef.current.setDirections(result);
        }
      },
    );
  }, [mapsReady]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleStart() {
    if (!matchedRoute) return;
    navigator.vibrate?.(10);
    onStartTrip(matchedRoute.id);
    setTripStarted(true);
    window.open(
      googleMapsUrl(origin.lat, origin.lng, destination.lat, destination.lng),
      '_blank',
      'noopener',
    );
  }

  const title = direction === 'to-home' ? t('🏠 Eve Git') : t('💼 İşe Git');
  const subtitle = direction === 'to-home' ? t('İşten → Ev') : t('Evden → İş');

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
          <button onClick={onBack} className="mt-2 rounded-xl bg-[var(--kiremit)] px-6 py-2 text-sm font-semibold text-white">{t('Geri Dön')}</button>
        </div>
      )}

      {/* Top bar */}
      <div className="absolute left-0 right-0 top-0 z-30 flex items-center justify-between bg-[var(--kart)]/90 px-4 pb-3 pt-12 backdrop-blur-sm">
        <button onClick={onBack} className="text-sm font-medium text-[var(--kiremit)]">{t('← Geri')}</button>
        <div className="text-center">
          <p className="text-sm font-semibold text-[var(--baslik)]">{title}</p>
          <p className="text-[11px] text-[var(--altmetin)]">{subtitle}</p>
        </div>
        <button
          onClick={() => { navigator.vibrate?.(6); onViewRewards(); }}
          className="flex items-center gap-1 rounded-full bg-[var(--kart)] px-3 py-1 text-sm font-semibold text-[var(--baslik)]"
        >
          ⭐ {driverProfile.rewardPointBalance}
        </button>
      </div>

      {/* Bottom action */}
      {!tripStarted ? (
        <div className="absolute bottom-[52px] left-0 right-0 z-30 px-4 pb-3">
          <button
            disabled={!matchedRoute}
            onClick={handleStart}
            className="w-full rounded-2xl bg-[#2D6A4F] py-4 text-base font-semibold text-white shadow-lg disabled:opacity-40"
          >
            {t('▶ Sürüşü Başlat → Google Maps')}
          </button>
          {!matchedRoute && (
            <p className="mt-2 text-center text-[11px] text-[var(--altmetin)]">
              {t('Kayıtlı rota yok — sürüşü başlatmak için önce rota oluştur')}
            </p>
          )}
          {matchedRoute && (
            <p className="mt-2 text-center text-[11px] text-[var(--altmetin)]">
              {timeLabel(matchedRoute.departureTime)} · {t('{availableSeats} koltuk müsait', { availableSeats: matchedRoute.availableSeats })}
            </p>
          )}
        </div>
      ) : (
        <div className="absolute bottom-[52px] left-0 right-0 z-30 px-4 pb-3">
          <button
            onClick={() => window.open(
              googleMapsUrl(origin.lat, origin.lng, destination.lat, destination.lng),
              '_blank', 'noopener',
            )}
            className="w-full rounded-2xl bg-[var(--kiremit)] py-4 text-base font-semibold text-white"
          >
            {t("🗺 Google Maps'i Tekrar Aç")}
          </button>
        </div>
      )}
    </div>
  );
}

/* ── Location saver (home or work) ── */
interface SaveLocationProps {
  target: 'home' | 'work';
  onSaved: (lat: number, lng: number, address: string) => void;
  onBack: () => void;
}

function SaveLocationView({ target, onSaved, onBack }: SaveLocationProps) {
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const mapDivRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const [mapsReady, setMapsReady] = useState(false);
  const [mapsError, setMapsError] = useState<string | null>(null);
  const [picked, setPicked] = useState<{ lat: number; lng: number; address: string } | null>(null);

  useEffect(() => {
    loadGoogleMaps().then(() => setMapsReady(true)).catch((e: Error) => setMapsError(e.message));
  }, []);

  useEffect(() => {
    if (!mapsReady || !mapDivRef.current || mapRef.current) return;
    mapRef.current = new google.maps.Map(mapDivRef.current, {
      center: { lat: 38.4192, lng: 27.1287 },
      zoom: 13,
      disableDefaultUI: true,
      gestureHandling: 'greedy',
    });
    markerRef.current = new google.maps.Marker({ map: mapRef.current, draggable: true });

    mapRef.current.addListener('click', (e: google.maps.MapMouseEvent) => {
      if (!e.latLng) return;
      const lat = e.latLng.lat(); const lng = e.latLng.lng();
      markerRef.current?.setPosition({ lat, lng });
      reverseGeocode(lat, lng);
    });

    markerRef.current.addListener('dragend', () => {
      const pos = markerRef.current?.getPosition();
      if (pos) reverseGeocode(pos.lat(), pos.lng());
    });

    if (inputRef.current) {
      autocompleteRef.current = new google.maps.places.Autocomplete(inputRef.current, {
        componentRestrictions: { country: 'tr' },
      });
      autocompleteRef.current.addListener('place_changed', () => {
        const place = autocompleteRef.current!.getPlace();
        if (!place.geometry?.location) return;
        const lat = place.geometry.location.lat();
        const lng = place.geometry.location.lng();
        mapRef.current?.setCenter({ lat, lng });
        mapRef.current?.setZoom(16);
        markerRef.current?.setPosition({ lat, lng });
        setPicked({ lat, lng, address: place.formatted_address ?? place.name ?? '' });
      });
    }
  }, [mapsReady]);

  function reverseGeocode(lat: number, lng: number) {
    const geocoder = new google.maps.Geocoder();
    geocoder.geocode({ location: { lat, lng } }, (results, status) => {
      const address = status === 'OK' && results?.[0] ? results[0].formatted_address : `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      setPicked({ lat, lng, address });
    });
  }

  const title = target === 'home' ? t('Evi Kaydet 🏠') : t('İşi Kaydet 💼');
  const placeholder = target === 'home' ? t('Ev adresin…') : t('İş adresin…');

  return (
    <div className={PHONE} style={{ zIndex: 20 }}>
      <div className="absolute left-0 right-0 top-0 z-30 bg-[var(--kart)]/95 px-4 pb-3 pt-12 backdrop-blur-sm">
        <div className="mb-2 flex items-center gap-3">
          <button onClick={onBack} className="text-sm font-medium text-[var(--kiremit)]">{t('← Geri')}</button>
          <p className="text-sm font-semibold text-[var(--baslik)]">{title}</p>
        </div>
        <input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          className="w-full rounded-xl border border-[var(--kenar)] bg-[var(--zemin)] px-4 py-3 text-sm text-[var(--baslik)] outline-none focus:border-[var(--kiremit)]"
        />
      </div>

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
          <button onClick={onBack} className="mt-2 rounded-xl bg-[var(--kiremit)] px-6 py-2 text-sm font-semibold text-white">{t('Geri Dön')}</button>
        </div>
      )}

      {picked && (
        <div className="absolute bottom-[76px] left-4 right-4 z-30 rounded-2xl bg-[var(--kart)]/95 px-4 py-3 shadow backdrop-blur-sm">
          <p className="text-xs font-medium text-[var(--adacayi)]">✓ {picked.address}</p>
        </div>
      )}

      <div className="absolute bottom-[52px] left-0 right-0 z-30 px-4 pb-2">
        <button
          disabled={!picked}
          onClick={() => { if (picked) { navigator.vibrate?.(10); onSaved(picked.lat, picked.lng, picked.address); } }}
          className="w-full rounded-2xl bg-[var(--kiremit)] py-4 text-base font-semibold text-white disabled:opacity-40"
        >
          {picked ? t('Kaydet') : t('Haritadan bir yer seç')}
        </button>
      </div>
    </div>
  );
}

/* ── Main export ── */
export interface DriverHomeViewProps {
  driverProfile: DriverProfileResponse;
  routes: RouteOfferResponse[];
  loading: boolean;
  onStartTrip: (routeId: number) => void;
  onSaveLocation: (target: 'home' | 'work', lat: number, lng: number, address: string) => void;
  onViewRewards: () => void;
}

type InternalView = 'entry' | 'go-home' | 'go-work' | 'save-home' | 'save-work';

export function DriverHomeView({ driverProfile, routes, loading: _loading, onStartTrip, onSaveLocation, onViewRewards }: DriverHomeViewProps) {
  const t = useT();
  const hasHome = !!(driverProfile.homeLatitude && driverProfile.homeLongitude);
  const hasWork = !!(driverProfile.workLatitude && driverProfile.workLongitude);
  const hasLocations = hasHome && hasWork;

  const [inner, setInner] = useState<InternalView>('entry');

  if (inner === 'save-home' || inner === 'save-work') {
    const target = inner === 'save-home' ? 'home' : 'work';
    return (
      <SaveLocationView
        target={target}
        onBack={() => setInner('entry')}
        onSaved={(lat, lng, address) => {
          onSaveLocation(target, lat, lng, address);
          setInner('entry');
        }}
      />
    );
  }

  if (inner === 'go-home' || inner === 'go-work') {
    return (
      <LiveMapView
        driverProfile={driverProfile}
        routes={routes}
        direction={inner === 'go-home' ? 'to-home' : 'to-work'}
        onStartTrip={onStartTrip}
        onViewRewards={onViewRewards}
        onBack={() => setInner('entry')}
      />
    );
  }

  // Entry — locations not yet saved
  if (!hasLocations) {
    return (
      <div className="pb-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[var(--baslik)]">{t('Ulaşım')}</h1>
            <p className="text-sm text-[var(--altmetin)]">{t('Sürücü Paneli')}</p>
          </div>
          <button
            onClick={onViewRewards}
            className="flex items-center gap-1.5 rounded-full border border-[var(--kenar)] bg-[var(--kart)] px-3 py-1.5"
          >
            <span>⭐</span>
            <span className="text-sm font-semibold text-[var(--baslik)]">{driverProfile.rewardPointBalance}</span>
          </button>
        </div>

        <p className="mb-4 text-sm text-[var(--altmetin)]">
          {t('Sürüşe başlamak için önce ev ve iş konumunu kaydet:')}
        </p>

        {!hasHome && (
          <button
            onClick={() => { navigator.vibrate?.(8); setInner('save-home'); }}
            className="mb-3 flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-[var(--kenar)] bg-[var(--kart)] p-5"
          >
            <span className="text-3xl">🏠</span>
            <div className="text-left">
              <p className="font-semibold text-[var(--baslik)]">{t('Evi Kaydet')}</p>
              <p className="text-xs text-[var(--altmetin)]">{t('Sabah başlangıç noktası')}</p>
            </div>
          </button>
        )}
        {!hasWork && (
          <button
            onClick={() => { navigator.vibrate?.(8); setInner('save-work'); }}
            className="flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-[var(--kenar)] bg-[var(--kart)] p-5"
          >
            <span className="text-3xl">💼</span>
            <div className="text-left">
              <p className="font-semibold text-[var(--baslik)]">{t('İşi Kaydet')}</p>
              <p className="text-xs text-[var(--altmetin)]">{t('Akşam varış noktası')}</p>
            </div>
          </button>
        )}
      </div>
    );
  }

  // Entry — both saved: just two big destination buttons
  return (
    <div className="pb-4">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--baslik)]">{t('Ulaşım')}</h1>
          <p className="text-sm text-[var(--altmetin)]">{t('Sürücü Paneli')}</p>
        </div>
        <button
          onClick={onViewRewards}
          className="flex items-center gap-1.5 rounded-full border border-[var(--kenar)] bg-[var(--kart)] px-3 py-1.5"
        >
          <span>⭐</span>
          <span className="text-sm font-semibold text-[var(--baslik)]">{driverProfile.rewardPointBalance}</span>
        </button>
      </div>

      <div className="flex flex-col gap-3">
        <button
          onClick={() => { navigator.vibrate?.(10); setInner('go-home'); }}
          className="flex items-center gap-4 rounded-2xl bg-[var(--kiremit)] p-5 text-left shadow-lg active:scale-[0.98] transition-transform"
        >
          <span className="text-4xl">🏠</span>
          <div className="flex-1">
            <p className="text-lg font-bold text-white">{t('Eve Git')}</p>
            <p className="text-xs text-white/80 line-clamp-1">{driverProfile.homeAddress ?? t('Ev')}</p>
          </div>
          <span className="text-white/80">›</span>
        </button>

        <button
          onClick={() => { navigator.vibrate?.(10); setInner('go-work'); }}
          className="flex items-center gap-4 rounded-2xl bg-[var(--adacayi)] p-5 text-left shadow-lg active:scale-[0.98] transition-transform"
        >
          <span className="text-4xl">💼</span>
          <div className="flex-1">
            <p className="text-lg font-bold text-white">{t('İşe Git')}</p>
            <p className="text-xs text-white/80 line-clamp-1">{driverProfile.workAddress ?? t('İş')}</p>
          </div>
          <span className="text-white/80">›</span>
        </button>
      </div>

      {/* Tiny edit links */}
      <div className="mt-6 flex items-center justify-center gap-4 text-xs">
        <button
          onClick={() => setInner('save-home')}
          className="text-[var(--altmetin)] underline-offset-2 hover:underline"
        >
          {t('🏠 Evi düzenle')}
        </button>
        <span className="text-[var(--kenar)]">·</span>
        <button
          onClick={() => setInner('save-work')}
          className="text-[var(--altmetin)] underline-offset-2 hover:underline"
        >
          {t('💼 İşi düzenle')}
        </button>
      </div>
    </div>
  );
}
