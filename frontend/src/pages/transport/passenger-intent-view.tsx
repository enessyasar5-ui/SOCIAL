import { useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { loadGoogleMaps } from '../../lib/google-maps';
import { createPassengerIntent } from '../../lib/api';
import { useT } from '../../lib/i18n';
import type { PassengerIntentResponse, RouteOfferResponse } from '../../types/api';

const PHONE = 'fixed top-0 bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] overflow-hidden';
const IZMIR = { lat: 38.4192, lng: 27.1287 };

interface Pin {
  lat: number;
  lng: number;
  address: string;
}

interface Props {
  mode: 'individual' | 'corporate';
  routes: RouteOfferResponse[];       // aktif rotalar — eşleşme için
  onIntentCreated: (intent: PassengerIntentResponse) => void;
  onJoinRoute: (route: RouteOfferResponse) => void;
  onSubscribe: () => void;
}

// ── Eşleşme sonuç listesi ───────────────────────────────────────────────────

function timeLabel(iso: string) {
  try { return new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); }
  catch { return iso; }
}

function distanceLabel(m?: number | null) {
  if (!m) return '';
  return m < 1000 ? `${m}m` : `${(m / 1000).toFixed(1)}km`;
}

function MatchList({
  routes,
  pickup,
  dropoff,
  onJoin,
  onBack,
}: {
  routes: RouteOfferResponse[];
  pickup: Pin;
  dropoff: Pin;
  onJoin: (r: RouteOfferResponse) => void;
  onBack: () => void;
}) {
  const t = useT();
  function score(r: RouteOfferResponse) {
    if (!r.routeDistanceMeters) return 0;
    return r.availableSeats;
  }

  const sorted = [...routes].filter(r => r.availableSeats > 0).sort((a, b) => score(b) - score(a));

  return (
    <div className="fixed inset-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] flex flex-col bg-[var(--zemin)] pb-[52px]" style={{ zIndex: 20 }}>
      <div className="flex items-center gap-3 bg-[var(--kart)] px-4 pb-3 pt-12 shadow-sm">
        <button onClick={onBack} className="text-sm text-[var(--altmetin)]">{t('← Geri')}</button>
        <div>
          <p className="text-sm font-semibold text-[var(--baslik)]">{t('Uygun Sürücüler')}</p>
          <p className="text-xs text-[var(--altmetin)] line-clamp-1">
            {pickup.address.split(',')[0]} → {dropoff.address.split(',')[0]}
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pt-4">
        {sorted.length === 0 && (
          <div className="rounded-2xl border border-[var(--kenar)] bg-[var(--kart)] p-6 text-center">
            <p className="text-sm font-medium text-[var(--baslik)]">{t('Şu an eşleşen sürücü yok')}</p>
            <p className="mt-1 text-xs text-[var(--altmetin)]">
              {t('Niyetin kaydedildi. Bölgende sürücü aktifleşince bildirim alacaksın.')}
            </p>
          </div>
        )}

        {sorted.map((route) => (
          <div key={route.id} className="mb-3 rounded-2xl border border-[var(--kenar)] bg-[var(--kart)] p-4">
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
                <div className="h-2 w-2 rounded-full bg-[#7A8B76]" />
                <p className="text-xs text-[var(--baslik)]">{route.originStopName}</p>
              </div>
              <div className="ml-[3px] h-3 w-px bg-[var(--kenar)]" />
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-[var(--kiremit)]" />
                <p className="text-xs text-[var(--baslik)]">{route.destinationStopName}</p>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <p className="text-xs text-[var(--adacayi)]">{t('{availableSeats} koltuk', { availableSeats: route.availableSeats })}</p>
                {route.routeDistanceMeters && (
                  <p className="text-xs text-[var(--altmetin)]">{distanceLabel(route.routeDistanceMeters)}</p>
                )}
              </div>
              <button
                onClick={() => { navigator.vibrate?.(8); onJoin(route); }}
                className="rounded-xl bg-[var(--kiremit)] px-4 py-2 text-xs font-semibold text-white"
              >
                {t('Talep Gönder')}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Ana bileşen: 2-pin harita ────────────────────────────────────────────────

export function PassengerIntentView({ mode, routes, onIntentCreated, onJoinRoute, onSubscribe }: Props) {
  const t = useT();
  const mapDivRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const pickupMarkerRef = useRef<google.maps.Marker | null>(null);
  const dropoffMarkerRef = useRef<google.maps.Marker | null>(null);
  const dirRendererRef = useRef<google.maps.DirectionsRenderer | null>(null);

  const [mapsReady, setMapsReady] = useState(false);
  const [mapsError, setMapsError] = useState<string | null>(null);
  const [activePin, setActivePin] = useState<'pickup' | 'dropoff'>('pickup');
  const [pickup, setPickup] = useState<Pin | null>(null);
  const [dropoff, setDropoff] = useState<Pin | null>(null);
  const [showMatches, setShowMatches] = useState(false);

  const intentMutation = useMutation({
    mutationFn: createPassengerIntent,
    onSuccess: (intent) => {
      onIntentCreated(intent);
      setShowMatches(true);
    },
  });

  useEffect(() => {
    loadGoogleMaps().then(() => setMapsReady(true)).catch((e: Error) => setMapsError(e.message));
  }, []);

  useEffect(() => {
    if (!mapsReady || !mapDivRef.current || mapRef.current) return;

    mapRef.current = new google.maps.Map(mapDivRef.current, {
      center: IZMIR,
      zoom: 13,
      disableDefaultUI: false,
      zoomControl: true,
      gestureHandling: 'greedy',
      styles: [{ featureType: 'poi', stylers: [{ visibility: 'off' }] }],
    });

    // Biniş marker (mavi)
    pickupMarkerRef.current = new google.maps.Marker({
      map: mapRef.current,
      draggable: true,
      visible: false,
      icon: makeIcon('#2563EB', 'B'),
      title: t('Biniş noktası'),
    });

    // İniş marker (kırmızı)
    dropoffMarkerRef.current = new google.maps.Marker({
      map: mapRef.current,
      draggable: true,
      visible: false,
      icon: makeIcon('#D96C4A', 'İ'),
      title: t('İniş noktası'),
    });

    dirRendererRef.current = new google.maps.DirectionsRenderer({
      suppressMarkers: true,
      polylineOptions: { strokeColor: '#D96C4A', strokeWeight: 4, strokeOpacity: 0.6 },
    });
    dirRendererRef.current.setMap(mapRef.current);

    // Haritaya dokununca aktif pin yerleşir
    mapRef.current.addListener('click', (e: google.maps.MapMouseEvent) => {
      if (!e.latLng) return;
      const lat = e.latLng.lat();
      const lng = e.latLng.lng();
      placePin(lat, lng);
    });

    // Sürükleyince güncelle
    pickupMarkerRef.current.addListener('dragend', () => {
      const pos = pickupMarkerRef.current?.getPosition();
      if (pos) reverseGeocode(pos.lat(), pos.lng(), (addr) => {
        setPickup({ lat: pos.lat(), lng: pos.lng(), address: addr });
      });
    });
    dropoffMarkerRef.current.addListener('dragend', () => {
      const pos = dropoffMarkerRef.current?.getPosition();
      if (pos) reverseGeocode(pos.lat(), pos.lng(), (addr) => {
        setDropoff({ lat: pos.lat(), lng: pos.lng(), address: addr });
      });
    });
  }, [mapsReady]); // eslint-disable-line react-hooks/exhaustive-deps

  // Her iki pin varsa yol çiz
  useEffect(() => {
    if (!pickup || !dropoff || !dirRendererRef.current) return;
    new google.maps.DirectionsService().route(
      {
        origin: { lat: pickup.lat, lng: pickup.lng },
        destination: { lat: dropoff.lat, lng: dropoff.lng },
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === 'OK' && result) dirRendererRef.current?.setDirections(result);
      },
    );
  }, [pickup, dropoff]);

  function placePin(lat: number, lng: number) {
    const marker = activePin === 'pickup' ? pickupMarkerRef.current : dropoffMarkerRef.current;
    if (!marker) return;
    marker.setPosition({ lat, lng });
    marker.setVisible(true);
    navigator.vibrate?.(6);
    reverseGeocode(lat, lng, (addr) => {
      if (activePin === 'pickup') {
        setPickup({ lat, lng, address: addr });
        setActivePin('dropoff'); // otomatik iniş moduna geç
      } else {
        setDropoff({ lat, lng, address: addr });
      }
    });
  }

  function reverseGeocode(lat: number, lng: number, cb: (addr: string) => void) {
    const geocoder = new google.maps.Geocoder();
    geocoder.geocode({ location: { lat, lng } }, (results, status) => {
      const addr = status === 'OK' && results?.[0]
        ? results[0].formatted_address
        : `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      cb(addr);
    });
  }

  function makeIcon(color: string, letter: string): google.maps.Symbol {
    // Inline SVG ile etiketli daire
    return {
      path: google.maps.SymbolPath.CIRCLE,
      scale: 14,
      fillColor: color,
      fillOpacity: 1,
      strokeColor: '#fff',
      strokeWeight: 3,
    } as google.maps.Symbol;
  }

  function handleFindDriver() {
    if (!pickup || !dropoff) return;
    navigator.vibrate?.(10);
    intentMutation.mutate({
      pickupLatitude: pickup.lat,
      pickupLongitude: pickup.lng,
      dropoffLatitude: dropoff.lat,
      dropoffLongitude: dropoff.lng,
      context: mode === 'corporate' ? 'COMPANY' : 'INDIVIDUAL',
    });
  }

  if (showMatches && pickup && dropoff) {
    return (
      <MatchList
        routes={routes}
        pickup={pickup}
        dropoff={dropoff}
        onJoin={onJoinRoute}
        onBack={() => setShowMatches(false)}
      />
    );
  }

  return (
    <div className={PHONE} style={{ zIndex: 10 }}>
      {/* Harita */}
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

      {/* Üst panel: pin seçimi */}
      {mapsReady && (
        <div className="absolute left-0 right-0 top-0 z-30 bg-[var(--kart)]/95 px-4 pb-3 pt-12 backdrop-blur-sm shadow">
          <p className="mb-2 text-base font-bold text-[var(--baslik)]">{t('Ulaşım')}</p>

          {/* Biniş/İniş seçici */}
          <div className="flex gap-2">
            <button
              onClick={() => setActivePin('pickup')}
              className={`flex-1 rounded-xl border px-3 py-2.5 text-left ${
                activePin === 'pickup'
                  ? 'border-[#2563EB] bg-[#2563EB]/10'
                  : 'border-[var(--kenar)] bg-[var(--zemin)]'
              }`}
            >
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#2563EB]">{t('Biniş')}</p>
              <p className="truncate text-xs text-[var(--baslik)]">
                {pickup ? pickup.address.split(',')[0] : t('Haritaya dokun')}
              </p>
            </button>

            <button
              onClick={() => setActivePin('dropoff')}
              className={`flex-1 rounded-xl border px-3 py-2.5 text-left ${
                activePin === 'dropoff'
                  ? 'border-[var(--kiremit)] bg-[var(--kiremit)]/10'
                  : 'border-[var(--kenar)] bg-[var(--zemin)]'
              }`}
            >
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--kiremit)]">{t('İniş')}</p>
              <p className="truncate text-xs text-[var(--baslik)]">
                {dropoff ? dropoff.address.split(',')[0] : t('Haritaya dokun')}
              </p>
            </button>
          </div>

          <p className="mt-2 text-center text-[11px] text-[var(--altmetin)]">
            {activePin === 'pickup' ? t('🔵 Biniş noktasını seç') : t('🔴 İniş noktasını seç')}
          </p>
        </div>
      )}

      {/* Alt buton */}
      {mapsReady && (
        <div className="absolute bottom-[52px] left-0 right-0 z-30 px-4 pb-3">
          <button
            disabled={!pickup || !dropoff || intentMutation.isPending}
            onClick={handleFindDriver}
            className="w-full rounded-2xl bg-[var(--kiremit)] py-4 text-base font-semibold text-white shadow-lg disabled:opacity-40"
          >
            {intentMutation.isPending
              ? t('Sürücüler aranıyor…')
              : pickup && dropoff
              ? t('Sürücü Bul')
              : t('Biniş ve iniş noktası seç')}
          </button>

          {intentMutation.isError && (
            <p className="mt-2 text-center text-xs text-red-500">
              {t('Niyet kaydedilemedi, tekrar dene.')}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
