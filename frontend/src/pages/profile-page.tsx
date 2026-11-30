import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { fetchEvents, fetchReservations, updateContext } from '../lib/api';
import { POINT_BRAND } from '../lib/points';
import { useAppStore } from '../store/app-store';
import { useT } from '../lib/i18n';
import type { AppMode, ProfileResponse } from '../types/api';
import { SettingRow } from '../components/setting-row';
import { StatCard } from '../components/stat-card';

interface ShellContext {
  profile: ProfileResponse;
}

export function ProfilePage() {
  const t = useT();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { profile } = useOutletContext<ShellContext>();
  const mode = useAppStore((state) => state.mode);
  const setMode = useAppStore((state) => state.setMode);
  const theme = useAppStore((state) => state.theme);
  const setTheme = useAppStore((state) => state.setTheme);
  const language = useAppStore((state) => state.language);
  const setLanguage = useAppStore((state) => state.setLanguage);
  const notificationsEnabled = useAppStore((state) => state.notificationsEnabled);
  const toggleNotifications = useAppStore((state) => state.toggleNotifications);
  const logout = useAppStore((state) => state.logout);

  const reservationsQuery = useQuery({
    queryKey: ['reservations'],
    queryFn: fetchReservations,
  });

  // "Yaklaşan Etkinlik" kartı (kurumsal) için gerçek şirket etkinlikleri.
  const companyEventsQuery = useQuery({
    queryKey: ['events', 'corporate'],
    queryFn: () => fetchEvents('corporate'),
    enabled: mode === 'corporate',
  });

  const modeMutation = useMutation({
    mutationFn: updateContext,
    onSuccess: (data, nextMode) => {
      useAppStore.getState().setProfile(data);
      setMode(nextMode);
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
  });

  const stats = useMemo(() => {
    const reservations = reservationsQuery.data ?? [];
    // Aktif rezervasyon = iptal/red/süresi dolmamış, hâlâ geçerli statüler. (Her iki modda gerçek.)
    const activeReservationStatuses = ['PENDING', 'APPROVED', 'AWAITING_PAYMENT', 'CONFIRMED'];
    const activeReservationCount = reservations.filter((r) => activeReservationStatuses.includes(r.status)).length;
    const activeReservationCard = { label: t('Aktif Rezervasyon'), value: String(activeReservationCount) };

    if (mode === 'corporate') {
      // Şirket sıralaması (carpool/katılım liderlik tablosu): geçici placeholder, kullanıcıya sabit.
      const companyRank = 1 + (profile.id % 12); // #1–#12
      // Yaklaşan etkinlik: GERÇEK — gelecek tarihli şirket etkinliklerinin sayısı.
      const now = Date.now();
      const upcomingCompanyEvents = (companyEventsQuery.data ?? [])
        .filter((event) => new Date(event.eventDate).getTime() > now).length;
      const co2Saved = 12 + (profile.id % 40); // placeholder kg
      return [
        { label: t('Sıralama'), value: `#${companyRank}`, accent: 'ana' as const },
        { label: t('Yaklaşan Etkinlik'), value: String(upcomingCompanyEvents), accent: 'ikincil' as const },
        activeReservationCard,
        { label: t('CO2 Tasarrufu'), value: `${co2Saved} kg`, accent: 'ikincil' as const },
      ];
    }

    // Bireysel mod. Nexo Puan: sürücüde gerçek bakiye; yolcuda backend kazanımı yok → fake (dokunma kararı).
    const points = profile.driverRewardProgramEnabled
      ? profile.driverRewardPointBalance
      : 1240 + reservations.length * 180;
    const subscriptionDaysLeft = 10 + (profile.id % 16); // placeholder 10–25 gün
    const userRating = (4.3 + (profile.id % 7) / 10).toFixed(1); // placeholder rating 4.3–4.9
    return [
      { label: POINT_BRAND, value: `${points} P`, accent: 'puan' as const },
      { label: t('Abonelik'), value: t('{gun} gün', { gun: subscriptionDaysLeft }), accent: 'ikincil' as const },
      activeReservationCard,
      { label: t('Kullanıcı Puanı'), value: userRating, accent: 'ikincil' as const },
    ];
  }, [t, mode, profile.id, profile.driverRewardPointBalance, profile.driverRewardProgramEnabled, reservationsQuery.data, companyEventsQuery.data]);

  const roleLabel = profile.driverStatus === 'APPROVED' ? t('Surucu') : t('Yolcu');

  function handleModeChange(nextMode: AppMode) {
    modeMutation.mutate(nextMode);
  }

  function handleLogout() {
    logout();
    queryClient.clear();
    navigate('/auth', { replace: true });
  }

  return (
    <div className="space-y-5">
      <section className="space-y-4">
        <div className="space-y-1">
          <h1 className="text-[24px] font-semibold text-[var(--baslik)]">{t('Profil')}</h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--kart)] text-lg font-semibold text-[var(--baslik)]">
            {profile.fullName
              .split(' ')
              .map((part) => part[0])
              .join('')
              .slice(0, 1)
              .toUpperCase()}
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[var(--baslik)]">{profile.fullName}</h2>
            <p className="text-sm text-[var(--altmetin)]">{profile.companyName ?? 'Ege Teknoloji Izmir'}</p>
            <p className="text-sm text-[var(--altmetin)]">{roleLabel}</p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[var(--baslik)]">{t('Mod Secimi')}</span>
            {mode === 'corporate' ? <span className="text-xs text-[var(--altmetin)]">{t('Sirket')}</span> : null}
          </div>
          <div className="flex rounded-[14px] border border-[var(--kenar)] p-1">
            <button
              type="button"
              className={`h-10 flex-1 rounded-[12px] text-sm font-medium ${
                mode === 'individual' ? 'bg-[var(--ana)] text-[var(--ana-yazi)]' : 'text-[var(--altmetin)]'
              }`}
              onClick={() => handleModeChange('individual')}
              disabled={modeMutation.isPending}
            >
              {t('Bireysel')}
            </button>
            <button
              type="button"
              className={`h-10 flex-1 rounded-[12px] text-sm font-medium ${
                mode === 'corporate' ? 'bg-[var(--ana)] text-[var(--ana-yazi)]' : 'text-[var(--altmetin)]'
              }`}
              onClick={() => handleModeChange('corporate')}
              disabled={modeMutation.isPending}
            >
              {t('Sirket')}
            </button>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          {stats.map((stat) => (
            <StatCard key={stat.label} label={stat.label} value={stat.value} accent={stat.accent} />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <SettingRow
          label={t('Bildirimler')}
          description={notificationsEnabled ? t('Acik') : t('Kapali')}
          control={
            <button
              type="button"
              className={`h-8 rounded-[10px] px-3 text-xs font-medium ${
                notificationsEnabled
                  ? 'bg-[var(--ikincil)] text-white'
                  : 'border border-[var(--kenar)] text-[var(--baslik)]'
              }`}
              onClick={toggleNotifications}
            >
              {notificationsEnabled ? t('Acik') : t('Kapali')}
            </button>
          }
        />

        <SettingRow
          label={t('Dil')}
          description={language === 'TR' ? t('Turkce') : t('Ingilizce')}
          control={
            <div className="flex rounded-[12px] border border-[var(--kenar)] p-1">
              {(['TR', 'EN'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`h-8 rounded-[10px] px-3 text-xs font-medium ${
                    language === item ? 'bg-[var(--ana)] text-[var(--ana-yazi)]' : 'text-[var(--altmetin)]'
                  }`}
                  onClick={() => setLanguage(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          }
        />

        <SettingRow
          label={t('Tema')}
          description={theme === 'light' ? t('Acik') : t('Koyu')}
          control={
            <button
              type="button"
              className={`h-8 rounded-[10px] px-3 text-xs font-medium ${
                theme === 'dark'
                  ? 'bg-[var(--ikincil)] text-white'
                  : 'border border-[var(--kenar)] text-[var(--baslik)]'
              }`}
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            >
              {theme === 'light' ? t('Acik') : t('Koyu')}
            </button>
          }
        />
      </section>

      <button
        type="button"
        className="h-[42px] w-full rounded-[14px] bg-[var(--ana)] text-sm font-semibold text-[var(--ana-yazi)]"
        onClick={handleLogout}
      >
        {t('Cikis yap')}
      </button>
    </div>
  );
}
