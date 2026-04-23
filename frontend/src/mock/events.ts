import type { AppMode, EventResponse } from '../types/api';

function dateAt(dayOffset: number, hour: number, minute: number) {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

const chainEvents: EventResponse[] = [
  {
    id: 9901,
    title: 'Cars & Coffee Cigli',
    description: 'Cigli otopark bulusmasi ile baslayan, kisa sahil surusu ve kafe kapanisiyla biten araba bulusmasi.',
    imageUrl: 'https://picsum.photos/seed/cars-coffee-cigli/1200/800',
    eventDate: dateAt(1, 19, 0),
    capacity: 80,
    prepaidAmount: 180,
    venueId: 301,
    venueName: 'Cigli Atasehir Otoparki',
    context: 'INDIVIDUAL',
    visibility: 'PUBLIC',
    paymentMode: 'PREPAID',
    highlight: 'Araba bulusmasi',
    chainLabel: 'Cigli - Bostanli - Mavisehir',
    stages: [
      {
        id: 'car-1',
        title: 'Toplanma ve arac dizilimi',
        venue: 'Cigli Atasehir Otoparki',
        startTime: dateAt(1, 19, 0),
        endTime: dateAt(1, 19, 35),
        note: 'Araclar otoparkta hizalanir, ekipler tanisir.',
      },
      {
        id: 'car-2',
        title: 'Sahil turu',
        venue: 'Bostanli Sahil Hatti',
        startTime: dateAt(1, 19, 50),
        endTime: dateAt(1, 20, 25),
        note: 'Konvoy halinde kisa sahil surusu.',
      },
      {
        id: 'car-3',
        title: 'Kafe bulusmasi',
        venue: 'Mavisehir Kafe',
        startTime: dateAt(1, 20, 40),
        endTime: dateAt(1, 22, 0),
        note: 'Surus sonrasi sohbet ve kafe kapanisi.',
      },
    ],
  },
  {
    id: 9902,
    title: 'Halisaha Sonrasi Kafe',
    description: 'Bornova halisaha maci ile baslayan, mac cikisinda kafe sohbetiyle devam eden zincir etkinlik.',
    imageUrl: 'https://picsum.photos/seed/halisaha-kafe-bornova/1200/800',
    eventDate: dateAt(2, 20, 0),
    capacity: 24,
    prepaidAmount: 140,
    venueId: 302,
    venueName: 'Bornova Halisaha',
    context: 'INDIVIDUAL',
    visibility: 'PUBLIC',
    paymentMode: 'PREPAID',
    highlight: 'Spor + kafe',
    chainLabel: 'Bornova - Kucukpark',
    stages: [
      {
        id: 'pitch-1',
        title: 'Halisaha maci',
        venue: 'Bornova Halisaha',
        startTime: dateAt(2, 20, 0),
        endTime: dateAt(2, 21, 5),
        note: 'Takimlar kurulur ve mac oynanir.',
      },
      {
        id: 'pitch-2',
        title: 'Mac cikisi kafe',
        venue: 'Kucukpark Kafe',
        startTime: dateAt(2, 21, 20),
        endTime: dateAt(2, 22, 30),
        note: 'Mac sonrasi icecek ve sohbet bulusmasi.',
      },
    ],
  },
];

const mockEventCatalog: EventResponse[] = [
  {
    id: 9001,
    title: 'Kordon Networking Bulusmasi',
    description: 'Izmir ekipleri icin gun batiminda kisa eslesme ve acik hava networking akisi.',
    imageUrl: 'https://picsum.photos/seed/kordon-networking-izmir/1200/800',
    eventDate: dateAt(0, 19, 30),
    capacity: 40,
    prepaidAmount: 180,
    venueId: 201,
    venueName: 'Alsancak Kordon',
    context: 'INDIVIDUAL',
    visibility: 'PUBLIC',
    paymentMode: 'PREPAID',
  },
  {
    id: 9002,
    title: 'Bornova Acik Mikrofon',
    description: 'Kisa sunumlar, tanisma masalari ve mini performanslarla hizli aksiyon.',
    imageUrl: 'https://picsum.photos/seed/bornova-acik-mikrofon/1200/800',
    eventDate: dateAt(1, 20, 15),
    capacity: 60,
    prepaidAmount: 120,
    venueId: 202,
    venueName: 'Bornova Kucukpark',
    context: 'INDIVIDUAL',
    visibility: 'PUBLIC',
    paymentMode: 'PREPAID',
  },
  {
    id: 9003,
    title: 'Liderlik Semineri ve Ogle Masasi',
    description: 'Yoneticiler ve ekip liderleri icin kisa seminer, soru-cevap ve ogle yemegi akisi.',
    imageUrl: 'https://picsum.photos/seed/liderlik-semineri/1200/800',
    eventDate: dateAt(0, 11, 0),
    capacity: 72,
    prepaidAmount: 0,
    companyId: 1,
    companyName: 'Ege Teknoloji',
    venueId: 203,
    venueName: 'Bornova Kampus Konferans Salonu',
    context: 'COMPANY',
    visibility: 'COMPANY_ONLY',
    paymentMode: 'COMPANY',
    highlight: 'Seminer',
    chainLabel: 'Seminer + ogle yemegi',
    stages: [
      {
        id: 'corp-1',
        title: 'Karsilama kahvesi',
        venue: 'Bornova Kampus Fuaye',
        startTime: dateAt(0, 10, 30),
        endTime: dateAt(0, 11, 0),
        note: 'Katilan ekipler fuayede bulusur ve oturum oncesi hizli tanisma yapar.',
      },
      {
        id: 'corp-2',
        title: 'Liderlik semineri',
        venue: 'Konferans Salonu',
        startTime: dateAt(0, 11, 0),
        endTime: dateAt(0, 12, 10),
        note: 'Takim yonetimi, geri bildirim ve motivasyon basliklari ele alinir.',
      },
      {
        id: 'corp-3',
        title: 'Ogle masasi',
        venue: 'Kampus Yemek Alani',
        startTime: dateAt(0, 12, 20),
        endTime: dateAt(0, 13, 20),
        note: 'Seminer sonrasi departmanlar arasi karisik oturma duzeniyle ogle yemegi.',
      },
    ],
  },
  {
    id: 9004,
    title: 'Departman Ogle Yemegi',
    description: 'Farkli ekipleri bir araya getiren rahat formatta ogle yemegi ve tanisma masasi.',
    imageUrl: 'https://picsum.photos/seed/departman-ogle/1200/800',
    eventDate: dateAt(1, 12, 30),
    capacity: 40,
    prepaidAmount: 0,
    companyId: 1,
    companyName: 'Ege Teknoloji',
    venueId: 204,
    venueName: 'Mavisehir Teras Restoran',
    context: 'COMPANY',
    visibility: 'COMPANY_ONLY',
    paymentMode: 'COMPANY',
    highlight: 'Ogle yemegi',
    stages: [
      {
        id: 'lunch-1',
        title: 'Masa eslesmesi',
        venue: 'Mavisehir Teras Restoran',
        startTime: dateAt(1, 12, 30),
        endTime: dateAt(1, 12, 45),
        note: 'Departmanlar karisik oturur ve tanisma kartlari dagitilir.',
      },
      {
        id: 'lunch-2',
        title: 'Ortak ogle yemegi',
        venue: 'Teras salonu',
        startTime: dateAt(1, 12, 45),
        endTime: dateAt(1, 13, 40),
        note: 'Ekiplere acik serbest sohbet ve yoneticilerle masa rotasyonu.',
      },
    ],
  },
  {
    id: 9006,
    title: 'Sunum Kulubu ve Kahve Arasi',
    description: 'Kisa is sunumlari, sunum pratigi ve oturum sonunda toplu kahve molasi.',
    imageUrl: 'https://picsum.photos/seed/sunum-kulubu/1200/800',
    eventDate: dateAt(2, 16, 0),
    capacity: 28,
    prepaidAmount: 0,
    companyId: 1,
    companyName: 'Ege Teknoloji',
    venueId: 206,
    venueName: 'Bayrakli Toplanti Salonu',
    context: 'COMPANY',
    visibility: 'COMPANY_ONLY',
    paymentMode: 'COMPANY',
    highlight: 'Sunum kulubu',
    chainLabel: 'Sunum + kahve',
    stages: [
      {
        id: 'deck-1',
        title: 'Mini sunumlar',
        venue: 'Toplanti Salonu',
        startTime: dateAt(2, 16, 0),
        endTime: dateAt(2, 16, 50),
        note: 'Her ekip 5 dakikalik kisa sunumla guncel isini paylasir.',
      },
      {
        id: 'deck-2',
        title: 'Kahve arasi',
        venue: 'Salon fuaye alani',
        startTime: dateAt(2, 17, 0),
        endTime: dateAt(2, 17, 35),
        note: 'Sunum sonrasi geri bildirim ve ayakta networking oturumu.',
      },
    ],
  },
  {
    id: 9007,
    title: 'Yapay Zeka Verimlilik Atolyesi',
    description: 'Gunluk ofis akisini hizlandiracak AI araclari uzerine uygulamali kisa atolye.',
    imageUrl: 'https://picsum.photos/seed/ai-workshop-bornova/1200/800',
    eventDate: dateAt(3, 14, 0),
    capacity: 34,
    prepaidAmount: 0,
    companyId: 1,
    companyName: 'Ege Teknoloji',
    venueId: 207,
    venueName: 'Bornova Inovasyon Odasi',
    context: 'COMPANY',
    visibility: 'COMPANY_ONLY',
    paymentMode: 'COMPANY',
    highlight: 'Atolye',
    stages: [
      {
        id: 'ai-1',
        title: 'Arac tanitimi',
        venue: 'Inovasyon Odasi',
        startTime: dateAt(3, 14, 0),
        endTime: dateAt(3, 14, 35),
        note: 'Yazisma, ozetleme ve toplanti hazirligi icin kullanilan araclar tanitilir.',
      },
      {
        id: 'ai-2',
        title: 'Ekip uygulamasi',
        venue: 'Workshop masalari',
        startTime: dateAt(3, 14, 45),
        endTime: dateAt(3, 15, 30),
        note: 'Katilan ekipler kendi is akislari uzerinde kisa bir AI senaryosu dener.',
      },
    ],
  },
  {
    id: 9005,
    title: 'Bostanli Sabah Masasi',
    description: 'Kisa tanisma seansi, kahve bulusmasi ve gunun ilk toplantisi icin hafif baslangic.',
    imageUrl: 'https://picsum.photos/seed/bostanli-sabah/1200/800',
    eventDate: dateAt(3, 9, 0),
    capacity: 35,
    prepaidAmount: 90,
    venueId: 205,
    venueName: 'Bostanli Loft',
    context: 'INDIVIDUAL',
    visibility: 'PUBLIC',
    paymentMode: 'PREPAID',
  },
];

function dedupeEvents(events: EventResponse[]) {
  const map = new Map<number, EventResponse>();
  events.forEach((event) => {
    map.set(event.id, event);
  });
  return Array.from(map.values());
}

export function getMockEvents(mode: AppMode) {
  const scopedCatalog = mockEventCatalog.filter((event) =>
    mode === 'corporate' ? event.context === 'COMPANY' : event.context === 'INDIVIDUAL',
  );

  if (mode === 'corporate') {
    return scopedCatalog;
  }

  return dedupeEvents([...chainEvents, ...scopedCatalog]);
}

export function getMockEventById(eventId: number) {
  return dedupeEvents([
    ...chainEvents,
    ...mockEventCatalog,
  ]).find((event) => event.id === eventId);
}

export function getEventImage(event?: Pick<EventResponse, 'imageUrl' | 'title' | 'venueName' | 'companyName'>) {
  if (event?.imageUrl) {
    return event.imageUrl;
  }

  const key = [event?.title, event?.venueName, event?.companyName].filter(Boolean).join('-').toLowerCase() || 'izmir-event';
  return `https://picsum.photos/seed/${encodeURIComponent(key)}/1200/800`;
}
