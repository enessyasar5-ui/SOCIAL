import { useEffect, useRef, useState } from 'react';
import { POINT_BRAND, formatPoints } from '../../lib/points';
import { useT } from '../../lib/i18n';
import type { DriverProfileResponse } from '../../types/api';

const REWARD_CATALOG = {
  fuel: [
    { id: 'f1', title: 'Opet %5 İndirim', points: 200, available: true },
    { id: 'f2', title: 'Shell 50 TL Kupon', points: 350, available: true },
    { id: 'f3', title: 'BP Özel Fırsatı', points: 500, available: false },
  ],
  wash: [
    { id: 'w1', title: 'Standart Yıkama', points: 150, available: true },
    { id: 'w2', title: 'Full Detay', points: 400, available: false },
  ],
  venue: [
    { id: 'v1', title: 'Kahve %10 İndirim', points: 80, available: true },
    { id: 'v2', title: 'Restoran Kuponu', points: 250, available: true },
    { id: 'v3', title: 'Sinema Bileti', points: 600, available: false },
  ],
};

type Tab = 'fuel' | 'wash' | 'venue';

function AnimatedCounter({ target }: { target: number }) {
  const [value, setValue] = useState(0);
  const ref = useRef(false);

  useEffect(() => {
    if (ref.current) return;
    ref.current = true;
    const duration = 1200;
    const start = performance.now();
    function step(now: number) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }, [target]);

  return <span>{value.toLocaleString('tr-TR')}</span>;
}

interface Props {
  driverProfile: DriverProfileResponse | null | undefined;
  onBack: () => void;
}

export function RewardsView({ driverProfile, onBack }: Props) {
  const t = useT();
  const [tab, setTab] = useState<Tab>('fuel');
  const points = driverProfile?.rewardPointBalance ?? 0;

  function haptic() { navigator.vibrate?.(8); }

  const items = REWARD_CATALOG[tab];

  return (
    <div className="fixed top-0 bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] flex flex-col overflow-auto bg-[var(--zemin)] pb-[64px]" style={{ zIndex: 10 }}>
      {/* Header */}
      <div className="flex items-center gap-3 bg-[var(--kart)] px-4 pb-3 pt-12 shadow-sm">
        <button onClick={onBack} className="text-sm text-[var(--altmetin)]">{t('← Geri')}</button>
        <p className="text-base font-semibold text-[var(--baslik)]">{t('{POINT_BRAND} & Ödüller', { POINT_BRAND })}</p>
      </div>

      {/* Points counter */}
      <div className="flex flex-col items-center py-8">
        <p className="text-5xl font-extrabold tabular-nums text-[var(--baslik)]">
          <AnimatedCounter target={points} />
        </p>
        <p className="mt-1 text-sm text-[var(--altmetin)]">{t('toplam {POINT_BRAND}', { POINT_BRAND })}</p>
        <p className="mt-1 text-xs text-[var(--altmetin)]">
          {t('Toplam kazanılan: {earned} · Harcanan: {spent}', { earned: driverProfile?.totalRewardPointsEarned ?? 0, spent: driverProfile?.totalRewardPointsSpent ?? 0 })}
        </p>
      </div>

      {/* Tab bar */}
      <div className="mx-4 mb-4 flex overflow-hidden rounded-2xl border border-[var(--kenar)]">
        {([['fuel', 'Yakıt'], ['wash', 'Yıkama'], ['venue', 'Mekanlar']] as const).map(([key, label]) => (
          <button
            key={key}
            onClick={() => { haptic(); setTab(key); }}
            className={`flex-1 py-2.5 text-sm font-medium ${
              tab === key ? 'bg-[var(--kiremit)] text-white' : 'bg-[var(--kart)] text-[var(--altmetin)]'
            }`}
          >
            {t(label)}
          </button>
        ))}
      </div>

      {/* Reward grid */}
      <div className="grid grid-cols-2 gap-3 px-4">
        {items.map((item) => {
          const canClaim = item.available && points >= item.points;
          const deficit = item.points - points;

          return (
            <div
              key={item.id}
              className={`rounded-2xl border p-4 ${
                item.available ? 'border-[var(--kenar)] bg-[var(--kart)]' : 'border-[var(--kenar)] bg-[var(--kart)] opacity-60'
              }`}
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--zemin)] text-2xl">
                {tab === 'fuel' ? '⛽' : tab === 'wash' ? '🚗' : '☕'}
              </div>
              <p className="mb-1 text-sm font-semibold text-[var(--baslik)]">{t(item.title)}</p>
              <p className="mb-3 text-xs text-[var(--altmetin)]">{formatPoints(item.points)}</p>
              {canClaim ? (
                <button
                  onClick={() => { haptic(); }}
                  className="w-full rounded-xl bg-[var(--kiremit)] py-2 text-xs font-semibold text-white"
                >
                  {t('Talep Et')}
                </button>
              ) : item.available ? (
                <p className="text-xs text-[var(--altmetin)]">{t('Eksik: {points}', { points: formatPoints(deficit) })}</p>
              ) : (
                <p className="text-xs text-[var(--altmetin)]">{t('Yakında')}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
