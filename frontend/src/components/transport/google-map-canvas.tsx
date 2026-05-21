import { useEffect, useRef, useState } from 'react';
import { decodeEncodedPolyline, loadGoogleMaps } from '../../lib/google-maps';

export interface MapPoint {
  latitude: number;
  longitude: number;
}

export interface MapMarker extends MapPoint {
  id: string;
  label?: string;
  color?: string;
}

export interface MapPolyline {
  id: string;
  points?: MapPoint[];
  encodedPolyline?: string | null;
  color?: string;
}

interface Props {
  center: MapPoint;
  markers?: MapMarker[];
  polylines?: MapPolyline[];
  onMapClick?: (point: MapPoint) => void;
  height?: number;
  zoom?: number;
}

export function GoogleMapCanvas({
  center,
  markers = [],
  polylines = [],
  onMapClick,
  height = 220,
  zoom = 13,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markerRefs = useRef<any[]>([]);
  const polylineRefs = useRef<any[]>([]);
  const clickHandlerRef = useRef(onMapClick);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  clickHandlerRef.current = onMapClick;

  useEffect(() => {
    let cancelled = false;
    loadGoogleMaps()
      .then(() => {
        if (cancelled || !containerRef.current) return;
        const maps = window.google.maps;
        mapRef.current = new maps.Map(containerRef.current, {
          center: { lat: center.latitude, lng: center.longitude },
          zoom,
          disableDefaultUI: true,
          gestureHandling: 'greedy',
          clickableIcons: false,
          styles: [
            { featureType: 'poi', stylers: [{ visibility: 'off' }] },
            { featureType: 'transit', stylers: [{ visibility: 'off' }] },
          ],
        });

        mapRef.current.addListener('click', (event: any) => {
          if (!clickHandlerRef.current) return;
          const lat = event.latLng?.lat?.();
          const lng = event.latLng?.lng?.();
          if (typeof lat === 'number' && typeof lng === 'number') {
            clickHandlerRef.current({ latitude: lat, longitude: lng });
          }
        });

        setLoaded(true);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? 'Harita yüklenemedi');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!loaded || !mapRef.current) return;
    mapRef.current.panTo({ lat: center.latitude, lng: center.longitude });
  }, [loaded, center.latitude, center.longitude]);

  useEffect(() => {
    if (!loaded || !mapRef.current) return;
    const maps = window.google.maps;

    markerRefs.current.forEach((m) => m.setMap(null));
    markerRefs.current = markers.map((marker) =>
      new maps.Marker({
        position: { lat: marker.latitude, lng: marker.longitude },
        map: mapRef.current,
        label: marker.label
          ? { text: marker.label, color: '#fff', fontSize: '11px', fontWeight: '600' }
          : undefined,
        icon: marker.color
          ? {
              path: maps.SymbolPath.CIRCLE,
              scale: 9,
              fillColor: marker.color,
              fillOpacity: 1,
              strokeColor: '#fff',
              strokeWeight: 2,
            }
          : undefined,
      }),
    );

    polylineRefs.current.forEach((p) => p.setMap(null));
    polylineRefs.current = polylines
      .map((line) => {
        const points = line.points && line.points.length > 1
          ? line.points
          : decodeEncodedPolyline(line.encodedPolyline);
        if (points.length < 2) return null;
        const polyline = new maps.Polyline({
          path: points.map((p) => ({ lat: p.latitude, lng: p.longitude })),
          strokeColor: line.color ?? '#D96C4A',
          strokeOpacity: 0.9,
          strokeWeight: 4,
          map: mapRef.current,
        });
        return polyline;
      })
      .filter(Boolean) as any[];

    if (markerRefs.current.length > 1) {
      const bounds = new maps.LatLngBounds();
      markerRefs.current.forEach((m) => bounds.extend(m.getPosition()));
      polylineRefs.current.forEach((line) => {
        line.getPath().forEach((p: any) => bounds.extend(p));
      });
      mapRef.current.fitBounds(bounds, 40);
    }
  }, [loaded, markers, polylines]);

  if (error) {
    return (
      <div
        className="flex items-center justify-center rounded-[16px] border border-dashed border-[var(--kenar)] bg-[var(--kart)] px-3 text-center text-xs text-[var(--altmetin)]"
        style={{ height }}
      >
        {error}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[16px] border border-[var(--kenar)]" style={{ height }}>
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
