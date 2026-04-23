interface StatCardProps {
  label: string;
  value: string;
  accent?: 'brick' | 'sage';
}

export function StatCard({ label, value, accent }: StatCardProps) {
  const accentClass =
    accent === 'brick'
      ? 'border-[var(--kiremit)]/40'
      : accent === 'sage'
        ? 'border-[var(--adacayi)]/40'
        : 'border-[var(--kenar)]';

  return (
    <article
      className={`rounded-[14px] border p-3 ${accentClass} bg-[var(--kart)] transition-colors duration-200`}
    >
      <p className="text-xs text-[var(--altmetin)]">{label}</p>
      <strong className="mt-2 block text-[22px] font-semibold text-[var(--baslik)]">{value}</strong>
    </article>
  );
}
