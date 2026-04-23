import type {
  AppMode,
  PackageOption,
  RouteOfferResponse,
  VirtualStopResponse,
} from '../types/api';

export interface StopCandidate {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  note: string;
  walkMinutes: number;
}

type LatLngTuple = [number, number];

function dateAt(dayOffset: number, hour: number, minute: number) {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

const mockStopsCatalog: VirtualStopResponse[] = [
  {
    id: 1,
    name: 'Menemen Gar',
    stopType: 'PUBLIC',
    latitude: 38.6076,
    longitude: 27.0703,
    radiusMeters: 200,
    active: true,
  },
  {
    id: 2,
    name: 'Menemen Devlet Hastanesi',
    stopType: 'PUBLIC',
    latitude: 38.5991,
    longitude: 27.0775,
    radiusMeters: 180,
    active: true,
  },
  {
    id: 3,
    name: 'Cigli Koprualti',
    stopType: 'PUBLIC',
    latitude: 38.4962,
    longitude: 27.0742,
    radiusMeters: 180,
    active: true,
  },
  {
    id: 4,
    name: 'Cigli Itfaiye',
    stopType: 'PUBLIC',
    latitude: 38.4902,
    longitude: 27.0831,
    radiusMeters: 180,
    active: true,
  },
  {
    id: 5,
    name: 'Atasehir Kavsagi',
    stopType: 'PUBLIC',
    latitude: 38.4868,
    longitude: 27.0994,
    radiusMeters: 160,
    active: true,
  },
  {
    id: 6,
    name: 'Canakkale Asfalti',
    stopType: 'PUBLIC',
    latitude: 38.4841,
    longitude: 27.1128,
    radiusMeters: 160,
    active: true,
  },
  {
    id: 7,
    name: 'Naldoken Merkez',
    stopType: 'PUBLIC',
    latitude: 38.4766,
    longitude: 27.1768,
    radiusMeters: 180,
    active: true,
  },
  {
    id: 8,
    name: 'Bornova Metro',
    stopType: 'PUBLIC',
    latitude: 38.4667,
    longitude: 27.2145,
    radiusMeters: 180,
    active: true,
  },
  {
    id: 9,
    name: 'Ege Universitesi Hastane',
    stopType: 'PUBLIC',
    latitude: 38.4589,
    longitude: 27.2231,
    radiusMeters: 160,
    active: true,
  },
  {
    id: 10,
    name: 'Bornova Kampus',
    stopType: 'COMPANY',
    latitude: 38.4682,
    longitude: 27.2164,
    radiusMeters: 180,
    active: true,
    companyId: 1,
    companyName: 'Ege Teknoloji',
  },
  {
    id: 11,
    name: 'Cigli Aktarma',
    stopType: 'COMPANY',
    latitude: 38.4939,
    longitude: 27.0786,
    radiusMeters: 160,
    active: true,
    companyId: 1,
    companyName: 'Ege Teknoloji',
  },
  {
    id: 12,
    name: 'Anadolu Caddesi Giris',
    stopType: 'COMPANY',
    latitude: 38.4808,
    longitude: 27.1372,
    radiusMeters: 160,
    active: true,
    companyId: 1,
    companyName: 'Ege Teknoloji',
  },
];

function stop(name: string) {
  const entry = mockStopsCatalog.find((item) => item.name === name);
  if (!entry || entry.id == null) {
    throw new Error(`Mock stop missing: ${name}`);
  }
  return entry;
}

export const mockTransportRoutes: RouteOfferResponse[] = [
  {
    id: 101,
    context: 'INDIVIDUAL',
    driverName: 'Eymen Tunç',
    companyName: null,
    originStopId: stop('Cigli Koprualti').id!,
    originStopName: stop('Cigli Koprualti').name,
    originLatitude: stop('Cigli Koprualti').latitude,
    originLongitude: stop('Cigli Koprualti').longitude,
    destinationStopId: stop('Bornova Metro').id!,
    destinationStopName: stop('Bornova Metro').name,
    destinationLatitude: stop('Bornova Metro').latitude,
    destinationLongitude: stop('Bornova Metro').longitude,
    departureTime: dateAt(0, 8, 18),
    availableSeats: 2,
    companyOnly: false,
    notes: 'Sabah Bornova yonune giden paylasimli rota',
  },
  {
    id: 102,
    context: 'INDIVIDUAL',
    driverName: 'Ahmet Safak',
    companyName: null,
    originStopId: stop('Cigli Itfaiye').id!,
    originStopName: stop('Cigli Itfaiye').name,
    originLatitude: stop('Cigli Itfaiye').latitude,
    originLongitude: stop('Cigli Itfaiye').longitude,
    destinationStopId: stop('Ege Universitesi Hastane').id!,
    destinationStopName: stop('Ege Universitesi Hastane').name,
    destinationLatitude: stop('Ege Universitesi Hastane').latitude,
    destinationLongitude: stop('Ege Universitesi Hastane').longitude,
    departureTime: dateAt(0, 8, 26),
    availableSeats: 1,
    companyOnly: false,
    notes: 'Ege Universitesi tarafina sabah cikisi',
  },
  {
    id: 103,
    context: 'COMPANY',
    driverName: 'Yavuz Sakallı',
    companyName: 'Ege Teknoloji',
    originStopId: stop('Menemen Gar').id!,
    originStopName: stop('Menemen Gar').name,
    originLatitude: stop('Menemen Gar').latitude,
    originLongitude: stop('Menemen Gar').longitude,
    destinationStopId: stop('Bornova Kampus').id!,
    destinationStopName: stop('Bornova Kampus').name,
    destinationLatitude: stop('Bornova Kampus').latitude,
    destinationLongitude: stop('Bornova Kampus').longitude,
    departureTime: dateAt(0, 8, 5),
    availableSeats: 3,
    companyOnly: true,
    notes: 'Menemen - Cigli - Bornova sabah hatti',
  },
  {
    id: 104,
    context: 'COMPANY',
    driverName: 'Bilal Tekin',
    companyName: 'Ege Teknoloji',
    originStopId: stop('Menemen Devlet Hastanesi').id!,
    originStopName: stop('Menemen Devlet Hastanesi').name,
    originLatitude: stop('Menemen Devlet Hastanesi').latitude,
    originLongitude: stop('Menemen Devlet Hastanesi').longitude,
    destinationStopId: stop('Bornova Kampus').id!,
    destinationStopName: stop('Bornova Kampus').name,
    destinationLatitude: stop('Bornova Kampus').latitude,
    destinationLongitude: stop('Bornova Kampus').longitude,
    departureTime: dateAt(0, 8, 12),
    availableSeats: 2,
    companyOnly: true,
    notes: 'Cigli Itfaiye ve Canakkale Asfalti uzerinden Bornova kampus servisi',
  },
  {
    id: 105,
    context: 'COMPANY',
    driverName: 'Sena Soydan',
    companyName: 'Ege Teknoloji',
    originStopId: stop('Cigli Aktarma').id!,
    originStopName: stop('Cigli Aktarma').name,
    originLatitude: stop('Cigli Aktarma').latitude,
    originLongitude: stop('Cigli Aktarma').longitude,
    destinationStopId: stop('Bornova Kampus').id!,
    destinationStopName: stop('Bornova Kampus').name,
    destinationLatitude: stop('Bornova Kampus').latitude,
    destinationLongitude: stop('Bornova Kampus').longitude,
    departureTime: dateAt(0, 8, 20),
    availableSeats: 1,
    companyOnly: true,
    notes: 'Cigli cevresinden toplayip Bornova kampuse ilerleyen yakin rota',
  },
];

const routeCorridors: Record<number, string> = {
  101: 'cigli-bornova',
  102: 'cigli-bornova',
  103: 'cigli-bornova',
  104: 'cigli-bornova',
  105: 'cigli-bornova',
};

const routeWaypoints: Record<number, LatLngTuple[]> = {
  101: [
    [38.496171, 27.074274],
    [38.494639, 27.073319],
    [38.492501, 27.071831],
    [38.490585, 27.067653],
    [38.487822, 27.073841],
    [38.484946, 27.082034],
    [38.483771, 27.082136],
    [38.484447, 27.081186],
    [38.487685, 27.086071],
    [38.489883, 27.091922],
    [38.489767, 27.101067],
    [38.487727, 27.108021],
    [38.486224, 27.116764],
    [38.486102, 27.12465],
    [38.486128, 27.132243],
    [38.485317, 27.137877],
    [38.482488, 27.146959],
    [38.4811, 27.174634],
    [38.480818, 27.18217],
    [38.476999, 27.188665],
    [38.472319, 27.195208],
    [38.469672, 27.200244],
    [38.467211, 27.201511],
    [38.465534, 27.202246],
    [38.465436, 27.205574],
    [38.465265, 27.207841],
    [38.466427, 27.21282],
    [38.466655, 27.21433],
  ],
  102: [
    [38.49021, 27.083345],
    [38.489536, 27.088077],
    [38.488919, 27.091653],
    [38.490313, 27.09673],
    [38.488949, 27.103905],
    [38.486885, 27.111826],
    [38.486075, 27.120552],
    [38.486247, 27.127526],
    [38.485872, 27.134427],
    [38.483961, 27.142581],
    [38.480785, 27.162541],
    [38.481233, 27.179082],
    [38.479644, 27.18519],
    [38.474259, 27.191728],
    [38.47115, 27.198092],
    [38.466894, 27.202897],
    [38.460682, 27.206227],
    [38.456397, 27.206047],
    [38.456615, 27.2053],
    [38.456917, 27.207529],
    [38.458085, 27.210887],
    [38.458314, 27.214703],
    [38.458134, 27.218848],
    [38.457715, 27.223593],
    [38.457916, 27.223753],
    [38.458918, 27.223094],
  ],
  103: [
    [38.607566, 27.070295],
    [38.608078, 27.072804],
    [38.605884, 27.076124],
    [38.60438, 27.07793],
    [38.602196, 27.07807],
    [38.587941, 27.073228],
    [38.582148, 27.06937],
    [38.572479, 27.058349],
    [38.572196, 27.056142],
    [38.571181, 27.051083],
    [38.56301, 27.041156],
    [38.546056, 27.02615],
    [38.539109, 27.023192],
    [38.524631, 27.026682],
    [38.512058, 27.027432],
    [38.495179, 27.028136],
    [38.488256, 27.028879],
    [38.483513, 27.031709],
    [38.480189, 27.036109],
    [38.478185, 27.042036],
    [38.477914, 27.047654],
    [38.478929, 27.052712],
    [38.481532, 27.061888],
    [38.482529, 27.069121],
    [38.483238, 27.076719],
    [38.484979, 27.08168],
    [38.488696, 27.088157],
    [38.490313, 27.09673],
    [38.488949, 27.103905],
    [38.486885, 27.111826],
    [38.486075, 27.120552],
    [38.486247, 27.127526],
    [38.485872, 27.134427],
    [38.483961, 27.142581],
    [38.480785, 27.162541],
    [38.481233, 27.179082],
    [38.479644, 27.18519],
    [38.474259, 27.191728],
    [38.47115, 27.198092],
    [38.468594, 27.201186],
    [38.466269, 27.202001],
    [38.465394, 27.20267],
    [38.465407, 27.206555],
    [38.465241, 27.209615],
    [38.467051, 27.214035],
    [38.468234, 27.216427],
  ],
  104: [
    [38.599162, 27.077731],
    [38.599189, 27.075129],
    [38.600422, 27.074665],
    [38.600957, 27.074877],
    [38.601491, 27.075373],
    [38.602238, 27.076727],
    [38.601198, 27.07776],
    [38.586994, 27.072798],
    [38.579299, 27.06557],
    [38.57234, 27.057907],
    [38.571924, 27.055512],
    [38.570816, 27.049823],
    [38.55711, 27.035888],
    [38.544857, 27.025374],
    [38.536914, 27.023022],
    [38.522871, 27.027094],
    [38.507269, 27.027455],
    [38.49373, 27.028213],
    [38.487163, 27.029291],
    [38.482318, 27.032958],
    [38.479731, 27.03704],
    [38.478037, 27.042959],
    [38.477999, 27.048516],
    [38.479567, 27.054575],
    [38.481772, 27.063223],
    [38.482656, 27.071015],
    [38.483566, 27.078054],
    [38.485332, 27.082338],
    [38.489014, 27.088953],
    [38.490214, 27.09832],
    [38.488483, 27.105412],
    [38.486577, 27.113742],
    [38.486028, 27.122244],
    [38.486264, 27.129638],
    [38.485737, 27.135576],
    [38.483506, 27.143981],
    [38.480923, 27.169034],
    [38.481186, 27.179834],
    [38.478958, 27.186249],
    [38.473658, 27.19254],
    [38.470836, 27.198713],
    [38.468201, 27.201324],
    [38.465856, 27.20223],
    [38.4654, 27.203003],
    [38.465371, 27.207324],
    [38.465379, 27.210097],
    [38.467295, 27.214456],
    [38.468234, 27.216427],
  ],
  105: [
    [38.49422, 27.078796],
    [38.494328, 27.079777],
    [38.494418, 27.08273],
    [38.493107, 27.083478],
    [38.489366, 27.087963],
    [38.488878, 27.091422],
    [38.490185, 27.094973],
    [38.489341, 27.102628],
    [38.487216, 27.110092],
    [38.486144, 27.117915],
    [38.486149, 27.125738],
    [38.48602, 27.133209],
    [38.48503, 27.138946],
    [38.481031, 27.154095],
    [38.481188, 27.176803],
    [38.480488, 27.183262],
    [38.475041, 27.190908],
    [38.471653, 27.196882],
    [38.468983, 27.200942],
    [38.466895, 27.201642],
    [38.465439, 27.202388],
    [38.465427, 27.205932],
    [38.465328, 27.208244],
    [38.466819, 27.213537],
    [38.468152, 27.216594],
    [38.468234, 27.216427],
  ],
};

export function getMockTransportStops(mode: AppMode) {
  return mockStopsCatalog.filter((entry) => {
    if (mode === 'corporate') {
      return entry.companyId != null || entry.stopType === 'PUBLIC';
    }
    return entry.companyId == null;
  });
}

export function getMockTransportRoutes(mode: AppMode) {
  return mockTransportRoutes.filter((route) =>
    mode === 'corporate' ? route.context === 'COMPANY' : route.context === 'INDIVIDUAL',
  );
}

export function getRouteCorridor(route: RouteOfferResponse) {
  return routeCorridors[route.id] ?? `route-${route.id}`;
}

export function getRoutePath(route: RouteOfferResponse): LatLngTuple[] {
  if (route.routePath?.length) {
    return route.routePath.map((point) => [point.latitude, point.longitude]);
  }

  const points = routeWaypoints[route.id];
  if (points) {
    return points;
  }

  return [
    [route.originLatitude, route.originLongitude],
    [route.destinationLatitude, route.destinationLongitude],
  ];
}

function segmentLength(start: LatLngTuple, end: LatLngTuple) {
  return Math.hypot(end[0] - start[0], end[1] - start[1]);
}

function samplePath(path: LatLngTuple[], fraction: number): LatLngTuple {
  const segments = path.slice(0, -1).map((point, index) => ({
    start: point,
    end: path[index + 1],
    length: segmentLength(point, path[index + 1]),
  }));
  const totalLength = segments.reduce((sum, segment) => sum + segment.length, 0);
  let remaining = totalLength * fraction;

  for (const segment of segments) {
    if (remaining <= segment.length) {
      const ratio = segment.length === 0 ? 0 : remaining / segment.length;
      return [
        segment.start[0] + (segment.end[0] - segment.start[0]) * ratio,
        segment.start[1] + (segment.end[1] - segment.start[1]) * ratio,
      ];
    }
    remaining -= segment.length;
  }

  return path[path.length - 1];
}

export function getVirtualStopCandidates(route: RouteOfferResponse): StopCandidate[] {
  const path = getRoutePath(route);

  if (getRouteCorridor(route) === 'cigli-bornova') {
    const names = [
      'Cigli Koprualti bulusma',
      'Cigli Itfaiye sanal durak',
      'Canakkale Asfalti pickup',
    ];
    const notes = [
      'Kullanici konumuna en yakin ilk bulusma noktasi.',
      'Nazli Cigli Itfaiye tarafindan 3-4 dakikada binebilir.',
      'Ayni istikamete giden diger araclar icin de uygun.',
    ];
    const walks = [3, 4, 6];

    return [0.32, 0.42, 0.56].map((fraction, index) => {
      const [latitude, longitude] = samplePath(path, fraction);

      return {
        id: `${route.id}-${index}`,
        name: names[index],
        latitude,
        longitude,
        note: notes[index],
        walkMinutes: walks[index],
      };
    });
  }

  return [0.3, 0.55, 0.75].map((fraction, index) => {
    const [latitude, longitude] = samplePath(path, fraction);

    return {
      id: `${route.id}-${index}`,
      name: `Ara durak ${index + 1}`,
      latitude,
      longitude,
      note: 'Rota sabit kalir, surucuye yeni sapma eklenmez',
      walkMinutes: 2 + index,
    };
  });
}

export const packageOptions: PackageOption[] = [
  {
    id: 'coffee',
    name: 'Kahve Paketi',
    detail: 'Cold brew + kurabiye',
    price: 180,
  },
  {
    id: 'meal',
    name: 'Yemek Paketi',
    detail: 'Boyoz tabagi + icecek',
    price: 320,
  },
  {
    id: 'dessert',
    name: 'Tatli Paketi',
    detail: 'Izmir bomba + Turk kahvesi',
    price: 250,
  },
  {
    id: 'premium',
    name: 'Premium Paket',
    detail: 'Yemek + tatli + sofor destegi',
    price: 500,
    recommended: true,
  },
];
