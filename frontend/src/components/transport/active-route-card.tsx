import type { RouteMatchResponse } from '../../types/api';
import {
  describeRejection,
  describeWarning,
  estimatedCo2SavingsKg,
  formatDepartureTime,
  formatWalkMeters,
} from '../../lib/transport-helpers';
import { MatchStatusBadge } from './match-status-badge';

interface Props {
  match: RouteMatchResponse;
  busy?: boolean;
  onJoin: (match: RouteMatchResponse) => void;
}

export function ActiveRouteCard({ match, busy, onJoin }: Props) {
  const remaining = match.remainingSeats ?? match.availableSeats;
  const co2 = estimatedCo2SavingsKg(match.routeDistanceMeters);
  const rejection = describeRejection(match.rejectionReason);
  const warnings = match.warnings ?? [];
  const disabled = busy || !match.requestable || remaining <= 0;

  return (
    <article className="rounded-[16px] border border-[var(--kenar)] bg-[var(--kart)] p-4 shadow-sm">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-[15px] font-semibold text-[var(--baslik)]">{match.driverName}</h3>
          <p className="text-[11px] text-[var(--altmetin)]">
            {match.context === 'COMPANY' ? 'Şirket içi rota' : 'Bireysel rota'}
          </p>
        </div>
        {match.activeTripStartedAt ? (
          <span className="rounded-full bg-[var(--kiremit)] px-3 py-[3px] text-[12px] font-semibold text-white">
            {formatDepartureTime(match.activeTripStartedAt)}
          </span>
        ) : null}
      </header>

      <div className="mt-3 space-y-2 text-[13px]">
        <div className="flex items-start gap-2">
          <span className="mt-[6px] h-2 w-2 flex-shrink-0 rounded-full bg-emerald-500" />
          <div className="min-w-0">
            <p className="truncate font-medium text-[var(--baslik)]">
              {match.routeOriginStopName} yakını (biniş)
            </p>
            <p className="text-[11px] text-[var(--altmetin)]">
              Sen oradan <span className="font-semibold text-[var(--baslik)]">{formatWalkMeters(match.pickupWalkMeters)}</span> yürü
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <span className="mt-[6px] h-2 w-2 flex-shrink-0 rounded-full bg-[var(--kiremit)]" />
          <div className="min-w-0">
            <p className="truncate font-medium text-[var(--baslik)]">
              {match.routeDestinationStopName} yakını (iniş)
            </p>
            <p className="text-[11px] text-[var(--altmetin)]">
              Hedefe <span className="font-semibold text-[var(--baslik)]">{formatWalkMeters(match.destinationWalkMeters)}</span> yürüyeceksin
            </p>
          </div>
        </div>
      </div>

      {warnings.length > 0 || rejection ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {rejection ? <MatchStatusBadge tone="error">{rejection}</MatchStatusBadge> : null}
          {warnings.map((code) => (
            <MatchStatusBadge key={code} tone="warning">
              {describeWarning(code)}
            </MatchStatusBadge>
          ))}
        </div>
      ) : null}

      <footer className="mt-4 flex items-center justify-between">
        {co2 > 0 ? (
          <span className="text-[11px] text-[var(--karbon,#7A8B76)]">{co2.toFixed(1)} kg CO₂ tasarruf</span>
        ) : <span />}
        <button
          type="button"
          onClick={() => onJoin(match)}
          disabled={disabled}
          className="rounded-full bg-[var(--kiremit)] px-4 py-[6px] text-[12px] font-semibold text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? 'Gönderiliyor…' : `Katıl (${Math.max(0, remaining)} koltuk)`}
        </button>
      </footer>
    </article>
  );
}
