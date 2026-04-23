import { NavLink } from 'react-router-dom';
import { useAppStore } from '../store/app-store';

const tabs = [
  { to: '/profile', label: 'Profil' },
  { to: '/transport', label: 'Ulasim' },
  { to: '/events', label: 'Etkinlik' },
];

export function BottomNav() {
  const mode = useAppStore((state) => state.mode);

  return (
    <nav
      className={`fixed bottom-0 left-1/2 z-20 flex h-[52px] w-full max-w-[480px] -translate-x-1/2 items-center border-t border-[var(--kenar)] px-2 ${
        mode === 'corporate' ? 'bg-[var(--corp-accent)]' : 'bg-[var(--kart)]'
      }`}
    >
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            `flex h-full flex-1 items-center justify-center text-sm font-medium ${
              isActive ? 'text-[var(--kiremit)]' : 'text-[var(--altmetin)]'
            }`
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}
