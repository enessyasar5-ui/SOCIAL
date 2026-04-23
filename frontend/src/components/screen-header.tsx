import type { ReactNode } from 'react';

interface ScreenHeaderProps {
  eyebrow: string;
  title: string;
  description?: string;
  right?: ReactNode;
}

export function ScreenHeader({ eyebrow, title, description, right }: ScreenHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0] text-[var(--altmetin)]">{eyebrow}</p>
        <h2 className="text-[22px] font-semibold text-[var(--baslik)]">{title}</h2>
        {description ? <p className="text-sm text-[var(--altmetin)]">{description}</p> : null}
      </div>
      {right}
    </div>
  );
}
