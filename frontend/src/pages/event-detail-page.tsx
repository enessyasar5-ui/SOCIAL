import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { createReservation, fetchEventDetail } from '../lib/api';
import { pointsFromTl } from '../lib/points';
import { getEventImage } from '../mock/events';
import type { EventResponse, ReservationResponse } from '../types/api';

const TYPE_META: Record<string, { label: string; icon: string }> = {
  CONCERT: { label: 'Konser', icon: '🎵' },
  CAFE: { label: 'Kafe', icon: '☕' },
  SPORTS: { label: 'Spor', icon: '⚽' },
  NETWORKING: { label: 'Networking', icon: '🤝' },
  SEMINAR: { label: 'Seminer', icon: '🎓' },
  WORKSHOP: { label: 'Atölye', icon: '🛠' },
  OTHER: { label: 'Etkinlik', icon: '✨' },
};

function typeMeta(type?: string) {
  return (type && TYPE_META[type]) || TYPE_META.OTHER;
}

// Araçla katılım teşviki: en az 3 katılımcı taahhüdü karşılığı paket %50 indirimli.
const CAR_DISCOUNT_RATE = 0.5;
const MIN_CARPOOL_PLEDGE = 3;

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('tr-TR', { weekday: 'long', day: '2-digit', month: 'long' });
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

function stageWindow(startTime: string, endTime?: string) {
  const start = formatTime(startTime);
  if (!endTime) return start;
  return `${start} - ${formatTime(endTime)}`;
}

function tl(amount: number) {
  return `${Math.round(amount).toLocaleString('tr-TR')} TL`;
}

function isUserPaid(event: EventResponse) {
  return event.paymentMode === 'USER_PAID';
}

function fromPrice(event: EventResponse) {
  if (event.packages?.length) {
    return Math.min(...event.packages.map((pkg) => pkg.price));
  }
  return event.prepaidAmount;
}

function friendlyError(raw: string | undefined): string {
  const text = (raw ?? '').toLowerCase();
  if (text.includes('capacity is full')) return 'Etkinlik dolu, yer kalmadı.';
  if (text.includes('already has an active reservation')) return 'Bu etkinlik için zaten aktif bir rezervasyonun var.';
  if (text.includes('date has already passed')) return 'Etkinlik tarihi geçmiş.';
  if (text.includes('company membership')) return 'Bu kurumsal etkinlik için aktif şirket üyeliği gerekli.';
  if (text.includes('package must be selected')) return 'Lütfen bir paket seç.';
  if (text.includes('package not found')) return 'Seçilen paket bulunamadı, tekrar dene.';
  return raw && raw.length < 160 ? raw : 'Rezervasyon tamamlanamadı. Lütfen tekrar dene.';
}

export function EventDetailPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { eventId } = useParams();
  const id = Number(eventId);

  const detailQuery = useQuery({
    queryKey: ['event', id],
    queryFn: () => fetchEventDetail(id),
    enabled: Number.isFinite(id),
  });

  const event = detailQuery.data;
  const [selectedPackageId, setSelectedPackageId] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<ReservationResponse | null>(null);
  const [byCar, setByCar] = useState(false);

  useEffect(() => {
    if (!event?.packages?.length) {
      setSelectedPackageId(null);
      return;
    }
    const recommended = event.packages.find((pkg) => pkg.recommended) ?? event.packages[0];
    setSelectedPackageId((current) => current ?? recommended.id);
  }, [event]);

  const reserveMutation = useMutation({
    mutationFn: () => createReservation(id, selectedPackageId ?? undefined, byCar),
    onSuccess: async (reservation) => {
      setErrorMessage(null);
      setResult(reservation);
      await queryClient.invalidateQueries({ queryKey: ['reservations'] });
      await queryClient.invalidateQueries({ queryKey: ['event', id] });
    },
    onError: (err: unknown) => {
      const resp = (err as { response?: { data?: unknown } })?.response;
      const data = resp?.data;
      const raw = typeof data === 'string' ? data : (data as { message?: string })?.message;
      setErrorMessage(friendlyError(raw ?? (err as Error)?.message));
    },
  });

  const remaining = event?.remainingCapacity ?? (event ? event.capacity - (event.reservedCount ?? 0) : 0);
  const isFull = event ? remaining <= 0 : false;
  const userPaid = event ? isUserPaid(event) : false;
  const needsPackage = Boolean(event?.packages?.length);
  const selectedPackage = event?.packages?.find((pkg) => pkg.id === selectedPackageId) ?? null;
  const occupancyPercent = useMemo(() => {
    if (!event || event.capacity <= 0) return 0;
    return Math.min(100, Math.round(((event.reservedCount ?? 0) / event.capacity) * 100));
  }, [event]);

  if (detailQuery.isLoading) {
    return (
      <div className="rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] px-4 py-8 text-center text-sm text-[var(--altmetin)]">
        Etkinlik yükleniyor…
      </div>
    );
  }

  if (detailQuery.isError || !event) {
    return (
      <div className="space-y-4">
        <button type="button" className="text-sm font-medium text-[var(--altmetin)]" onClick={() => navigate('/events')}>
          &lt; Etkinlikler
        </button>
        <div className="rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] px-4 py-8 text-center text-sm text-[var(--altmetin)]">
          Etkinlik bulunamadı veya erişimin yok.
        </div>
      </div>
    );
  }

  const meta = typeMeta(event.type);
  const reserveDisabled = reserveMutation.isPending || isFull || (userPaid && needsPackage && selectedPackageId == null);

  return (
    <div className="space-y-5 pb-[132px]">
      <button type="button" className="text-sm font-medium text-[var(--altmetin)]" onClick={() => navigate('/events')}>
        &lt; Etkinlikler
      </button>

      {/* Hero */}
      <section className="overflow-hidden rounded-[18px] border border-[var(--kenar)] bg-[var(--kart)]">
        <div className="relative h-[210px]">
          <img src={getEventImage(event)} alt={event.title} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[rgba(28,26,23,0.85)] via-[rgba(28,26,23,0.2)] to-transparent" />
          <span className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full bg-[rgba(28,26,23,0.55)] px-3 py-1 text-xs text-white">
            {meta.icon} {meta.label}
          </span>
          <div className="absolute bottom-4 left-4 right-4">
            <h1 className="text-[23px] font-semibold leading-tight text-white">{event.title}</h1>
          </div>
        </div>
      </section>

      {/* NE ZAMAN */}
      <section className="flex items-center gap-3 rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] p-4">
        <span className="text-2xl">🗓️</span>
        <div>
          <p className="text-sm font-semibold text-[var(--baslik)]">{formatDate(event.eventDate)}</p>
          <p className="text-sm text-[var(--altmetin)]">{formatTime(event.eventDate)}</p>
        </div>
      </section>

      {/* NEREDE */}
      <section className="rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] p-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl">📍</span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[var(--baslik)]">{event.venueName ?? event.companyName ?? 'Platform'}</p>
            <p className="text-xs text-[var(--altmetin)]">Etkinlik mekânı</p>
          </div>
        </div>
      </section>

      {/* GİREBİLİR MİYİM (gerçek doluluk) */}
      <section className="space-y-2 rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-[var(--altmetin)]">Doluluk</span>
          <span className={`font-semibold ${isFull ? 'text-[var(--kiremit)]' : 'text-[var(--baslik)]'}`}>
            {isFull ? 'Dolu' : `${remaining} yer kaldı`}
          </span>
        </div>
        <div className="h-2 rounded-full bg-[var(--kenar)]">
          <div
            className={`h-2 rounded-full ${isFull ? 'bg-[var(--kiremit)]' : 'bg-[var(--adacayi)]'}`}
            style={{ width: `${occupancyPercent}%` }}
          />
        </div>
        <p className="text-xs text-[var(--altmetin)]">{event.reservedCount ?? 0} / {event.capacity} kişi kayıtlı</p>
      </section>

      {/* Açıklama */}
      <section className="space-y-2">
        <h2 className="text-[17px] font-semibold text-[var(--baslik)]">Etkinlik hakkında</h2>
        <p className="text-sm leading-relaxed text-[var(--altmetin)]">{event.description}</p>
      </section>

      {/* Akış planı (etkinlik aşamaları; çok mekânlı zincirde "Zincir" rozeti) */}
      {event.stages?.length ? (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="text-[17px] font-semibold text-[var(--baslik)]">Akış planı</h2>
            {event.chainLabel ? (
              <span className="rounded-full bg-[var(--kiremit)] px-2.5 py-0.5 text-[10px] font-semibold text-white">Zincir</span>
            ) : null}
          </div>
          {event.chainLabel ? <p className="-mt-1 text-sm text-[var(--altmetin)]">{event.chainLabel}</p> : null}

          <div className="space-y-0">
            {event.stages.map((stage, index) => {
              const last = index === event.stages!.length - 1;
              return (
                <div key={stage.id} className="flex gap-3">
                  {/* Zaman çizgisi */}
                  <div className="flex flex-col items-center">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--kiremit)] text-xs font-semibold text-white">
                      {index + 1}
                    </span>
                    {!last ? <span className="my-1 w-0.5 flex-1 bg-[var(--kenar)]" /> : null}
                  </div>

                  <div className={`min-w-0 flex-1 ${last ? '' : 'pb-4'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <strong className="text-sm font-semibold text-[var(--baslik)]">{stage.title}</strong>
                      <span className="shrink-0 text-xs text-[var(--altmetin)]">{stageWindow(stage.startTime, stage.endTime)}</span>
                    </div>
                    {stage.venue ? <p className="text-sm text-[var(--baslik)]">{stage.venue}</p> : null}
                    {stage.note ? <p className="text-sm text-[var(--altmetin)]">{stage.note}</p> : null}
                    {stage.transfer ? <p className="mt-1 text-xs text-[var(--adacayi)]">↪ {stage.transfer}</p> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* HANGİ PAKET (kullanıcı ödemeli) */}
      {userPaid && needsPackage ? (
        <section className="space-y-3">
          <div className="space-y-1">
            <h2 className="text-[17px] font-semibold text-[var(--baslik)]">Paket seç</h2>
            <p className="text-sm text-[var(--altmetin)]">Ödeme şimdi alınır, etkinlikte kullanırsın</p>
          </div>

          {/* Araçla katılım teşviki */}
          <button
            type="button"
            onClick={() => setByCar((v) => !v)}
            className={`w-full rounded-[16px] border p-4 text-left transition ${
              byCar ? 'border-[var(--adacayi)] bg-[rgba(122,139,118,0.12)]' : 'border-[var(--kenar)] bg-[var(--kart)]'
            }`}
          >
            <div className="flex items-start gap-3">
              <span className="text-2xl">🚗</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <strong className="text-sm font-semibold text-[var(--baslik)]">Arabamla geleceğim</strong>
                  <span className="rounded-full bg-[var(--adacayi)] px-2 py-0.5 text-[10px] font-bold text-white">%50 indirim</span>
                </div>
                <p className="mt-0.5 text-xs text-[var(--altmetin)]">(en az {MIN_CARPOOL_PLEDGE} katılımcı almalısınız)</p>
              </div>
              <span className={`mt-1 flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition ${byCar ? 'bg-[var(--adacayi)]' : 'bg-[var(--kenar)]'}`}>
                <span className={`block h-5 w-5 rounded-full bg-white shadow transition ${byCar ? 'translate-x-4' : ''}`} />
              </span>
            </div>
          </button>

          {event.packages!.map((pkg) => {
            const active = pkg.id === selectedPackageId;
            return (
              <button
                key={pkg.id}
                type="button"
                onClick={() => setSelectedPackageId(pkg.id)}
                className={`w-full rounded-[16px] border p-4 text-left transition ${
                  active ? 'border-[var(--kiremit)] bg-[rgba(217,108,74,0.06)]' : 'border-[var(--kenar)] bg-[var(--kart)]'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <strong className="text-sm font-semibold text-[var(--baslik)]">{pkg.name}</strong>
                      {pkg.recommended ? (
                        <span className="rounded-full border border-[var(--kiremit)] px-2 py-0.5 text-[10px] font-semibold text-[var(--kiremit)]">Önerilen</span>
                      ) : null}
                    </div>
                    {pkg.description ? <p className="text-sm text-[var(--altmetin)]">{pkg.description}</p> : null}
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <div className="text-right">
                      {byCar ? <span className="block text-[11px] text-[var(--altmetin)] line-through">{tl(pkg.price)}</span> : null}
                      <span className="text-sm font-semibold text-[var(--baslik)]">{tl(byCar ? pkg.price * CAR_DISCOUNT_RATE : pkg.price)}</span>
                      <span className="block text-[11px] text-[var(--altmetin)]">{pointsFromTl(byCar ? pkg.price * CAR_DISCOUNT_RATE : pkg.price)}</span>
                    </div>
                    <span className={`h-5 w-5 rounded-full border-2 ${active ? 'border-[var(--kiremit)] bg-[var(--kiremit)]' : 'border-[var(--kenar)]'}`} />
                  </div>
                </div>
              </button>
            );
          })}
        </section>
      ) : null}

      {/* Kurumsal sponsorlu */}
      {!userPaid ? (
        <section className="rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] p-4">
          <div className="flex items-center justify-between gap-3">
            <strong className="text-sm font-semibold text-[var(--baslik)]">Şirket kapsamı</strong>
            <span className="rounded-full border border-[var(--adacayi)] px-3 py-1 text-xs font-semibold text-[var(--adacayi)]">Dahil</span>
          </div>
          <p className="mt-2 text-sm text-[var(--altmetin)]">Bu etkinlikte ödeme kullanıcıdan alınmaz; katılım şirket planına dahildir.</p>
        </section>
      ) : null}

      {/* Sonuç */}
      {result ? (
        <section
          className={`rounded-[16px] border p-4 ${
            result.paymentRequired ? 'border-[var(--kiremit)] bg-[rgba(217,108,74,0.06)]' : 'border-[var(--adacayi)] bg-[rgba(122,139,118,0.08)]'
          }`}
        >
          <strong className="text-sm font-semibold text-[var(--baslik)]">
            {result.paymentRequired ? 'Rezervasyon oluşturuldu · ödeme bekliyor' : 'Rezervasyon onaylandı'}
          </strong>
          <div className="mt-2 space-y-1 text-sm text-[var(--altmetin)]">
            {result.packageName ? <p>Paket: {result.packageName}</p> : null}
            {result.arrivalByCar ? (
              <p className="text-[var(--adacayi)]">🚗 Araçla katılım · %50 indirim uygulandı (en az {MIN_CARPOOL_PLEDGE} katılımcı taahhüdü)</p>
            ) : null}
            {result.paymentRequired ? (
              <p>Ödenecek tutar: <span className="font-semibold text-[var(--baslik)]">{tl(result.amountToPay)} / {pointsFromTl(result.amountToPay)}</span></p>
            ) : (
              <p>Durum: {result.status}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => navigate('/events')}
            className="mt-3 h-11 w-full rounded-[12px] border border-[var(--kenar)] bg-[var(--zemin)] text-sm font-semibold text-[var(--baslik)]"
          >
            Etkinliklere dön
          </button>
        </section>
      ) : null}

      {errorMessage ? (
        <p className="rounded-[12px] border border-[var(--kiremit)]/30 bg-[var(--kart)] px-3 py-2 text-sm text-[var(--kiremit)]">{errorMessage}</p>
      ) : null}

      {/* Sabit alt CTA (sonuç yokken) — alt navigasyonun üstünde */}
      {!result ? (
        <div className="fixed bottom-[52px] left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-[var(--kenar)] bg-[var(--zemin)]/95 px-4 py-3 backdrop-blur">
          <div className="flex items-center gap-3">
            {userPaid ? (
              <div className="shrink-0">
                <p className="text-[11px] text-[var(--altmetin)]">
                  {selectedPackage ? selectedPackage.name : 'Tutar'}{byCar ? ' · %50' : ''}
                </p>
                <p className="text-[17px] font-bold leading-none text-[var(--baslik)]">
                  {selectedPackage
                    ? tl(byCar ? selectedPackage.price * CAR_DISCOUNT_RATE : selectedPackage.price)
                    : `${tl(byCar ? fromPrice(event) * CAR_DISCOUNT_RATE : fromPrice(event))}'den`}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--altmetin)]">
                  {selectedPackage
                    ? pointsFromTl(byCar ? selectedPackage.price * CAR_DISCOUNT_RATE : selectedPackage.price)
                    : `${pointsFromTl(byCar ? fromPrice(event) * CAR_DISCOUNT_RATE : fromPrice(event))}'dan`}
                </p>
              </div>
            ) : null}
            <button
              type="button"
              disabled={reserveDisabled}
              onClick={() => reserveMutation.mutate()}
              className="h-[50px] flex-1 rounded-[14px] bg-[var(--kiremit)] text-base font-bold text-white disabled:opacity-50"
            >
              {isFull
                ? 'Etkinlik dolu'
                : reserveMutation.isPending
                  ? 'Rezervasyon yapılıyor…'
                  : userPaid
                    ? 'Rezerve et'
                    : 'Katılımı onayla'}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
