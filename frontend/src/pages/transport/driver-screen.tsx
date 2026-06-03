/**
 * Driver screen — modern ride-hailing layout.
 * Tam-ekran canlı harita arka plan + yüzen üst durum çubuğu + yüzen alt sheet.
 * Akış: idle → route-selection → active-trip → summary → idle
 * Harita `mapSlot` ile transport-page'ten gelir (gerçek Google Maps).
 * Her şey ulaşım bölümünde kalır: kapsayıcı `bottom-[52px]` ile bottom-nav görünür.
 */
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { BottomSheet, type SheetState } from '../../components/bottom-sheet';
import type {
  RideRequestResponse,
  RouteCandidateResponse,
  RouteOfferResponse,
} from '../../types/api';

// transport-page'in geçirdiği konum şekliyle yapısal olarak uyumlu yerel tipler
type DriverCommuteTarget = 'home' | 'work';
interface DriverCommuteLocationEndpoint {
  latitude: number;
  longitude: number;
  address: string;
  placeId?: string;
}

const PHONE = 'fixed top-0 bottom-[52px] left-1/2 -translate-x-1/2 w-full max-w-[480px] overflow-hidden';
const SHEET = 'absolute bottom-0 left-0 right-0 z-30 rounded-t-[24px] border-t border-[var(--kenar)] bg-[var(--kart)] shadow-[0_-10px_36px_rgba(0,0,0,0.16)]';

/** Dinamik eşleştirme: rota üstünde beliren yakın yolcu (WebSocket push). */
export interface DriverPassengerIntent {
  intentId: number;
  passengerId: number;
  passengerName: string;
  virtualStopId?: number | null;
  stopName: string;
  stopLatitude: number;
  stopLongitude: number;
  routeOfferId: number;
  distanceMeters: number;
}

// ── helpers ──────────────────────────────────────────────────────────────────

function metersLabel(m?: number | null) {
  if (!m) return '';
  return m < 1000 ? `${Math.round(m)}m` : `${(m / 1000).toFixed(1)}km`;
}

function minutesLabel(s?: number | null) {
  if (!s) return '—';
  const m = Math.round(s / 60);
  return m >= 60 ? `${Math.floor(m / 60)}s ${m % 60}dk` : `${m}dk`;
}

function kmLabel(m?: number | null) {
  if (!m) return '—';
  return `${(m / 1000).toFixed(1)} km`;
}

function qualityLabel(q?: string | null) {
  const map: Record<string, string> = {
    EXCELLENT: 'Çok uygun',
    GOOD: 'Uygun',
    FAIR: 'Orta',
    FAR: 'Uzak',
  };
  return map[q ?? ''] ?? q ?? '';
}

function initials(name: string) {
  return name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
}

function stopDistanceLabel(m?: number | null) {
  if (!m || m < 50) return 'Rota üzeri';
  return metersLabel(m);
}

// ── ortak küçük bileşenler ─────────────────────────────────────────────────

function MapBackdrop({ mapSlot }: { mapSlot?: ReactNode }) {
  return (
    <div className="absolute inset-0" style={{ zIndex: 0 }}>
      {mapSlot ?? <div className="h-full w-full bg-[var(--kart)]" />}
    </div>
  );
}

function SectionTitle({ children, count, tone = 'default' }: { children: ReactNode; count?: number; tone?: 'default' | 'accent' | 'sage' }) {
  const color = tone === 'accent' ? 'text-[var(--kiremit)]' : tone === 'sage' ? 'text-[var(--adacayi)]' : 'text-[var(--altmetin)]';
  return (
    <div className="flex items-center gap-2">
      <p className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${color}`}>{children}</p>
      {count !== undefined && count > 0 && (
        <span className="rounded-full bg-[var(--kiremit)] px-2 py-0.5 text-[10px] font-bold text-white">{count}</span>
      )}
    </div>
  );
}

function SeatStepper({
  value, min = 1, max = 8, disabled, onChange,
}: { value: number; min?: number; max?: number; disabled?: boolean; onChange: (n: number) => void }) {
  const btn = 'flex h-9 w-9 items-center justify-center rounded-full border border-[var(--kenar)] bg-[var(--zemin)] text-lg font-semibold text-[var(--baslik)] disabled:opacity-35';
  return (
    <div className="flex items-center gap-3">
      <button type="button" className={btn} disabled={disabled || value <= min} onClick={() => onChange(Math.max(min, value - 1))}>−</button>
      <span className="w-6 text-center text-lg font-bold text-[var(--baslik)]">{value}</span>
      <button type="button" className={btn} disabled={disabled || value >= max} onClick={() => onChange(Math.min(max, value + 1))}>+</button>
    </div>
  );
}

/** No-show "Bekle" geri sayımı — sürücü yolcuyu beklerken 60 sn'lik görsel sayaç. */
function WaitCountdown() {
  const [secs, setSecs] = useState(60);
  useEffect(() => {
    const t = setInterval(() => setSecs((p) => Math.max(0, p - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return (
    <span className="rounded-full bg-[rgba(217,108,74,0.12)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--kiremit)]">
      Bekleniyor {m}:{String(s).padStart(2, '0')}
    </span>
  );
}

// ── Durum 1: Boşta ───────────────────────────────────────────────────────────

interface IdleProps {
  mapSlot?: ReactNode;
  homeLocation: DriverCommuteLocationEndpoint | null;
  workLocation: DriverCommuteLocationEndpoint | null;
  commuteReady: boolean;
  totalPoints: number;
  candidatesLoading: boolean;
  selectedDirection: 'toWork' | 'toHome';
  onGoToWork: () => void;
  onGoHome: () => void;
  onEditLocation: (t: DriverCommuteTarget) => void;
}

export function DriverIdleScreen({
  mapSlot, homeLocation, workLocation, commuteReady,
  totalPoints, candidatesLoading, selectedDirection,
  onGoToWork, onGoHome, onEditLocation,
}: IdleProps) {
  return (
    <div className={PHONE} style={{ zIndex: 10, background: 'var(--zemin)' }}>
      <MapBackdrop mapSlot={mapSlot} />

      {/* Üst başlık */}
      <div className="absolute left-0 right-0 top-0 z-30 flex items-center justify-between bg-gradient-to-b from-[var(--kart)] to-transparent px-4 pb-6 pt-11">
        <div>
          <h1 className="text-lg font-bold text-[var(--baslik)]">Ulaşım</h1>
          <p className="text-xs text-[var(--altmetin)]">Sürücü paneli</p>
        </div>
        <div className="rounded-full border border-[var(--kenar)] bg-[var(--kart)]/90 px-3 py-1.5 text-sm font-semibold text-[var(--baslik)] backdrop-blur">
          ⭐ {totalPoints}
        </div>
      </div>

      {/* Alt sheet */}
      <div className={`${SHEET} p-4`}>
        {!commuteReady && (
          <div className="mb-3 rounded-[16px] border border-[var(--kiremit)]/25 bg-[rgba(217,108,74,0.08)] px-4 py-3 text-sm text-[var(--baslik)]">
            Sürüşe başlamak için önce ev ve iş konumunu kaydet.
          </div>
        )}

        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--altmetin)]">Nereye?</p>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onGoToWork}
            disabled={!commuteReady || candidatesLoading}
            className="flex flex-col gap-1 rounded-[18px] bg-[var(--kiremit)] px-4 py-4 text-left text-white shadow-sm transition active:scale-[0.98] disabled:opacity-45"
          >
            <span className="text-2xl">💼</span>
            <span className="text-sm font-bold">{candidatesLoading && selectedDirection === 'toWork' ? 'Hesaplanıyor…' : 'İşe Git'}</span>
            <span className="line-clamp-1 text-[11px] text-white/80">{workLocation?.address ?? 'İş konumu'}</span>
          </button>
          <button
            type="button"
            onClick={onGoHome}
            disabled={!commuteReady || candidatesLoading}
            className="flex flex-col gap-1 rounded-[18px] bg-[var(--adacayi)] px-4 py-4 text-left text-white shadow-sm transition active:scale-[0.98] disabled:opacity-45"
          >
            <span className="text-2xl">🏠</span>
            <span className="text-sm font-bold">{candidatesLoading && selectedDirection === 'toHome' ? 'Hesaplanıyor…' : 'Eve Dön'}</span>
            <span className="line-clamp-1 text-[11px] text-white/80">{homeLocation?.address ?? 'Ev konumu'}</span>
          </button>
        </div>

        {/* Konum düzenleme */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          {([
            ['home', 'Ev', homeLocation],
            ['work', 'İş', workLocation],
          ] as const).map(([target, label, location]) => (
            <button
              key={target}
              type="button"
              onClick={() => onEditLocation(target)}
              className="flex items-center justify-between gap-2 rounded-[14px] border border-[var(--kenar)] bg-[var(--zemin)] px-3 py-2.5 text-left"
            >
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-[var(--baslik)]">{label}</span>
                <span className="block truncate text-[11px] text-[var(--altmetin)]">{location?.address ?? 'Seçilmedi'}</span>
              </span>
              <span className="shrink-0 text-[11px] font-semibold text-[var(--kiremit)]">Düzenle</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Durum 2: Rota Seçimi ─────────────────────────────────────────────────────

interface RouteSelectionProps {
  mapSlot?: ReactNode;
  candidates: RouteCandidateResponse[];
  selectedKey: string | null;
  direction: 'toWork' | 'toHome';
  rewardPoints: number;
  seatCount: number;
  loading: boolean;
  saving: boolean;
  onSelect: (candidate: RouteCandidateResponse) => void;
  onSeatChange: (n: number) => void;
  onConfirm: () => void;
  onBack: () => void;
}

export function DriverRouteSelectionScreen({
  mapSlot, candidates, selectedKey, direction, rewardPoints, seatCount,
  loading, saving, onSelect, onSeatChange, onConfirm, onBack,
}: RouteSelectionProps) {
  const dirLabel = direction === 'toWork' ? 'İşe Gidiş' : 'Eve Dönüş';
  const baseDuration = candidates[0]?.durationSeconds ?? 0;
  const hasSelection = Boolean(selectedKey);

  return (
    <div className={PHONE} style={{ zIndex: 10, background: 'var(--zemin)' }}>
      <MapBackdrop mapSlot={mapSlot} />

      {/* Üst çubuk */}
      <div className="absolute left-0 right-0 top-0 z-30 flex items-center justify-between bg-gradient-to-b from-[var(--kart)] to-transparent px-4 pb-6 pt-11">
        <button type="button" onClick={onBack} className="rounded-full bg-[var(--kart)]/90 px-3 py-1.5 text-sm font-semibold text-[var(--kiremit)] backdrop-blur">← Geri</button>
        <div className="rounded-full bg-[var(--kart)]/90 px-4 py-1.5 text-sm font-semibold text-[var(--baslik)] backdrop-blur">{dirLabel}</div>
      </div>

      {/* Alt sheet */}
      <div className={`${SHEET} flex max-h-[72%] flex-col`}>
        <div className="px-4 pt-4">
          <SectionTitle>Google'ın önerdiği rotalar</SectionTitle>
          <p className="mt-1 text-xs text-[var(--altmetin)]">Bir rota seç — haritada önizlenir. Her rota farklı sayıda sanal durak kapsar.</p>
        </div>

        <div className="mt-3 flex-1 space-y-2 overflow-y-auto px-4">
          {loading && (
            <div className="rounded-[16px] border border-[var(--kenar)] bg-[var(--zemin)] p-4 text-sm text-[var(--altmetin)]">
              Alternatif rotalar hesaplanıyor…
            </div>
          )}

          {!loading && candidates.length === 0 && (
            <div className="rounded-[16px] border border-[var(--kenar)] bg-[var(--zemin)] p-4">
              <p className="text-sm font-semibold text-[var(--baslik)]">Rota bulunamadı</p>
              <p className="mt-1 text-xs text-[var(--altmetin)]">Ev/iş konumlarını kontrol edip tekrar dene.</p>
            </div>
          )}

          {candidates.map((candidate, index) => {
            const selected = candidate.candidateKey === selectedKey;
            const durationMins = Math.round((candidate.durationSeconds ?? 0) / 60);
            const baseMins = Math.round(baseDuration / 60);
            const deviation = durationMins - baseMins;
            const stops = candidate.coveredStopCount;

            return (
              <button
                key={candidate.candidateKey}
                type="button"
                onClick={() => onSelect(candidate)}
                className={`w-full rounded-[18px] border p-3.5 text-left transition ${
                  selected ? 'border-[var(--kiremit)] bg-[rgba(217,108,74,0.10)]' : 'border-[var(--kenar)] bg-[var(--zemin)]'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                      selected ? 'bg-[var(--kiremit)] text-white' : 'border border-[var(--kenar)] bg-[var(--kart)] text-[var(--baslik)]'
                    }`}>
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[var(--baslik)]">
                        Rota {index + 1}
                        {deviation > 0 && <span className="ml-2 text-xs font-normal text-[var(--altmetin)]">+{deviation} dk</span>}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--altmetin)]">
                        🚏 {stops} sanal durak · ⏱ {minutesLabel(candidate.durationSeconds)}
                      </p>
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold ${
                    selected ? 'bg-[var(--kiremit)] text-white' : 'bg-[var(--kart)] text-[var(--altmetin)]'
                  }`}>
                    {selected ? '✓ Seçili' : 'Seç'}
                  </span>
                </div>
                {candidate.warning && (
                  <p className="mt-2 text-[11px] text-[var(--kiremit)]">{candidate.warning}</p>
                )}
              </button>
            );
          })}
        </div>

        {/* Koltuk + başlat */}
        <div className="border-t border-[var(--kenar)] p-4">
          <div className="mb-3 flex items-center justify-between rounded-[16px] border border-[var(--kenar)] bg-[var(--zemin)] px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-[var(--baslik)]">Müsait koltuk</p>
              <p className="text-[11px] text-[var(--altmetin)]">Bu sefer için</p>
            </div>
            <SeatStepper value={seatCount} disabled={saving} onChange={onSeatChange} />
          </div>
          <button
            type="button"
            disabled={!hasSelection || saving}
            onClick={onConfirm}
            className="w-full rounded-[18px] bg-[#2D6A4F] py-4 text-base font-bold text-white shadow-lg disabled:opacity-40"
          >
            {saving ? 'Başlatılıyor…' : `▶ Sürüşü Başlat · ${seatCount} koltuk`}
          </button>
          {rewardPoints > 0 && hasSelection && (
            <p className="mt-2 text-center text-[11px] text-[var(--altmetin)]">Her yolcu için +{rewardPoints} puan kazanırsın</p>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Durum 3: Aktif Sürüş ─────────────────────────────────────────────────────

interface ActiveTripProps {
  mapSlot?: ReactNode;
  route: RouteOfferResponse;
  approvedRequests: RideRequestResponse[];
  pendingRequest: RideRequestResponse | null;
  pendingCount?: number;
  intents: DriverPassengerIntent[];
  rewardPoints: number;
  seatCount: number;
  handsFree: boolean;
  endingTrip: boolean;
  statusLoading: boolean;
  seatSaving?: boolean;
  sheetState?: SheetState;
  onSheetStateChange?: (s: SheetState) => void;
  onAccept: (id: number) => void;
  onReject: (id: number) => void;
  onCancelStop: (id: number) => void;
  onAcceptIntent: (intentId: number) => void;
  onDismissIntent: (intentId: number) => void;
  onSeatChange?: (n: number) => void;
  onNavigate: () => void;
  onEndTrip: () => void;
  onToggleHandsFree: () => void;
}

export function DriverActiveTripScreen({
  mapSlot, route, approvedRequests, pendingRequest, pendingCount, intents, rewardPoints,
  seatCount, handsFree, endingTrip, statusLoading, seatSaving,
  sheetState, onSheetStateChange,
  onAccept, onReject, onCancelStop, onAcceptIntent, onDismissIntent, onSeatChange,
  onNavigate, onEndTrip, onToggleHandsFree,
}: ActiveTripProps) {
  const [passedStopIds, setPassedStopIds] = useState<Set<number>>(new Set());
  const [waitingStopId, setWaitingStopId] = useState<number | null>(null);

  const filledSeats = approvedRequests.length;
  const isFull = filledSeats >= seatCount;
  const effectivePending = isFull ? null : pendingRequest;
  const activeStops = approvedRequests.filter((r) => !passedStopIds.has(r.id));
  const nextStop = activeStops[0] ?? null;
  const nextStopNo = nextStop ? approvedRequests.findIndex((r) => r.id === nextStop.id) + 1 : 0;
  const extraPending = Math.max(0, (pendingCount ?? (effectivePending ? 1 : 0)) - 1);

  // Eller Serbest modu — sürüş sırasında sade, büyük dokunma hedefleri
  if (handsFree) {
    return (
      <div className={PHONE} style={{ zIndex: 10, background: '#111' }}>
        <div className="flex h-full flex-col items-center justify-center gap-5 px-6">
          <p className="text-xs uppercase tracking-widest text-white/50">Eller Serbest</p>
          {activeStops[0] && (
            <div className="w-full rounded-[20px] bg-white/10 p-5 text-center">
              <p className="mb-1 text-xs text-white/50">Sonraki durak</p>
              <p className="text-2xl font-bold text-white">{activeStops[0].originStopName}</p>
              <p className="mt-1 text-sm text-white/50">{stopDistanceLabel(activeStops[0].pickupWalkMeters)}</p>
            </div>
          )}
          {effectivePending && (
            <div className="w-full rounded-[20px] border border-[var(--kiremit)]/50 bg-[rgba(217,108,74,0.15)] p-5">
              <p className="text-xl font-bold text-white">{effectivePending.passengerName}</p>
              <p className="mt-0.5 text-sm text-white/70">{effectivePending.originStopName}</p>
              <p className="text-sm text-white/70">+{rewardPoints} puan</p>
              <div className="mt-4 flex gap-3">
                <button onClick={() => onAccept(effectivePending.id)} disabled={statusLoading} className="flex-1 rounded-[16px] bg-white py-4 text-base font-bold text-[var(--kiremit)]">Kabul</button>
                <button onClick={() => onReject(effectivePending.id)} disabled={statusLoading} className="flex-1 rounded-[16px] border border-white/30 py-4 text-base font-semibold text-white">Reddet</button>
              </div>
            </div>
          )}
        </div>
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <button onClick={onToggleHandsFree} className="w-full rounded-[16px] border border-white/20 py-3 text-sm font-medium text-white/60">Standart Görünüm</button>
        </div>
      </div>
    );
  }

  return (
    <div className={PHONE} style={{ zIndex: 10, background: 'var(--zemin)' }}>
      <MapBackdrop mapSlot={mapSlot} />

      {/* Üst durum çubuğu */}
      <div className="absolute left-0 right-0 top-0 z-30 px-3 pt-11">
        <div className="flex items-center gap-2 rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)]/92 px-3 py-2 shadow-sm backdrop-blur">
          <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[var(--adacayi)]" />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--adacayi)]">Canlı sürüş</p>
            <p className="truncate text-xs font-semibold text-[var(--baslik)]">{route.originStopName} → {route.destinationStopName}</p>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${isFull ? 'bg-[var(--kiremit)] text-white' : 'border border-[var(--kenar)] bg-[var(--zemin)] text-[var(--baslik)]'}`}>
              🪑 {filledSeats}/{seatCount}
            </span>
            <button onClick={onToggleHandsFree} className="rounded-full border border-[var(--kenar)] bg-[var(--zemin)] px-2.5 py-1 text-[11px] font-medium text-[var(--baslik)]">Eller serbest</button>
          </div>
        </div>
      </div>

      {/* Alt sheet — peek/half/full; içerik öncelik sırasına göre (peek en üstü gösterir) */}
      <BottomSheet state={sheetState} onStateChange={onSheetStateChange} peekHeight={232}>
        <div className="space-y-4 pb-2">
          {/* ── Bekleyen talepler (peek öncelikli) / Sıradaki durak ── */}
          {(effectivePending || intents.length > 0) ? (
            <section>
              <SectionTitle tone="accent" count={(effectivePending ? 1 : 0) + intents.length}>Bekleyen talepler</SectionTitle>

              {effectivePending && (
                <article className="mt-2 rounded-[16px] border border-[var(--kiremit)]/30 bg-[rgba(217,108,74,0.06)] p-3.5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,var(--corp-accent),var(--adacayi))] text-sm font-semibold text-white">{initials(effectivePending.passengerName)}</span>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-semibold text-[var(--baslik)]">{effectivePending.passengerName}</h3>
                      <p className="text-[11px] text-[var(--altmetin)]">{qualityLabel(effectivePending.matchQuality)} eşleşme{extraPending > 0 ? ` · +${extraPending} talep daha` : ''}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-[var(--adacayi)]">+{rewardPoints}</p>
                      <p className="text-[10px] text-[var(--altmetin)]">puan</p>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-[12px] bg-[var(--zemin)] px-3 py-2">
                      <p className="text-[var(--altmetin)]">Biniş</p>
                      <p className="truncate font-semibold text-[var(--baslik)]">{effectivePending.originStopName}</p>
                      <p className="text-[var(--altmetin)]">{metersLabel(effectivePending.pickupWalkMeters)} yürüme</p>
                    </div>
                    <div className="rounded-[12px] bg-[var(--zemin)] px-3 py-2">
                      <p className="text-[var(--altmetin)]">İniş</p>
                      <p className="truncate font-semibold text-[var(--baslik)]">{effectivePending.destinationStopName}</p>
                      <p className="text-[var(--altmetin)]">{metersLabel(effectivePending.destinationWalkMeters)} yürüme</p>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button type="button" disabled={statusLoading} onClick={() => onAccept(effectivePending.id)} className="rounded-[14px] bg-[var(--kiremit)] py-3 text-sm font-semibold text-white disabled:opacity-45">Kabul et</button>
                    <button type="button" disabled={statusLoading} onClick={() => onReject(effectivePending.id)} className="rounded-[14px] border border-[var(--kenar)] bg-[var(--zemin)] py-3 text-sm font-semibold text-[var(--altmetin)] disabled:opacity-45">Reddet</button>
                  </div>
                </article>
              )}

              {intents.map((intent) => (
                <div key={intent.intentId} className="mt-2 flex items-center justify-between gap-2 rounded-[14px] border border-[#2563EB]/25 bg-[#2563EB]/5 px-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-xs font-bold text-white">{intent.passengerName.charAt(0).toUpperCase()}</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--baslik)]">{intent.passengerName}</p>
                      <p className="truncate text-[11px] text-[var(--altmetin)]">Rota üstünde · {intent.stopName} · {metersLabel(intent.distanceMeters)} uzakta</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button onClick={() => onAcceptIntent(intent.intentId)} className="rounded-full bg-[#2563EB] px-3 py-1 text-[11px] font-semibold text-white">Kabul</button>
                    <button onClick={() => onDismissIntent(intent.intentId)} className="text-xs text-[var(--altmetin)]">✕</button>
                  </div>
                </div>
              ))}
            </section>
          ) : (
            <section>
              <SectionTitle tone="sage">Sıradaki durak</SectionTitle>
              {nextStop ? (
                <div className="mt-2 rounded-[16px] border border-[var(--kenar)] bg-[var(--zemin)] p-3.5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--kiremit)] text-xs font-bold text-white">{nextStopNo}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--baslik)]">{nextStop.originStopName}</p>
                      <p className="text-[11px] text-[var(--altmetin)]">{nextStop.passengerName} · 🚶 {stopDistanceLabel(nextStop.pickupWalkMeters)} · ⏱ ~{minutesLabel(route.routeDurationSeconds)}</p>
                    </div>
                    <span className="shrink-0 text-[11px] text-[var(--altmetin)]">{activeStops.length} durak</span>
                  </div>
                  <button type="button" onClick={onNavigate} className="mt-3 w-full rounded-[14px] bg-[var(--corp-accent)] py-3 text-sm font-bold text-white">🧭 Navigasyona aktar</button>
                </div>
              ) : (
                <div className="mt-2 rounded-[16px] border border-[var(--kenar)] bg-[var(--zemin)] p-4 text-center">
                  <p className="text-sm text-[var(--altmetin)]">Henüz talep yok</p>
                  <p className="mt-0.5 text-[11px] text-[var(--altmetin)]/70">Rotandan geçen yolcular burada görünecek</p>
                  <button type="button" onClick={onNavigate} className="mt-3 w-full rounded-[14px] bg-[var(--corp-accent)] py-3 text-sm font-bold text-white">🧭 Navigasyona aktar</button>
                </div>
              )}
            </section>
          )}

          {/* ── Kabul edilen duraklar ── */}
          {approvedRequests.length > 0 && (
            <section>
              <SectionTitle count={activeStops.length}>Kabul edilen duraklar</SectionTitle>
              <div className="mt-2 overflow-hidden rounded-[16px] border border-[var(--kenar)] bg-[var(--zemin)]">
                {approvedRequests.map((request, index) => {
                  const passed = passedStopIds.has(request.id);
                  const isNext = !passed && request.id === nextStop?.id;
                  return (
                    <div key={request.id} className={`flex items-center gap-3 px-3.5 py-3 ${index > 0 ? 'border-t border-[var(--kenar)]' : ''} ${passed ? 'opacity-45' : ''}`}>
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm ${passed ? 'bg-[var(--altmetin)]' : isNext ? 'bg-[var(--kiremit)]' : 'bg-[var(--adacayi)]'}`}>
                        {passed ? '✓' : index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={`truncate text-sm font-semibold text-[var(--baslik)] ${passed ? 'line-through' : ''}`}>{request.originStopName}{isNext ? ' · Sıradaki' : ''}</p>
                        <p className="truncate text-[11px] text-[var(--altmetin)]">{request.passengerName} · {stopDistanceLabel(request.pickupWalkMeters)}</p>
                        {isNext && (
                          <div className="mt-1.5 flex items-center gap-2">
                            <button onClick={() => { setPassedStopIds((p) => new Set(p).add(request.id)); setWaitingStopId(null); }} className="rounded-full border border-[var(--kenar)] bg-[var(--kart)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--baslik)]">Bindi</button>
                            {waitingStopId === request.id ? (
                              <WaitCountdown />
                            ) : (
                              <button onClick={() => setWaitingStopId(request.id)} className="rounded-full border border-[var(--kenar)] bg-[var(--kart)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--kiremit)]">Bekle</button>
                            )}
                            <button onClick={() => { setPassedStopIds((p) => new Set(p).add(request.id)); setWaitingStopId(null); }} className="rounded-full border border-[var(--kenar)] bg-[var(--kart)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--altmetin)]">Gelmedi · devam</button>
                          </div>
                        )}
                      </div>
                      {!passed && (
                        <button type="button" disabled={statusLoading} onClick={() => onCancelStop(request.id)} className="shrink-0 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 disabled:opacity-45">İptal</button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* ── Rota & navigasyon ── */}
          <section>
            <SectionTitle tone="sage">Rota &amp; navigasyon</SectionTitle>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-[14px] border border-[var(--kenar)] bg-[var(--zemin)] p-2.5">
                <p className="text-sm font-bold text-[var(--baslik)]">{minutesLabel(route.routeDurationSeconds)}</p>
                <p className="text-[10px] text-[var(--altmetin)]">Süre</p>
              </div>
              <div className="rounded-[14px] border border-[var(--kenar)] bg-[var(--zemin)] p-2.5">
                <p className="text-sm font-bold text-[var(--baslik)]">{kmLabel(route.routeDistanceMeters)}</p>
                <p className="text-[10px] text-[var(--altmetin)]">Mesafe</p>
              </div>
              <div className="flex flex-col items-center justify-center rounded-[14px] border border-[var(--kenar)] bg-[var(--zemin)] p-1.5">
                {onSeatChange ? (
                  <SeatStepper value={seatCount} min={filledSeats || 1} disabled={seatSaving} onChange={onSeatChange} />
                ) : (
                  <p className="text-sm font-bold text-[var(--baslik)]">{seatCount}</p>
                )}
                <p className="text-[10px] text-[var(--altmetin)]">Koltuk</p>
              </div>
            </div>

            <button type="button" onClick={onNavigate} className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-[16px] bg-[var(--corp-accent)] py-3.5 text-sm font-bold text-white">
              🧭 Navigasyona aktar
            </button>
            <p className="mt-1 text-center text-[10px] text-[var(--altmetin)]">Google Maps · CarPlay · Android Auto</p>

            <button type="button" disabled={endingTrip} onClick={onEndTrip} className="mt-2.5 w-full rounded-[16px] border border-red-300 bg-red-50 py-3 text-sm font-semibold text-red-700 disabled:opacity-45">
              {endingTrip ? 'Bitiriliyor…' : 'Sürüşü bitir'}
            </button>
          </section>
        </div>
      </BottomSheet>
    </div>
  );
}

// ── Sürüş Özeti ──────────────────────────────────────────────────────────────

interface SummaryProps {
  passengers: number;
  points: number;
  km: number;
  onDone: () => void;
}

export function TripSummaryScreen({ passengers, points, km, onDone }: SummaryProps) {
  return (
    <div className={`${PHONE} flex items-center justify-center px-6`} style={{ zIndex: 10, background: 'var(--zemin)' }}>
      <div className="w-full overflow-hidden rounded-[28px] border border-[var(--kenar)] bg-[var(--kart)] shadow-xl shadow-black/10">
        <div className="p-6 text-center">
          <p className="text-3xl">🎉</p>
          <p className="mt-2 text-[11px] uppercase tracking-[0.18em] text-[var(--altmetin)]">Sürüş tamamlandı</p>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-[16px] bg-[var(--zemin)] p-3">
              <p className="text-lg font-bold text-[var(--baslik)]">{passengers}</p>
              <p className="text-[10px] text-[var(--altmetin)]">Yolcu</p>
            </div>
            <div className="rounded-[16px] bg-[var(--zemin)] p-3">
              <p className="text-lg font-bold text-[var(--adacayi)]">+{points}</p>
              <p className="text-[10px] text-[var(--altmetin)]">Puan</p>
            </div>
            <div className="rounded-[16px] bg-[var(--zemin)] p-3">
              <p className="text-lg font-bold text-[var(--baslik)]">{km}km</p>
              <p className="text-[10px] text-[var(--altmetin)]">Mesafe</p>
            </div>
          </div>
          <button type="button" onClick={onDone} className="mt-5 w-full rounded-[16px] bg-[var(--kiremit)] py-3.5 text-sm font-semibold text-white">Tamam</button>
        </div>
      </div>
    </div>
  );
}
