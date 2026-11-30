import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { useT } from '../../lib/i18n';
import type { RideRequestResponse } from '../../types/api';

/**
 * Biniş PIN'i (özellik: boarding-pin, docs/features/README.md).
 * Yolcu ekranında 4 haneli kodu gösterir; sürücü ekranında kodu girip binişi onaylar.
 */

export function PassengerBoardingPin({ pin }: { pin: string }) {
  const t = useT();
  return (
    <div className="mt-2.5 rounded-[14px] border border-[var(--kenar)] bg-[var(--zemin)] p-3 text-center">
      <p className="text-[11px] text-[var(--altmetin)]">{t('Araca binince bu kodu sürücüye söyle')}</p>
      <p className="mt-1 font-baslik text-3xl font-bold tracking-[0.4em] text-[var(--baslik)]">{pin}</p>
    </div>
  );
}

async function sendPin(requestId: number, pin: string) {
  const { data } = await api.post<RideRequestResponse>(`/api/routes/requests/${requestId}/boarding-pin`, { pin });
  return data;
}

export function DriverBoardingPinEntry({ requestId, onBoarded }: { requestId: number; onBoarded: () => void }) {
  const t = useT();
  const queryClient = useQueryClient();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: () => sendPin(requestId, pin),
    onSuccess: async () => {
      setError(null);
      onBoarded();
      await queryClient.invalidateQueries({ queryKey: ['transport'] });
    },
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(message ?? t('PIN doğrulanamadı'));
      setPin('');
    },
  });

  return (
    <div className="mt-1.5">
      <div className="flex items-center gap-2">
        <input
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={4}
          value={pin}
          onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 4))}
          placeholder={t('PIN')}
          aria-label={t('Yolcunun biniş PIN kodu')}
          className="h-8 w-20 rounded-full border border-[var(--kenar)] bg-[var(--kart)] px-3 text-center text-sm font-semibold tracking-[0.3em] text-[var(--baslik)] outline-none"
        />
        <button
          type="button"
          disabled={pin.length !== 4 || mutation.isPending}
          onClick={() => mutation.mutate()}
          className="rounded-full bg-[var(--ana)] px-3 py-1 text-[11px] font-semibold text-[var(--ana-yazi)] disabled:opacity-45"
        >
          {t('Bindi')}
        </button>
      </div>
      {error && <p className="mt-1 text-[11px] text-[var(--baslik)]">{error}</p>}
    </div>
  );
}
