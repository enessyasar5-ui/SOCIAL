interface Coordinate {
  latitude: number;
  longitude: number;
}

function coordinateParam(point: Coordinate) {
  return `${point.latitude},${point.longitude}`;
}

export function buildGoogleMapsSearchUrl(point: Coordinate, label?: string) {
  const params = new URLSearchParams({
    api: '1',
    query: coordinateParam(point),
  });

  if (label) {
    params.set('query', `${coordinateParam(point)} (${label})`);
  }

  return `https://www.google.com/maps/search/?${params.toString()}`;
}

export function buildGoogleMapsDirectionsUrl(options: {
  origin?: Coordinate;
  destination: Coordinate;
  waypoints?: Coordinate[];
  navigate?: boolean;
  avoidHighways?: boolean;
  avoidTolls?: boolean;
}) {
  const params = new URLSearchParams({
    api: '1',
    destination: coordinateParam(options.destination),
    travelmode: 'driving',
  });

  if (options.origin) {
    params.set('origin', coordinateParam(options.origin));
  }

  if (options.navigate !== false) {
    params.set('dir_action', 'navigate');
  }

  if (options.waypoints?.length) {
    params.set(
      'waypoints',
      options.waypoints.map((point) => coordinateParam(point)).join('|'),
    );
  }

  const avoidValues = [
    options.avoidHighways ? 'highways' : null,
    options.avoidTolls ? 'tolls' : null,
  ].filter(Boolean);

  if (avoidValues.length) {
    params.set('avoid', avoidValues.join(','));
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
