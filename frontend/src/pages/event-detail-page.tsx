import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { createReservation, fetchEventDetail } from '../lib/api';
import { getEventImage, getMockEventById } from '../mock/events';
import { packageOptions } from '../mock/transport';
import { useAppStore } from '../store/app-store';

function formatStageWindow(startTime: string, endTime?: string) {
  const start = new Date(startTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  if (!endTime) {
    return start;
  }

  const end = new Date(endTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  return `${start} - ${end}`;
}

export function EventDetailPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { eventId } = useParams();
  const mode = useAppStore((state) => state.mode);
  const [selectedPackage, setSelectedPackage] = useState(packageOptions[0].id);
  const [message, setMessage] = useState<string | null>(null);

  const fallbackEvent = eventId ? getMockEventById(Number(eventId)) : undefined;

  const detailQuery = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => fetchEventDetail(Number(eventId)),
    enabled: Boolean(eventId) && !fallbackEvent,
    retry: 1,
  });

  const reserveMutation = useMutation({
    mutationFn: () => createReservation(Number(eventId)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reservations'] });
      navigate('/events', {
        state: {
          message:
            mode === 'corporate'
              ? 'Kurumsal katilim kaydi olusturuldu. Kullanicidan odeme alinmadi.'
              : 'Rezervasyon olusturuldu. Paket secimi mobil akista saklandi.',
        },
      });
    },
    onError: () => {
      if (fallbackEvent) {
        navigate('/events', {
          state: {
            message:
              mode === 'corporate'
                ? 'Demo modunda kurumsal katilim akisi gosterildi. Odeme kullanicidan alinmiyor.'
                : 'Demo modunda rezervasyon akisi gosterildi. Backend baglandiginda kayit olusacak.',
          },
        });
        return;
      }
      setMessage(
        mode === 'corporate'
          ? 'Katilim tamamlanamadi. Etkinlik dolu olabilir.'
          : 'Rezervasyon tamamlanamadi. Etkinlik dolu olabilir.',
      );
    },
  });

  const event = detailQuery.data ?? fallbackEvent;
  const selectedPackageOption = packageOptions.find((item) => item.id === selectedPackage);

  const occupancy = useMemo(() => {
    if (!event) {
      return 35;
    }
    return Math.min(92, 38 + ((event.id * 13) % 40));
  }, [event]);

  if (!event) {
    return (
      <div className="rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] px-4 py-8 text-center text-sm text-[var(--altmetin)]">
        Etkinlik detayi yukleniyor...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <button
        type="button"
        className="text-sm font-medium text-[var(--altmetin)]"
        onClick={() => navigate('/events')}
      >
        &lt; Etkinlik Detayi
      </button>

      <section className="overflow-hidden rounded-[18px] border border-[var(--kenar)] bg-[var(--kart)]">
        <div className="relative h-[180px]">
          <img
            src={getEventImage(event)}
            alt={event.title}
            className={`h-full w-full object-cover ${mode === 'corporate' ? 'grayscale-[0.18] saturate-[0.74] brightness-[0.88]' : ''}`}
          />
          <div
            className={`absolute inset-0 ${
              mode === 'corporate'
                ? 'bg-gradient-to-t from-[rgba(28,42,58,0.86)] via-[rgba(28,42,58,0.28)] to-transparent'
                : 'bg-gradient-to-t from-[rgba(28,26,23,0.78)] via-[rgba(28,26,23,0.22)] to-transparent'
            }`}
          />
          <div className="absolute left-4 right-4 top-4 flex items-start justify-between gap-3">
            {event.highlight ? (
              <p className="rounded-full bg-[rgba(28,26,23,0.56)] px-3 py-1 text-xs uppercase tracking-[0.02em] text-white">{event.highlight}</p>
            ) : <span />}
            <span className="rounded-full bg-[rgba(249,246,240,0.94)] px-3 py-1 text-xs font-semibold text-[var(--baslik)]">
              {mode === 'corporate' ? 'Sirket dahil' : `${packageOptions[0].price} TL'den baslar`}
            </span>
          </div>
          <div className="absolute bottom-4 left-4 right-4 space-y-2">
            <h1 className="text-[22px] font-semibold text-white">{event.title}</h1>
            <div className="flex flex-wrap gap-2 text-xs text-white">
              <span className="rounded-full border border-white/30 bg-[rgba(28,26,23,0.3)] px-3 py-1">
                {event.venueName ?? event.companyName ?? 'Platform'}
              </span>
              <span className="rounded-full border border-white/30 bg-[rgba(28,26,23,0.3)] px-3 py-1">
                {new Date(event.eventDate).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' })}{' '}
                {new Date(event.eventDate).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
              </span>
              {event.stages?.length ? (
                <span className="rounded-full border border-white/30 bg-[rgba(217,108,74,0.84)] px-3 py-1 font-semibold text-white">
                  Zincir etkinlik
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="space-y-3 p-4">
          <div className="space-y-1 text-sm text-[var(--altmetin)]">
            <p>
              {Math.round((occupancy / 100) * event.capacity)} / {event.capacity} kisi doldu
            </p>
          </div>
          <div className="h-2 rounded-full bg-[var(--kenar)]">
            <div className="h-2 rounded-full bg-[var(--kiremit)]" style={{ width: `${occupancy}%` }} />
          </div>
          <p className="text-sm text-[var(--altmetin)]">{event.description}</p>
        </div>
      </section>

      {event.stages?.length ? (
        <section className="space-y-3">
          <div className="space-y-1">
            <h2 className="text-[18px] font-semibold text-[var(--baslik)]">Akis plani</h2>
            <p className="text-sm text-[var(--altmetin)]">{event.chainLabel ?? `${event.stages.length} adimli program`}</p>
          </div>

          {event.stages.map((stage, index) => (
            <article key={stage.id} className="rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--kiremit)] text-xs font-semibold text-white">
                  {index + 1}
                </span>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-3">
                    <strong className="text-sm font-semibold text-[var(--baslik)]">{stage.title}</strong>
                    <span className="text-xs text-[var(--altmetin)]">{formatStageWindow(stage.startTime, stage.endTime)}</span>
                  </div>
                  <p className="text-sm text-[var(--baslik)]">{stage.venue}</p>
                  <p className="text-sm text-[var(--altmetin)]">{stage.note}</p>
                  {stage.transfer ? <p className="text-xs text-[var(--altmetin)]">Gecis: {stage.transfer}</p> : null}
                </div>
              </div>
            </article>
          ))}
        </section>
      ) : null}

      {mode === 'corporate' ? (
        <section className="space-y-3">
          <div className="space-y-1">
            <h2 className="text-[18px] font-semibold text-[var(--baslik)]">Kurumsal katilim</h2>
            <p className="text-sm text-[var(--altmetin)]">Bu akista odeme kullanicidan alinmaz</p>
          </div>

          <div className="rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] p-4">
            <div className="flex items-center justify-between gap-3">
              <strong className="text-sm font-semibold text-[var(--baslik)]">Sirket kapsami</strong>
              <span className="rounded-full border border-[var(--adacayi)] px-3 py-1 text-xs font-semibold text-[var(--adacayi)]">
                Dahil
              </span>
            </div>

            <p className="mt-3 text-sm text-[var(--altmetin)]">
              Katilim, ikram ve gerekiyorsa transfer destegi sirket planina gore onaylanir.
            </p>

            <div className="mt-4 space-y-2 border-t border-[var(--kenar)] pt-3 text-sm text-[var(--baslik)]">
              <div className="flex items-center justify-between">
                <span>Katilim kaydi</span>
                <span>Dahil</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Ikram plani</span>
                <span>Dahil</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Transfer koordinasyonu</span>
                <span>Gerekirse</span>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="space-y-3">
          <div className="space-y-1">
            <h2 className="text-[18px] font-semibold text-[var(--baslik)]">Pesin Paket Sec</h2>
            <p className="text-sm text-[var(--altmetin)]">Odeme simdi, etkinlikte harca</p>
          </div>

          {packageOptions.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`w-full rounded-[16px] border p-4 text-left ${
                selectedPackage === item.id
                  ? 'border-[var(--kiremit)] bg-[var(--kart)]'
                  : 'border-[var(--kenar)] bg-[var(--kart)]'
              }`}
              onClick={() => setSelectedPackage(item.id)}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <strong className="text-sm font-semibold text-[var(--baslik)]">{item.name}</strong>
                    {item.recommended ? (
                      <span className="rounded-full border border-[var(--kiremit)] px-2 py-0.5 text-[10px] font-semibold text-[var(--kiremit)]">
                        Onerilen
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm text-[var(--altmetin)]">{item.detail}</p>
                </div>
                <span className="text-sm font-semibold text-[var(--baslik)]">{item.price} TL</span>
              </div>
            </button>
          ))}
        </section>
      )}

      <section className="grid grid-cols-3 gap-2">
        <div className="rounded-[14px] border border-[var(--kenar)] bg-[var(--kart)] px-3 py-3">
          <p className="text-[11px] text-[var(--altmetin)]">Mekan</p>
          <strong className="mt-1 block text-sm font-semibold text-[var(--baslik)]">
            {event.venueName ?? event.companyName ?? 'Platform'}
          </strong>
        </div>
        <div className="rounded-[14px] border border-[var(--kenar)] bg-[var(--kart)] px-3 py-3">
          <p className="text-[11px] text-[var(--altmetin)]">{mode === 'corporate' ? 'Kapsam' : 'Paket'}</p>
          <strong className="mt-1 block text-sm font-semibold text-[var(--baslik)]">
            {mode === 'corporate' ? 'Sirket dahil' : selectedPackageOption?.name ?? 'Secim yok'}
          </strong>
        </div>
        <div className="rounded-[14px] border border-[var(--kenar)] bg-[var(--kart)] px-3 py-3">
          <p className="text-[11px] text-[var(--altmetin)]">Kalan</p>
          <strong className="mt-1 block text-sm font-semibold text-[var(--baslik)]">
            {Math.max(event.capacity - Math.round((occupancy / 100) * event.capacity), 1)} yer
          </strong>
        </div>
      </section>

      <p className="text-sm text-[var(--altmetin)]">
        {mode === 'corporate'
          ? 'Ikram ve transfer destegi sirket planina gore dahil edilir.'
          : 'Premium pakette sofor destegi dahildir'}
      </p>
      {message ? <div className="text-sm text-[var(--altmetin)]">{message}</div> : null}

      <button
        type="button"
        className={`h-[42px] w-full rounded-[14px] text-sm font-semibold ${
          mode === 'corporate'
            ? 'border border-[var(--corp-accent)] bg-[rgba(42,74,106,0.16)] text-[var(--baslik)]'
            : 'bg-[var(--kiremit)] text-white'
        }`}
        onClick={() => reserveMutation.mutate()}
        disabled={reserveMutation.isPending}
      >
        {reserveMutation.isPending
          ? mode === 'corporate'
            ? 'Katilim hazirlaniyor...'
            : 'Rezervasyon hazirlaniyor...'
          : mode === 'corporate'
            ? 'Katilimi onayla'
            : 'Mobil rezervasyonu tamamla'}
      </button>
    </div>
  );
}
