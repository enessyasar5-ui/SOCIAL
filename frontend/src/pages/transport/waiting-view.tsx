import { useEffect, useState } from 'react';
import { MapContainer, Marker, TileLayer } from 'react-leaflet';
import L from 'leaflet';
import { useT } from '../../lib/i18n';
import type { RideRequestResponse } from '../../types/api';

function driverIcon() {
  return L.divIcon({
    className: '',
    html: `<div style="width:32px;height:32px;border-radius:50%;background:#D96C4A;border:3px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;font-size:16px">🚗</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

function passengerIcon() {
  return L.divIcon({
    className: '',
    html: `<div style="width:14px;height:14px;border-radius:50%;background:#2563EB;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3)"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

function StarRating({ value }: { value: number }) {
  return (
    <span className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`text-sm ${i <= value ? 'text-yellow-400' : 'text-[var(--kenar)]'}`}>★</span>
      ))}
    </span>
  );
}

interface Props {
  request: RideRequestResponse;
  onCancel: () => void;
}

export function WaitingView({ request, onCancel }: Props) {
  const t = useT();
  const [seconds, setSeconds] = useState(180);

  // Animate driver position towards pickup
  const pickupLat = request.originLatitude;
  const pickupLng = request.originLongitude;
  const [driverLat, setDriverLat] = useState(pickupLat + 0.008);
  const [driverLng, setDriverLng] = useState(pickupLng - 0.006);

  useEffect(() => {
    const interval = setInterval(() => {
      setDriverLat((prev) => prev + (pickupLat - prev) * 0.08);
      setDriverLng((prev) => prev + (pickupLng - prev) * 0.08);
      setSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [pickupLat, pickupLng]);

  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const countdownLabel = mins > 0 ? t('{mins} dk içinde durakta', { mins }) : t('{secs} sn içinde durakta', { secs });

  return (
    <div className="fixed top-0 bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] flex flex-col overflow-hidden" style={{ zIndex: 10 }}>
      {/* Top half — map */}
      <div className="relative flex-1">
        <MapContainer
          center={[pickupLat + 0.004, pickupLng]}
          zoom={14}
          zoomControl={false}
          className="absolute inset-0"
          style={{ zIndex: 0 }}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <Marker position={[driverLat, driverLng]} icon={driverIcon()} />
          <Marker position={[pickupLat, pickupLng]} icon={passengerIcon()} />
        </MapContainer>
      </div>

      {/* Bottom half — info */}
      <div className="z-30 flex flex-col gap-4 bg-[var(--kart)] px-4 pb-[64px] pt-4 shadow-[0_-8px_32px_rgba(0,0,0,0.12)]">
        {/* Countdown */}
        <div className="text-center">
          <p className="text-3xl font-bold tabular-nums text-[var(--baslik)]">
            {mins}:{String(secs).padStart(2, '0')}
          </p>
          <p className="text-sm text-[var(--altmetin)]">{countdownLabel}</p>
        </div>

        {/* Driver card */}
        <div className="flex items-center gap-3 rounded-2xl border border-[var(--kenar)] bg-[var(--zemin)] p-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--kiremit)] text-xl font-bold text-white">
            {request.driverName.slice(0, 1).toUpperCase()}
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="truncate text-sm font-semibold text-[var(--baslik)]">{request.driverName}</p>
            <StarRating value={4} />
          </div>
          <div className="text-right">
            <p className="text-xs text-[var(--altmetin)]">
              {request.originStopName}
            </p>
          </div>
        </div>

        {/* Cancel */}
        <button
          onClick={() => { navigator.vibrate?.(6); onCancel(); }}
          className="w-full rounded-2xl border border-[var(--kenar)] bg-transparent py-3 text-sm font-medium text-[var(--altmetin)]"
        >
          {t('İptal Et')}
        </button>
      </div>
    </div>
  );
}
