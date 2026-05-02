import type {
  AppMode,
  PackageOption,
  RouteOfferResponse,
  VirtualStopResponse,
} from '../types/api';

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
