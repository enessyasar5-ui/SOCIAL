declare global {
  interface Window {
    google?: any;
    __socialGoogleMapsPromise?: Promise<void>;
    __socialGoogleMapsInit?: () => void;
  }
}

const SCRIPT_ATTR = 'data-social-google-maps';

export function loadGoogleMaps(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Maps requires a browser'));
  }

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return Promise.reject(new Error('VITE_GOOGLE_MAPS_API_KEY is not configured'));
  }

  if (window.google?.maps?.Map) {
    return ensureLibraries();
  }

  if (window.__socialGoogleMapsPromise) {
    return window.__socialGoogleMapsPromise.then(ensureLibraries);
  }

  window.__socialGoogleMapsPromise = new Promise<void>((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(new Error('Google Maps script load timed out')), 10_000);

    window.__socialGoogleMapsInit = () => {
      window.clearTimeout(timeout);
      resolve();
    };

    const script = document.createElement('script');
    script.src =
      `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}` +
      `&language=tr&region=TR&libraries=geometry,routes,places` +
      `&loading=async&callback=__socialGoogleMapsInit`;
    script.async = true;
    script.defer = true;
    script.setAttribute(SCRIPT_ATTR, 'true');
    script.onerror = () => {
      window.clearTimeout(timeout);
      reject(new Error('Google Maps script failed to load'));
    };
    document.head.appendChild(script);
  });

  return window.__socialGoogleMapsPromise.then(ensureLibraries);
}

async function ensureLibraries() {
  const maps = window.google?.maps;
  if (!maps) {
    throw new Error('Google Maps SDK not available');
  }

  const needGeometry = !maps.geometry?.encoding;
  const needRoutes = !maps.DirectionsService || !maps.DirectionsRenderer;

  if (typeof maps.importLibrary === 'function') {
    if (needGeometry) {
      await maps.importLibrary('geometry');
    }
    if (needRoutes) {
      const routes = await maps.importLibrary('routes');
      maps.DirectionsService = maps.DirectionsService ?? routes.DirectionsService;
      maps.DirectionsRenderer = maps.DirectionsRenderer ?? routes.DirectionsRenderer;
    }
  }
}

export function decodeEncodedPolyline(encoded: string | null | undefined): Array<{ latitude: number; longitude: number }> {
  if (!encoded) return [];
  const maps = window.google?.maps;
  if (!maps?.geometry?.encoding) return [];
  const points: Array<{ lat: () => number; lng: () => number }> = maps.geometry.encoding.decodePath(encoded);
  return points.map((p) => ({ latitude: p.lat(), longitude: p.lng() }));
}
