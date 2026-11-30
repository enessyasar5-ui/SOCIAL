interface StatCardProps {
  label: string;
  value: string;
  /** puan = sarı (kazanç), ana = yeşil, ikincil = koyu zeytin */
  accent?: 'puan' | 'ana' | 'ikincil';
}

export function StatCard({ label, value, accent }: StatCardProps) {
  const accentClass =
    accent === 'puan'
      ? 'border-[var(--vurgu)]/70'
      : accent === 'ana'
        ? 'border-[var(--ana)]/40'
        : accent === 'ikincil'
          ? 'border-[var(--ikincil)]/40'
          : 'border-[var(--kenar)]';

  return (
    <article
      className={`rounded-[14px] border p-3 ${accentClass} bg-[var(--kart)] transition-colors duration-200`}
    >
      <p className="flex items-center gap-1.5 text-xs text-[var(--altmetin)]">
        {accent === 'puan' ? <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--vurgu)]" /> : null}
        {label}
      </p>
      <strong className="mt-2 block text-[22px] font-semibold text-[var(--baslik)]">{value}</strong>
    </article>
  );
}
