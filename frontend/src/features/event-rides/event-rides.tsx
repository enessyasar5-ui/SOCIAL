import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { useT } from '../../lib/i18n';
import { useFeature } from '../../lib/features';

/**
 * Etkinliğe birlikte git (özellik: event-rides, docs/features/README.md).
 * Etkinlik sayfasında bu etkinliğe giden sürüşleri listeler; "Bu sürücüyle git" ulaşım ekranını
 * hedef = etkinlik yeri olarak açar ve sürücü aramasını başlatır (aynı güvenli durak kuralları geçerli).
 */
type EventRide = {
  routeOfferId: number;
  driverFirstName?: string | null;
  departureTime?: string | null;
  remainingSeats: number;
  originName?: string | null;
  active: boolean;
  destinationLatitude?: number | null;
  destinationLongitude?: number | null;
};

export function EventRides({ eventId }: { eventId: number }) {
  const t = useT();
  const navigate = useNavigate();
  const enabled = useFeature('event-rides');
  const query = useQuery({
    queryKey: ['event-rides', eventId],
    queryFn: async () => (await api.get<EventRide[]>(`/api/events/${eventId}/rides`)).data,
    enabled,
  });
  const rides = query.data ?? [];
  if (!enabled || rides.length === 0) return null;

  return (
    <section className="space-y-2 rounded-[18px] border border-[var(--kenar)] bg-[var(--kart)] p-4">
      <p className="text-sm font-semibold text-[var(--baslik)]">{t('Bu etkinliğe giden sürücüler')}</p>
      {rides.map((ride) => (
        <div key={ride.routeOfferId} className="flex items-center gap-3 rounded-[14px] bg-[var(--zemin)] p-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-[var(--baslik)]">
              {ride.driverFirstName ?? t('Sürücü')}
              {ride.active ? <span className="ml-2 text-[11px] font-medium text-[var(--ana-metin)]">{t('yolda')}</span> : null}
            </p>
            <p className="truncate text-[11px] text-[var(--altmetin)]">
              {[ride.originName, ride.departureTime ? new Date(ride.departureTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : null]
                .filter(Boolean).join(' · ')}
              {' · '}{t('{n} boş koltuk', { n: ride.remainingSeats })}
            </p>
          </div>
          {ride.destinationLatitude != null && ride.destinationLongitude != null && (
            <button
              type="button"
              onClick={() => navigate(`/transport?to=${ride.destinationLatitude},${ride.destinationLongitude}`)}
              className="shrink-0 rounded-[12px] bg-[var(--ana)] px-3 py-2 text-xs font-semibold text-[var(--ana-yazi)]"
            >
              {t('Bu sürücüyle git')}
            </button>
          )}
        </div>
      ))}
    </section>
  );
}
