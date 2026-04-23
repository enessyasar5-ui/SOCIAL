import type { ReactNode } from 'react';

interface SettingRowProps {
  label: string;
  description?: string;
  control: ReactNode;
}

export function SettingRow({ label, description, control }: SettingRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-[14px] border border-[var(--kenar)] bg-[var(--kart)] px-4 py-3">
      <div>
        <p className="text-sm font-medium text-[var(--baslik)]">{label}</p>
        {description ? <p className="text-xs text-[var(--altmetin)]">{description}</p> : null}
      </div>
      <div>{control}</div>
    </div>
  );
}
