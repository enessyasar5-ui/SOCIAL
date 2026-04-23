import { useEffect, useMemo } from 'react';
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer, ZoomControl, useMap } from 'react-leaflet';
import type { LatLngBoundsExpression, LatLngExpression } from 'leaflet';
import type { AppMode, RouteOfferResponse, VirtualStopResponse } from '../types/api';
import { buildGoogleMapsDirectionsUrl, buildGoogleMapsSearchUrl } from '../lib/google-maps';
import { getRoutePath } from '../lib/transport-route';

type LatLngTuple = [number, number];

interface PreviewStop {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
}

interface PreviewRouteAlternativeOverlay {
  id: string;
  label: string;
  path: LatLngTuple[];
  selected: boolean;
}

interface UserLocation {
  name: string;
  latitude: number;
  longitude: number;
}

interface TransportMapProps {
  routes: RouteOfferResponse[];
  stops: VirtualStopResponse[];
  activeRouteId: number | null;
  previewStops: PreviewStop[];
  previewRoutePath?: LatLngTuple[];
  previewRouteAlternatives?: PreviewRouteAlternativeOverlay[];
  previewRouteStops?: PreviewStop[];
  previewRouteLabel?: string | null;
  mode: AppMode;
  mapLabel: string;
  userLocation: UserLocation;
}

const defaultCenter: LatLngTuple = [38.4902, 27.0831];

function stopColors(stopType: string, mode: AppMode) {
  if (stopType === 'SUGGESTED') {
    return { fill: '#D96C4A', stroke: '#F9F6F0' };
  }
  if (stopType === 'EVENT') {
    return { fill: '#7A8B76', stroke: '#F9F6F0' };
  }
  if (stopType === 'COMPANY') {
    return { fill: mode === 'corporate' ? '#D96C4A' : '#2D2A26', stroke: '#F9F6F0' };
  }
  return { fill: '#2A4A6A', stroke: '#F9F6F0' };
}

function MapViewport({ positions, fitKey }: { positions: LatLngExpression[]; fitKey: string }) {
  const map = useMap();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      map.invalidateSize();

      if (positions.length >= 2) {
        map.fitBounds(positions as LatLngBoundsExpression, {
          padding: [36, 36],
          maxZoom: 14,
        });
        return;
      }

      if (positions.length === 1) {
        map.setView(positions[0], 13);
        return;
      }

      map.setView(defaultCenter, 12);
    }, 120);

    return () => window.clearTimeout(timer);
  }, [fitKey, map, positions]);

  return null;
}

function RoutePopup({ route }: { route: RouteOfferResponse }) {
  const googleDirectionsUrl = buildGoogleMapsDirectionsUrl({
    origin: {
      latitude: route.originLatitude,
      longitude: route.originLongitude,
    },
    destination: {
      latitude: route.destinationLatitude,
      longitude: route.destinationLongitude,
    },
  });

  return (
    <div className="space-y-1 text-xs text-[var(--baslik)]">
      <strong className="block text-sm font-semibold">{route.driverName}</strong>
      <div>{new Date(route.departureTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</div>
      <div>{route.availableSeats} koltuk musait</div>
      {route.notes ? <div>{route.notes}</div> : null}
      <a
        href={googleDirectionsUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex rounded-full border border-[var(--kenar)] px-2 py-1 text-[11px] font-semibold text-[var(--baslik)]"
      >
        Google Maps'te ac
      </a>
    </div>
  );
}

export function TransportMap({
  routes,
  stops,
  activeRouteId,
  previewStops,
  previewRoutePath = [],
  previewRouteAlternatives = [],
  previewRouteStops = [],
  previewRouteLabel = null,
  mode,
  mapLabel,
  userLocation,
}: TransportMapProps) {
  const scene = useMemo(() => {
    const routePositions = routes.map((route) => ({
      route,
      points: getRoutePath(route),
    }));
    const stopPositions = stops.map((stop) => ({
      stop,
      position: [stop.latitude, stop.longitude] satisfies LatLngTuple,
    }));
    const previewPositions = previewStops.map((stop) => ({
      stop,
      position: [stop.latitude, stop.longitude] satisfies LatLngTuple,
    }));
    const previewAlternativePositions = previewRouteAlternatives.map((alternative) => ({
      ...alternative,
      points: alternative.path,
    }));
    const previewRoutePositions = previewRouteStops.map((stop) => ({
      stop,
      position: [stop.latitude, stop.longitude] satisfies LatLngTuple,
    }));
    const userPosition = [userLocation.latitude, userLocation.longitude] satisfies LatLngTuple;
    const fitPositions: LatLngExpression[] = [
      userPosition,
      ...routePositions.flatMap((entry) => entry.points),
      ...previewRoutePath,
      ...previewAlternativePositions.flatMap((entry) => entry.points),
      ...stopPositions.map((entry) => entry.position),
      ...previewPositions.map((entry) => entry.position),
      ...previewRoutePositions.map((entry) => entry.position),
    ];

    return {
      routePositions,
      stopPositions,
      previewPositions,
      previewAlternativePositions,
      previewRoutePositions,
      userPosition,
      fitPositions,
    };
  }, [previewRouteAlternatives, previewRoutePath, previewRouteStops, previewStops, routes, stops, userLocation.latitude, userLocation.longitude]);

  const fitKey = `${activeRouteId ?? 'none'}-${routes.map((route) => route.id).join('-')}-${previewStops.map((stop) => stop.id).join('-')}-${previewRouteStops.map((stop) => stop.id).join('-')}-${previewRoutePath.length}-${previewRouteAlternatives.map((alternative) => `${alternative.id}:${alternative.path.length}`).join('-')}`;

  return (
    <section className="overflow-hidden rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)]">
      <div className="flex items-center justify-between px-4 pb-2 pt-4">
        <div>
          <h2 className="text-[16px] font-semibold text-[var(--baslik)]">Canli harita</h2>
          <p className="text-xs text-[var(--altmetin)]">Surukle ve yakinlastir</p>
        </div>
        <span className="rounded-full border border-[var(--kenar)] px-3 py-1 text-[11px] text-[var(--baslik)]">
          {routes.length} rota
        </span>
      </div>

      <div className="relative h-[260px] overflow-hidden border-y border-[var(--kenar)]">
        <MapContainer
          center={defaultCenter}
          zoom={12}
          zoomControl={false}
          scrollWheelZoom
          dragging
          doubleClickZoom
          touchZoom
          attributionControl={false}
          className="h-full w-full"
        >
          <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />

          {scene.routePositions.map(({ route, points }) => {
            const active = route.id === activeRouteId;

            return (
              <Polyline
                key={route.id}
                positions={points}
                smoothFactor={1.2}
                pathOptions={{
                  color: active ? '#D96C4A' : mode === 'corporate' ? '#F5F2EC' : '#7A8B76',
                  weight: active ? 6 : 4,
                  opacity: active ? 0.94 : 0.72,
                  dashArray: active ? undefined : '8 8',
                  lineCap: 'round',
                  lineJoin: 'round',
                }}
              >
                <Popup>
                  <RoutePopup route={route} />
                </Popup>
              </Polyline>
            );
          })}

          {scene.previewAlternativePositions.length > 0
            ? scene.previewAlternativePositions.map((alternative) => (
              <Polyline
                key={`preview-route-${alternative.id}`}
                positions={alternative.points}
                smoothFactor={1.1}
                pathOptions={{
                  color: alternative.selected
                    ? mode === 'corporate' ? '#D96C4A' : '#2A4A6A'
                    : mode === 'corporate' ? '#F0D8CF' : '#7A8B76',
                  weight: alternative.selected ? 5 : 3,
                  opacity: alternative.selected ? 0.92 : 0.5,
                  dashArray: alternative.selected ? '10 8' : '6 10',
                  lineCap: 'round',
                  lineJoin: 'round',
                }}
              >
                <Popup>
                  <div className="space-y-1 text-xs text-[var(--baslik)]">
                    <strong className="block text-sm font-semibold">{alternative.label}</strong>
                    <div>{alternative.selected ? 'Secili rota alternatifi.' : 'Alternatif rota.'}</div>
                  </div>
                </Popup>
              </Polyline>
            ))
            : null}

          {scene.previewAlternativePositions.length === 0 && previewRoutePath.length > 1 ? (
            <Polyline
              positions={previewRoutePath}
              smoothFactor={1.1}
              pathOptions={{
                color: mode === 'corporate' ? '#D96C4A' : '#2A4A6A',
                weight: 5,
                opacity: 0.9,
                dashArray: '10 8',
                lineCap: 'round',
                lineJoin: 'round',
              }}
            >
              {previewRouteLabel ? (
                <Popup>
                  <div className="space-y-1 text-xs text-[var(--baslik)]">
                    <strong className="block text-sm font-semibold">{previewRouteLabel}</strong>
                    <div>Rota taslagi haritada hazir.</div>
                  </div>
                </Popup>
              ) : null}
            </Polyline>
          ) : null}

          <CircleMarker
            center={scene.userPosition}
            radius={9}
            pathOptions={{
              color: '#F9F6F0',
              fillColor: '#2A4A6A',
              fillOpacity: 1,
              weight: 3,
            }}
          >
            <Popup>
              <div className="space-y-1 text-xs text-[var(--baslik)]">
                <strong className="block text-sm font-semibold">{userLocation.name}</strong>
                <div>Haritadaki test konumu.</div>
              </div>
            </Popup>
          </CircleMarker>

          {scene.stopPositions.map(({ stop, position }) => {
            const colors = stopColors(stop.stopType, mode);
            const googleStopUrl = buildGoogleMapsSearchUrl({
              latitude: stop.latitude,
              longitude: stop.longitude,
            }, stop.name);

            return (
              <CircleMarker
                key={`stop-${stop.id ?? stop.name}`}
                center={position}
                radius={stop.stopType === 'EVENT' ? 7 : 6}
                pathOptions={{
                  color: colors.stroke,
                  fillColor: colors.fill,
                  fillOpacity: 0.95,
                  weight: 3,
                }}
              >
                <Popup>
                  <div className="space-y-1 text-xs text-[var(--baslik)]">
                    <strong className="block text-sm font-semibold">{stop.name}</strong>
                    <div>{stop.stopType === 'COMPANY' ? 'Servis duragi' : 'Yolcu duragi'}</div>
                    <a
                      href={googleStopUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex rounded-full border border-[var(--kenar)] px-2 py-1 text-[11px] font-semibold text-[var(--baslik)]"
                    >
                      Google Maps'te ac
                    </a>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}

          {scene.previewPositions.map(({ stop, position }) => (
            <CircleMarker
              key={`preview-${stop.id}`}
              center={position}
              radius={10}
              pathOptions={{
                color: '#2D2A26',
                fillColor: '#D96C4A',
                fillOpacity: 0.92,
                weight: 3,
                dashArray: '3 3',
              }}
            >
              <Popup>
                <div className="space-y-1 text-xs text-[var(--baslik)]">
                  <strong className="block text-sm font-semibold">{stop.name}</strong>
                  <div>Bu noktadan binebilirsin.</div>
                  <a
                    href={buildGoogleMapsSearchUrl({
                      latitude: stop.latitude,
                      longitude: stop.longitude,
                    }, stop.name)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex rounded-full border border-[var(--kenar)] px-2 py-1 text-[11px] font-semibold text-[var(--baslik)]"
                  >
                    Google Maps'te ac
                  </a>
                </div>
              </Popup>
            </CircleMarker>
          ))}

          {scene.previewRoutePositions.map(({ stop, position }, index) => (
            <CircleMarker
              key={`preview-route-${stop.id}`}
              center={position}
              radius={8}
              pathOptions={{
                color: '#F9F6F0',
                fillColor: index === 0 ? '#2A4A6A' : '#D96C4A',
                fillOpacity: 0.96,
                weight: 3,
              }}
            >
              <Popup>
                <div className="space-y-1 text-xs text-[var(--baslik)]">
                  <strong className="block text-sm font-semibold">{stop.name}</strong>
                  <a
                    href={buildGoogleMapsSearchUrl({
                      latitude: stop.latitude,
                      longitude: stop.longitude,
                    }, stop.name)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex rounded-full border border-[var(--kenar)] px-2 py-1 text-[11px] font-semibold text-[var(--baslik)]"
                  >
                    Google Maps'te ac
                  </a>
                </div>
              </Popup>
            </CircleMarker>
          ))}

          <ZoomControl position="topright" />
          <MapViewport positions={scene.fitPositions} fitKey={fitKey} />
        </MapContainer>

        <div className="pointer-events-none absolute left-3 top-3 rounded-[10px] border border-white/40 bg-[rgba(28,26,23,0.58)] px-3 py-2 text-[11px] text-white">
          {mapLabel}
        </div>

        <div className="pointer-events-none absolute bottom-3 right-3 rounded-[10px] border border-white/40 bg-[rgba(249,246,240,0.9)] px-3 py-1 text-[10px] text-[var(--baslik)]">
          Harita: OpenStreetMap
        </div>
      </div>

    </section>
  );
}
