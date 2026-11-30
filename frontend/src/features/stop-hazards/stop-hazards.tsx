import { useState } from 'react';
import { api } from '../../lib/api';
import { useT } from '../../lib/i18n';
import { useFeature } from '../../lib/features';

/**
 * Sürücü: "Burada araç durulamıyor" bildirimi (özellik: stop-hazards, docs/features/README.md).
 * Bulunduğu konumu gönderir. 3 farklı sürücü aynı yeri bildirince orada yolcu alınmaz.
 */
export function ReportStopHazardButton() {
  const t = useT();
  const enabled = useFeature('stop-hazards');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  if (!enabled) return null;

  function report() {
    if (!navigator.geolocation) {
      setState('error');
      return;
    }
    setState('sending');
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          await api.post('/api/stop-hazards', {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          setState('sent');
        } catch {
          setState('error');
        }
      },
      () => setState('error'),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={state === 'sending' || state === 'sent'}
        onClick={report}
        className="rounded-full border border-[var(--kenar)] bg-[var(--kart)] px-3 py-1.5 text-[11px] font-semibold text-[var(--baslik)] disabled:opacity-50"
      >
        {state === 'sent' ? t('Bildirildi, teşekkürler ✓') : t('Burada araç durulmaz')}
      </button>
      {state === 'error' && <span className="text-[11px] text-[var(--altmetin)]">{t('Konum alınamadı')}</span>}
    </div>
  );
}
