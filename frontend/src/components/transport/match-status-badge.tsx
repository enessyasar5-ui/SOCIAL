interface Props {
  tone: 'warning' | 'error' | 'success';
  children: React.ReactNode;
}

const TONE_CLASSES: Record<Props['tone'], string> = {
  warning: 'bg-amber-100 text-amber-800 border-amber-200',
  error: 'bg-red-100 text-red-800 border-red-200',
  success: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

export function MatchStatusBadge({ tone, children }: Props) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-[2px] text-[11px] font-medium ${TONE_CLASSES[tone]}`}
    >
      {children}
    </span>
  );
}
