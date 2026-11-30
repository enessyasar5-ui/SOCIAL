import type { ReactNode } from 'react';

interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
}

interface SegmentedControlProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  size?: 'md' | 'sm';
  className?: string;
}

/**
 * Eşit genişlikli seçenekler; seçili olanın arkasındaki hap kayarak yer değiştirir.
 * Kayma animasyonu .motion-slide ile gelir (index.css) — animasyonlar kapalıysa anında atlar.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  disabled = false,
  size = 'md',
  className = '',
}: SegmentedControlProps<T>) {
  const activeIndex = options.findIndex((option) => option.value === value);
  const sizing =
    size === 'sm'
      ? { outer: 'rounded-[12px]', inner: 'rounded-[10px]', button: 'h-8 min-w-[40px] px-3 text-xs' }
      : { outer: 'rounded-[14px]', inner: 'rounded-[12px]', button: 'h-10 text-sm' };

  return (
    <div className={`relative flex border border-[var(--kenar)] p-1 ${sizing.outer} ${className}`}>
      {activeIndex >= 0 ? (
        <span
          aria-hidden
          className={`motion-slide pointer-events-none absolute inset-y-1 left-1 bg-[var(--ana)] ${sizing.inner}`}
          style={{
            width: `calc((100% - 0.5rem) / ${options.length})`,
            transform: `translateX(${activeIndex * 100}%)`,
          }}
        />
      ) : null}
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            className={`relative z-10 flex-1 font-medium ${sizing.inner} ${sizing.button} ${
              active ? 'text-[var(--ana-yazi)]' : 'text-[var(--altmetin)]'
            }`}
            onClick={() => onChange(option.value)}
            disabled={disabled}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
