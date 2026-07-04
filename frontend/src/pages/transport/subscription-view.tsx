import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { fetchSubscriptionPlans, initSubscriptionCheckout } from '../../lib/api';
import { POINT_BRAND } from '../../lib/points';
import { useT, type TFunction } from '../../lib/i18n';
import type { SubscriptionPlanResponse } from '../../types/api';

interface Props {
  onBack: () => void;
  onSubscribe: () => void;
}

function planLabel(t: TFunction, plan: SubscriptionPlanResponse) {
  return plan.intervalType === 'WEEKLY' ? t('Haftalık') : t('Aylık');
}

function planRideCount(t: TFunction, plan: SubscriptionPlanResponse) {
  return plan.intervalType === 'WEEKLY' ? t('5 sürüş dahil') : t('22 sürüş dahil');
}

export function SubscriptionView({ onBack, onSubscribe }: Props) {
  const t = useT();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const plansQuery = useQuery({
    queryKey: ['subscription-plans'],
    queryFn: fetchSubscriptionPlans,
  });

  const plans = plansQuery.data ?? [];

  // Auto-select first plan when loaded
  if (plans.length > 0 && selectedId === null) {
    setSelectedId(plans[plans.length - 1].id); // default: last (monthly)
  }

  const checkoutMutation = useMutation({
    mutationFn: initSubscriptionCheckout,
    onSuccess: (res) => {
      setCheckoutUrl(res.checkoutUrl);
    },
    onError: () => {
      setErrorMsg(t('Abonelik başlatılamadı, tekrar dene.'));
    },
  });

  function haptic() { navigator.vibrate?.(8); }

  const selected = plans.find((p) => p.id === selectedId) ?? null;

  // After checkout URL received — show confirmation screen
  if (checkoutUrl) {
    return (
      <div className="fixed top-0 bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] flex flex-col items-center justify-center gap-4 bg-[var(--zemin)] px-6 pb-[64px]" style={{ zIndex: 10 }}>
        <p className="text-4xl">✅</p>
        <p className="text-lg font-bold text-[var(--baslik)]">{t('Abonelik Oluşturuldu')}</p>
        <p className="text-center text-sm text-[var(--altmetin)]">
          {t('Ödeme sayfasına yönlendiriliyorsun. İşlem tamamlanınca aboneliğin aktifleşir.')}
        </p>
        <a
          href={checkoutUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full rounded-2xl bg-[var(--kiremit)] py-4 text-center text-base font-semibold text-white shadow-lg"
        >
          {t('Ödemeyi Tamamla')}
        </a>
        <button
          onClick={() => { haptic(); onSubscribe(); }}
          className="text-sm text-[var(--altmetin)] underline-offset-2 hover:underline"
        >
          {t('Daha sonra öde')}
        </button>
      </div>
    );
  }

  return (
    <div className="fixed top-0 bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] flex flex-col overflow-auto bg-[var(--zemin)] pb-[64px]" style={{ zIndex: 10 }}>
      {/* Header */}
      <div className="flex items-center gap-3 bg-[var(--kart)] px-4 pb-3 pt-12 shadow-sm">
        <button onClick={onBack} className="text-sm text-[var(--altmetin)]">{t('← Geri')}</button>
        <p className="text-base font-semibold text-[var(--baslik)]">{t('Abonelik')}</p>
      </div>

      <div className="px-4 pt-4">
        {/* Loading */}
        {plansQuery.isLoading && (
          <div className="mb-4 grid grid-cols-2 gap-3">
            {[0, 1].map((i) => (
              <div key={i} className="animate-pulse rounded-2xl border border-[var(--kenar)] bg-[var(--kart)] p-4 h-28" />
            ))}
          </div>
        )}

        {/* Error loading plans */}
        {plansQuery.isError && (
          <div className="mb-4 rounded-2xl border border-[var(--kenar)] bg-[var(--kart)] p-6 text-center">
            <p className="text-sm font-medium text-[var(--baslik)]">{t('Planlar yüklenemedi')}</p>
            <button
              onClick={() => plansQuery.refetch()}
              className="mt-3 rounded-xl bg-[var(--kiremit)] px-4 py-2 text-sm font-semibold text-white"
            >
              {t('Tekrar Dene')}
            </button>
          </div>
        )}

        {/* Plan cards */}
        {plans.length > 0 && (
          <div className="mb-4 grid grid-cols-2 gap-3">
            {plans.map((plan) => (
              <button
                key={plan.id}
                onClick={() => { haptic(); setSelectedId(plan.id); }}
                className={`relative flex flex-col items-start rounded-2xl border-2 p-4 text-left ${
                  selectedId === plan.id
                    ? 'border-[var(--kiremit)] bg-[var(--kiremit)]/5'
                    : 'border-[var(--kenar)] bg-[var(--kart)]'
                }`}
              >
                <div className="mb-1 flex items-center gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--altmetin)]">
                    {planLabel(t, plan)}
                  </p>
                  {plan.intervalType === 'MONTHLY' && (
                    <span className="rounded-full bg-[#2D6A4F] px-2 py-0.5 text-[10px] font-bold text-white">{t('%20 indirim')}</span>
                  )}
                </div>
                <p className="text-2xl font-bold text-[var(--baslik)]">₺{Number(plan.price).toFixed(0)}</p>
                <p className="mt-1 text-xs text-[var(--altmetin)]">{planRideCount(t, plan)}</p>
              </button>
            ))}
          </div>
        )}

        {/* Perks */}
        {selected && (
          <div className="mb-6 rounded-2xl border border-[var(--kenar)] bg-[var(--kart)] p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--altmetin)]">{t('Abonelik Avantajları')}</p>
            <div className="flex flex-col gap-2">
              {[
                t('🚗 Öncelikli sürücü eşleştirme'),
                t('⭐ %20 ekstra {POINT_BRAND} kazanımı', { POINT_BRAND }),
                t('📍 Kayıtlı rota kısayolları'),
                t('🔔 Anlık kalkış bildirimleri'),
              ].map((perk) => (
                <p key={perk} className="text-sm text-[var(--baslik)]">{perk}</p>
              ))}
            </div>
            <p className="mt-3 text-xs text-[var(--altmetin)]">
              {t('Her {interval} otomatik yenilenir. İstediğin zaman iptal edebilirsin.', { interval: selected.intervalType === 'WEEKLY' ? t('hafta') : t('ay') })}
            </p>
          </div>
        )}

        {/* Error message */}
        {errorMsg && (
          <p className="mb-3 rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">{errorMsg}</p>
        )}

        {/* Subscribe button */}
        <button
          disabled={!selected || checkoutMutation.isPending}
          onClick={() => {
            if (!selected) return;
            setErrorMsg(null);
            haptic();
            checkoutMutation.mutate(selected.id);
          }}
          className="w-full rounded-2xl bg-[var(--kiremit)] py-4 text-base font-semibold text-white shadow-lg active:scale-[0.98] disabled:opacity-40"
          style={{ transition: 'transform 0.1s' }}
        >
          {checkoutMutation.isPending
            ? t('Oluşturuluyor…')
            : selected
            ? t('Aboneliği Başlat — ₺{price}/{interval}', { price: Number(selected.price).toFixed(0), interval: selected.intervalType === 'WEEKLY' ? t('hafta') : t('ay') })
            : t('Plan seç')}
        </button>
      </div>
    </div>
  );
}
