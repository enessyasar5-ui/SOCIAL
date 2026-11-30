import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useT } from '../../lib/i18n';
import { useFeature } from '../../lib/features';
import { POINT_BRAND } from '../../lib/points';

/** Davet et, kazan (özellik: referral, docs/features/README.md). */
type ReferralSummary = { code: string; link: string; invitedCount: number; rewardedCount: number; rewardPoints: number };

export function ReferralCard() {
  const t = useT();
  const enabled = useFeature('referral');
  const [copied, setCopied] = useState(false);
  const query = useQuery({
    queryKey: ['referral'],
    queryFn: async () => (await api.get<ReferralSummary>('/api/referrals/me')).data,
    enabled,
  });
  const data = query.data;
  if (!enabled || !data) return null;

  async function share() {
    const text = t('Atla! ile işe beraber gidelim. Davet kodum: {code}', { code: data!.code });
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Atla!', text, url: data!.link });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${data!.link}`);
      setCopied(true);
    } catch {
      /* kullanıcı paylaşımı kapattı */
    }
  }

  return (
    <section className="space-y-2 rounded-[18px] border border-[var(--kenar)] bg-[var(--kart)] p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-[var(--baslik)]">{t('Arkadaşını davet et')}</p>
        <span className="rounded-full bg-[var(--vurgu)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--vurgu-yazi)]">
          +{data.rewardPoints} {POINT_BRAND}
        </span>
      </div>
      <p className="text-xs text-[var(--altmetin)]">
        {t('Arkadaşın kodunla katılıp ilk yolculuğunu tamamlayınca ikiniz de puan kazanırsınız.')}
      </p>
      <div className="flex items-center gap-2">
        <code className="rounded-[10px] border border-[var(--kenar)] bg-[var(--zemin)] px-3 py-1.5 font-mono text-sm font-bold tracking-widest text-[var(--baslik)]">
          {data.code}
        </code>
        <button type="button" onClick={share} className="rounded-[12px] bg-[var(--ana)] px-3 py-2 text-xs font-semibold text-[var(--ana-yazi)]">
          {copied ? t('Kopyalandı ✓') : t('Paylaş')}
        </button>
      </div>
      <p className="text-[11px] text-[var(--altmetin)]">
        {t('{invited} kişi katıldı · {rewarded} ödül kazanıldı', { invited: data.invitedCount, rewarded: data.rewardedCount })}
      </p>
    </section>
  );
}
