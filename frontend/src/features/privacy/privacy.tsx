import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../lib/api';
import { useT } from '../../lib/i18n';
import { Logo } from '../../components/logo';

/**
 * KVKK (özellik: privacy, docs/features/README.md):
 * - <LegalPage/>      : /yasal/aydinlatma, /yasal/kosullar (metinler: public/legal/*.md, TASLAK)
 * - <PrivacySettings/>: profilde konum rızası, "Verimi indir", "Hesabımı sil"
 */

const DOCS: Record<string, { file: string; title: string }> = {
  aydinlatma: { file: '/legal/aydinlatma-metni.md', title: 'Aydınlatma Metni' },
  kosullar: { file: '/legal/kullanim-kosullari.md', title: 'Kullanım Koşulları' },
};

/** Çok küçük markdown: başlık, liste, alıntı, paragraf. Metin bizim dosyamız; HTML olarak yorumlanmaz. */
function renderMarkdown(text: string) {
  return text.split(/\n{2,}/).map((block, index) => {
    const lines = block.split('\n');
    if (block.startsWith('# ')) return <h1 key={index} className="font-baslik text-2xl font-bold text-[var(--baslik)]">{block.slice(2)}</h1>;
    if (block.startsWith('## ')) return <h2 key={index} className="pt-2 font-baslik text-lg font-bold text-[var(--baslik)]">{block.slice(3)}</h2>;
    if (block.startsWith('> ')) return <p key={index} className="rounded-[12px] border-2 border-[var(--baslik)] p-3 text-sm font-semibold text-[var(--baslik)]">{block.replace(/^> /gm, '')}</p>;
    if (lines.every((line) => line.startsWith('- '))) {
      return <ul key={index} className="list-disc space-y-1 pl-5 text-sm text-[var(--baslik)]">{lines.map((line, i) => <li key={i}>{line.slice(2).replace(/\*\*/g, '')}</li>)}</ul>;
    }
    return <p key={index} className="text-sm leading-relaxed text-[var(--baslik)]">{block.replace(/\*\*/g, '')}</p>;
  });
}

export function LegalPage() {
  const { doc } = useParams();
  const entry = DOCS[doc ?? ''] ?? DOCS.kosullar;
  const [text, setText] = useState('');
  useEffect(() => {
    fetch(entry.file).then((response) => response.text()).then(setText).catch(() => setText(''));
  }, [entry.file]);
  return (
    <main className="mx-auto min-h-screen max-w-[640px] space-y-3 px-4 py-6">
      <Link to="/auth"><Logo className="h-9 w-auto" /></Link>
      {text ? renderMarkdown(text) : <p className="text-sm text-[var(--altmetin)]">{entry.title}</p>}
    </main>
  );
}

type PrivacyStatus = { locationConsent: boolean; deletionRequestedAt?: string | null; deletionScheduledFor?: string | null };

export function PrivacySettings() {
  const t = useT();
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const status = useQuery({ queryKey: ['privacy'], queryFn: async () => (await api.get<PrivacyStatus>('/api/privacy')).data });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['privacy'] });
  const consent = useMutation({
    mutationFn: async (value: boolean) => (await api.put('/api/privacy/location-consent', { consent: value })).data,
    onSuccess: refresh,
  });
  const deletion = useMutation({
    mutationFn: async (request: boolean) => (request ? api.post('/api/privacy/deletion') : api.delete('/api/privacy/deletion')),
    onSuccess: () => { setConfirmDelete(false); void refresh(); },
  });

  async function download() {
    const { data } = await api.get('/api/privacy/export');
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'atla-verilerim.json';
    link.click();
    URL.revokeObjectURL(url);
  }

  const data = status.data;
  return (
    <section className="space-y-3 rounded-[18px] border border-[var(--kenar)] bg-[var(--kart)] p-4">
      <p className="text-sm font-semibold text-[var(--baslik)]">{t('Gizlilik ve verilerim')}</p>
      <label className="flex items-start gap-2 text-xs text-[var(--baslik)]">
        <input type="checkbox" checked={Boolean(data?.locationConsent)} disabled={consent.isPending} onChange={(event) => consent.mutate(event.target.checked)} className="mt-0.5" />
        <span>{t('Yolculuk sırasında konumumun işlenmesine izin veriyorum (eşleşme ve canlı takip için gerekli).')}</span>
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={download} className="rounded-[12px] border border-[var(--kenar)] px-3 py-2 text-xs font-semibold text-[var(--baslik)]">{t('Verimi indir')}</button>
        <Link to="/yasal/aydinlatma" className="rounded-[12px] border border-[var(--kenar)] px-3 py-2 text-xs font-semibold text-[var(--baslik)]">{t('Aydınlatma metni')}</Link>
        <Link to="/yasal/kosullar" className="rounded-[12px] border border-[var(--kenar)] px-3 py-2 text-xs font-semibold text-[var(--baslik)]">{t('Kullanım koşulları')}</Link>
      </div>
      {data?.deletionRequestedAt ? (
        <div className="space-y-2 rounded-[12px] bg-[var(--zemin)] p-3 text-xs text-[var(--baslik)]">
          <p>{t('Hesabın {date} tarihinde silinecek.', { date: data.deletionScheduledFor ? new Date(data.deletionScheduledFor).toLocaleDateString('tr-TR') : '' })}</p>
          <button type="button" onClick={() => deletion.mutate(false)} className="font-semibold underline">{t('Silme isteğini geri al')}</button>
        </div>
      ) : confirmDelete ? (
        <div className="space-y-2 rounded-[12px] bg-[var(--zemin)] p-3 text-xs text-[var(--baslik)]">
          <p>{t('Hesabın 30 gün sonra kalıcı olarak silinir (kişisel bilgilerin anonimleştirilir). Bu süre içinde geri alabilirsin.')}</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => deletion.mutate(true)} className="rounded-[10px] bg-[var(--baslik)] px-3 py-1.5 font-semibold text-[var(--kart)]">{t('Evet, hesabımı sil')}</button>
            <button type="button" onClick={() => setConfirmDelete(false)} className="px-3 py-1.5 text-[var(--altmetin)]">{t('Vazgeç')}</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirmDelete(true)} className="text-xs text-[var(--altmetin)] underline">{t('Hesabımı sil')}</button>
      )}
    </section>
  );
}

type ConsentStatus = { legalVersion: string; termsAcceptedVersion?: string | null };

/** Koşullar güncellenmişse ya da hiç kabul edilmemişse uygulamanın üstünde bir kez onay ister. */
export function TermsGate() {
  const t = useT();
  const queryClient = useQueryClient();
  const [location, setLocation] = useState(true);
  const status = useQuery({ queryKey: ['privacy'], queryFn: async () => (await api.get<ConsentStatus>('/api/privacy')).data, retry: false });
  const accept = useMutation({
    mutationFn: async () => (await api.post('/api/privacy/accept-terms', { location })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['privacy'] }),
  });
  const data = status.data;
  if (!data || data.termsAcceptedVersion === data.legalVersion) return null;
  return (
    <div className="mb-3 space-y-2 rounded-[16px] border-2 border-[var(--baslik)] bg-[var(--kart)] p-3 text-xs text-[var(--baslik)]">
      <p className="font-semibold">{t('Kullanım koşulları ve aydınlatma metni güncellendi')}</p>
      <p>
        <Link to="/yasal/kosullar" className="underline">{t('Kullanım koşulları')}</Link>
        {' · '}
        <Link to="/yasal/aydinlatma" className="underline">{t('Aydınlatma metni')}</Link>
      </p>
      <label className="flex items-start gap-2">
        <input type="checkbox" checked={location} onChange={(event) => setLocation(event.target.checked)} className="mt-0.5" />
        <span>{t('Yolculuk sırasında konumumun işlenmesine açık rıza veriyorum (eşleşme ve canlı takip için gerekli).')}</span>
      </label>
      <button type="button" disabled={accept.isPending} onClick={() => accept.mutate()} className="rounded-[10px] bg-[var(--ana)] px-3 py-1.5 font-semibold text-[var(--ana-yazi)] disabled:opacity-45">
        {t('Okudum, kabul ediyorum')}
      </button>
    </div>
  );
}
