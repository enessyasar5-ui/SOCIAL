import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { fetchReservations, updateContext } from '../lib/api';
import { getMockTransportRoutes } from '../mock/transport';
import { useAppStore } from '../store/app-store';
import type { AppMode, ProfileResponse, RouteOfferResponse } from '../types/api';
import { SettingRow } from '../components/setting-row';
import { StatCard } from '../components/stat-card';

interface ShellContext {
  profile: ProfileResponse;
}

export function ProfilePage() {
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
    const routes = getMockTransportRoutes(mode);
    const routeCount = routes.length;
    const carbon = routes.reduce((total: number, route: RouteOfferResponse) => {
      const distanceSignal =
        Math.abs(route.destinationLatitude - route.originLatitude)
        + Math.abs(route.destinationLongitude - route.originLongitude);
      return total + Math.max(2.4, Number((distanceSignal * 120).toFixed(1)));
    }, 0);
    const points = profile.driverRewardProgramEnabled
      ? profile.driverRewardPointBalance
      : 1240 + reservations.length * 180;
    const personalAdvantage = Math.max(4, routeCount + reservations.length + 2);
    const companyCarbon = carbon * 36 + reservations.length * 8;

    return [
      {
        label: profile.driverRewardProgramEnabled ? 'Driver Puan' : 'Puan',
        value: `${points} P`,
        accent: 'brick' as const,
      },
      mode === 'corporate'
        ? { label: 'Toplam Karbon', value: `${companyCarbon.toFixed(0)} kg`, accent: 'sage' as const }
        : { label: 'Avantaj', value: `${personalAdvantage} aktif`, accent: 'sage' as const },
      { label: 'Rezervasyon', value: String(reservations.length) },
      { label: 'Yolculuk', value: String(routeCount) },
    ];
  }, [mode, profile.driverRewardPointBalance, profile.driverRewardProgramEnabled, reservationsQuery.data]);

  const roleLabel = profile.driverStatus === 'APPROVED' ? 'Surucu' : 'Yolcu';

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
          <h1 className="text-[24px] font-semibold text-[var(--baslik)]">Profil</h1>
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
            <span className="text-sm font-medium text-[var(--baslik)]">Mod Secimi</span>
            {mode === 'corporate' ? <span className="text-xs text-[var(--altmetin)]">Sirket</span> : null}
          </div>
          <div className="flex rounded-[14px] border border-[var(--kenar)] p-1">
            <button
              type="button"
              className={`h-10 flex-1 rounded-[12px] text-sm font-medium ${
                mode === 'individual' ? 'bg-[var(--kiremit)] text-white' : 'text-[var(--altmetin)]'
              }`}
              onClick={() => handleModeChange('individual')}
              disabled={modeMutation.isPending}
            >
              Bireysel
            </button>
            <button
              type="button"
              className={`h-10 flex-1 rounded-[12px] text-sm font-medium ${
                mode === 'corporate' ? 'bg-[var(--kiremit)] text-white' : 'text-[var(--altmetin)]'
              }`}
              onClick={() => handleModeChange('corporate')}
              disabled={modeMutation.isPending}
            >
              Sirket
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
          label="Bildirimler"
          description={notificationsEnabled ? 'Acik' : 'Kapali'}
          control={
            <button
              type="button"
              className={`h-8 rounded-[10px] px-3 text-xs font-medium ${
                notificationsEnabled
                  ? 'bg-[var(--adacayi)] text-white'
                  : 'border border-[var(--kenar)] text-[var(--baslik)]'
              }`}
              onClick={toggleNotifications}
            >
              {notificationsEnabled ? 'Acik' : 'Kapali'}
            </button>
          }
        />

        <SettingRow
          label="Dil"
          description={language === 'TR' ? 'Turkce' : 'Ingilizce'}
          control={
            <div className="flex rounded-[12px] border border-[var(--kenar)] p-1">
              {(['TR', 'EN'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`h-8 rounded-[10px] px-3 text-xs font-medium ${
                    language === item ? 'bg-[var(--kiremit)] text-white' : 'text-[var(--altmetin)]'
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
          label="Tema"
          description={theme === 'light' ? 'Acik' : 'Koyu'}
          control={
            <button
              type="button"
              className={`h-8 rounded-[10px] px-3 text-xs font-medium ${
                theme === 'dark'
                  ? 'bg-[var(--adacayi)] text-white'
                  : 'border border-[var(--kenar)] text-[var(--baslik)]'
              }`}
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            >
              {theme === 'light' ? 'Acik' : 'Koyu'}
            </button>
          }
        />
      </section>

      <button
        type="button"
        className="h-[42px] w-full rounded-[14px] bg-[var(--kiremit)] text-sm font-semibold text-white"
        onClick={handleLogout}
      >
        Cikis yap
      </button>
    </div>
  );
}
