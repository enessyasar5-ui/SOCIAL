const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

let loadPromise: Promise<void> | null = null;

export function loadGoogleMaps(): Promise<void> {
  if (window.google?.maps?.Map) return Promise.resolve();
  if (loadPromise) return loadPromise;

  loadPromise = new Promise<void>((resolve, reject) => {
    if (!API_KEY) {
      loadPromise = null;
      reject(new Error('API key eksik — VITE_GOOGLE_MAPS_API_KEY ayarlanmamış'));
      return;
    }

    // Catch Google's own auth errors (invalid key, domain restriction, API not enabled)
    const prevAuthFailure = (window as any).gm_authFailure;
    (window as any).gm_authFailure = () => {
      loadPromise = null;
      (window as any).gm_authFailure = prevAuthFailure;
      reject(new Error('Google Maps API hatası — key geçersiz, domain kısıtlı ya da Maps JS API aktif değil'));
    };

    const cb = '__gmInit' + Date.now();
    (window as any)[cb] = () => {
      (window as any).gm_authFailure = prevAuthFailure;
      resolve();
      delete (window as any)[cb];
    };

    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${API_KEY}&libraries=places,geometry&language=tr&region=TR&callback=${cb}`;
    s.async = true;
    s.defer = true;
    s.onerror = () => {
      loadPromise = null;
      reject(new Error('Google Maps scripti yüklenemedi — ağ bağlantısını kontrol et'));
    };
    document.head.appendChild(s);
  });

  return loadPromise;
}

export function googleMapsUrl(
  originLat: number, originLng: number,
  destLat: number, destLng: number,
  waypoints?: Array<{ lat: number; lng: number }>,
): string {
  const params = new URLSearchParams({
    api: '1',
    origin: `${originLat},${originLng}`,
    destination: `${destLat},${destLng}`,
    travelmode: 'driving',
  });
  if (waypoints?.length) {
    params.set('waypoints', waypoints.map((w) => `${w.lat},${w.lng}`).join('|'));
  }
  return `https://www.google.com/maps/dir/?${params}`;
}

/** Closest point on a polyline to a given lat/lng */
export function nearestPointOnPath(
  lat: number, lng: number,
  path: Array<{ latitude: number; longitude: number }>,
): { latitude: number; longitude: number } {
  if (path.length === 0) return { latitude: lat, longitude: lng };
  let best = path[0];
  let bestDist = Infinity;
  for (const pt of path) {
    const d = Math.hypot(pt.latitude - lat, pt.longitude - lng);
    if (d < bestDist) { bestDist = d; best = pt; }
  }
  return best;
}
