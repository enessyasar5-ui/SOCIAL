import { useEffect, useRef, useState } from 'react';
import { loadGoogleMaps } from '../../lib/google-maps';
import { useT } from '../../lib/i18n';
import type { RouteOfferResponse, VirtualStopResponse } from '../../types/api';

const PHONE = 'fixed top-0 bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] overflow-hidden';

interface PickedPoint { lat: number; lng: number; label?: string }

interface Props {
  route: RouteOfferResponse;
  stops: VirtualStopResponse[]; // kept for API compat, not rendered
  onConfirm: (pickup: PickedPoint) => void;
  onBack: () => void;
}

/** Midpoint on the route path — where most drivers pass through */
function smartInitial(route: RouteOfferResponse): { lat: number; lng: number } {
  const path = route.routePath;
  if (path && path.length > 0) {
    const mid = path[Math.floor(path.length / 2)];
    return { lat: mid.latitude, lng: mid.longitude };
  }
  return {
    lat: (route.originLatitude + route.destinationLatitude) / 2,
    lng: (route.originLongitude + route.destinationLongitude) / 2,
  };
}

export function StopSelectView({ route, onConfirm, onBack }: Props) {
  const t = useT();
  const mapDivRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const [mapsReady, setMapsReady] = useState(false);
  const [mapsError, setMapsError] = useState<string | null>(null);
  const [picked, setPicked] = useState<PickedPoint | null>(null);

  useEffect(() => {
    loadGoogleMaps().then(() => setMapsReady(true)).catch((e: Error) => setMapsError(e.message));
  }, []);

  function reverseGeocode(lat: number, lng: number, cb: (addr: string) => void) {
    const geocoder = new google.maps.Geocoder();
    geocoder.geocode({ location: { lat, lng } }, (results, status) => {
      const addr =
        status === 'OK' && results?.[0]
          ? results[0].formatted_address
          : `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      cb(addr);
    });
  }

  useEffect(() => {
    if (!mapsReady || !mapDivRef.current || mapRef.current) return;

    const initial = smartInitial(route);

    mapRef.current = new google.maps.Map(mapDivRef.current, {
      center: initial,
      zoom: 14,
      disableDefaultUI: true,
      gestureHandling: 'greedy',
      styles: [{ featureType: 'poi', stylers: [{ visibility: 'off' }] }],
    });

    // Draggable pin pre-placed at smart initial position
    markerRef.current = new google.maps.Marker({
      map: mapRef.current,
      position: initial,
      draggable: true,
      title: t('Biniş noktanı sürükle'),
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 15,
        fillColor: '#D96C4A',
        fillOpacity: 1,
        strokeColor: '#fff',
        strokeWeight: 3,
      },
    });

    // Resolve address for initial position
    reverseGeocode(initial.lat, initial.lng, (addr) => {
      setPicked({ lat: initial.lat, lng: initial.lng, label: addr });
    });

    // Drag pin
    markerRef.current.addListener('dragend', () => {
      const pos = markerRef.current?.getPosition();
      if (!pos) return;
      const lat = pos.lat();
      const lng = pos.lng();
      navigator.vibrate?.(6);
      reverseGeocode(lat, lng, (addr) => setPicked({ lat, lng, label: addr }));
    });

    // Tap map to relocate pin
    mapRef.current.addListener('click', (e: google.maps.MapMouseEvent) => {
      if (!e.latLng) return;
      const lat = e.latLng.lat();
      const lng = e.latLng.lng();
      markerRef.current?.setPosition({ lat, lng });
      navigator.vibrate?.(8);
      reverseGeocode(lat, lng, (addr) => setPicked({ lat, lng, label: addr }));
    });

    // Draw driver's route in muted style so the pin stands out
    const dirRenderer = new google.maps.DirectionsRenderer({
      suppressMarkers: true,
      polylineOptions: { strokeColor: '#7A8B76', strokeWeight: 4, strokeOpacity: 0.45 },
    });
    dirRenderer.setMap(mapRef.current);

    new google.maps.DirectionsService().route(
      {
        origin: { lat: route.originLatitude, lng: route.originLongitude },
        destination: { lat: route.destinationLatitude, lng: route.destinationLongitude },
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === 'OK' && result) dirRenderer.setDirections(result);
      },
    );
  }, [mapsReady]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={PHONE} style={{ zIndex: 15 }}>
      {/* Header */}
      <div className="absolute left-0 right-0 top-0 z-40 flex items-center gap-3 bg-[var(--kart)]/95 px-4 pb-3 pt-12 backdrop-blur-sm">
        <button onClick={onBack} className="text-sm font-medium text-[var(--kiremit)]">
          {t('← Geri')}
        </button>
        <div>
          <p className="text-sm font-semibold text-[var(--baslik)]">{t('Biniş Noktası Seç')}</p>
          <p className="text-xs text-[var(--altmetin)]">
            {route.driverName} · {route.originStopName} → {route.destinationStopName}
          </p>
        </div>
      </div>

      {/* Map */}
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

      {/* Location info bubble */}
      {mapsReady && (
        <div className="absolute left-4 right-4 z-40" style={{ top: '88px' }}>
          <div className="rounded-2xl bg-[var(--kart)]/95 px-4 py-2.5 shadow-lg backdrop-blur-sm">
            {picked?.label ? (
              <p className="line-clamp-2 text-xs font-medium text-[var(--adacayi)]">
                📍 {picked.label}
              </p>
            ) : (
              <p className="text-xs font-medium text-[var(--altmetin)]">
                {t('Pini sürükleyerek biniş noktanı ayarla 📍')}
              </p>
            )}
            <p className="mt-0.5 text-[11px] text-[var(--altmetin)]/70">
              {t('Haritaya dokunarak da konumu değiştirebilirsin')}
            </p>
          </div>
        </div>
      )}

      {/* Confirm button */}
      <div className="absolute bottom-[52px] left-0 right-0 z-40 px-4 pb-2">
        <button
          disabled={!picked}
          onClick={() => {
            if (picked) {
              navigator.vibrate?.(10);
              onConfirm(picked);
            }
          }}
          className="w-full rounded-2xl bg-[var(--kiremit)] py-4 text-base font-semibold text-white shadow-lg transition-opacity disabled:opacity-35"
        >
          {picked ? t('Katıl — Biniş Noktasını Onayla') : t('Harita yükleniyor…')}
        </button>
      </div>
    </div>
  );
}
