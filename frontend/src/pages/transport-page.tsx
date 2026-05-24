import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchDriverProfile } from '../lib/api';
import { PassengerView } from '../components/transport/passenger-view';
import { DriverView } from '../components/transport/driver-view';

type Role = 'passenger' | 'driver';

export function TransportPage() {
  const [role, setRole] = useState<Role>('passenger');

  const driverProfileQuery = useQuery({
    queryKey: ['drivers', 'me'],
    queryFn: fetchDriverProfile,
    retry: false,
  });

  const isApprovedDriver =
    driverProfileQuery.data?.status === 'APPROVED' || driverProfileQuery.data?.status === 'ACTIVE';

  return (
    <div className="space-y-4">
      {isApprovedDriver ? (
        <div
          role="tablist"
          className="grid grid-cols-2 gap-1 rounded-full border border-[var(--kenar)] bg-[var(--kart)] p-[3px] text-[12px] font-medium"
        >
          <button
            type="button"
            role="tab"
            aria-selected={role === 'passenger'}
            onClick={() => setRole('passenger')}
            className={`rounded-full px-3 py-[6px] transition ${
              role === 'passenger'
                ? 'bg-[var(--kiremit)] text-white shadow-sm'
                : 'text-[var(--altmetin)]'
            }`}
          >
            Yolcu
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={role === 'driver'}
            onClick={() => setRole('driver')}
            className={`rounded-full px-3 py-[6px] transition ${
              role === 'driver'
                ? 'bg-[var(--kiremit)] text-white shadow-sm'
                : 'text-[var(--altmetin)]'
            }`}
          >
            Sürücü
          </button>
        </div>
      ) : null}

      {role === 'passenger' || !isApprovedDriver ? <PassengerView /> : <DriverView />}
    </div>
  );
}
