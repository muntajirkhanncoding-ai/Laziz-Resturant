import { Menu as MenuIcon } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { initials, roleLabel } from '../../lib/format';

const titles = {
  '/': 'Dashboard',
  '/floor': 'Floor Plan',
  '/reservations': 'Reservations',
  '/orders': 'Orders & POS',
  '/menu': 'Menu Management',
  '/customers': 'Customers',
  '/reports': 'Reports & Analytics',
  '/staff': 'Staff & Roles',
  '/settings': 'Settings',
};

export default function Topbar({ onMenu }) {
  const { pathname } = useLocation();
  const user = useAuthStore((state) => state.user);
  const title = titles[pathname] || 'Laziz';
  const date = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/70 bg-cream/80 backdrop-blur">
      <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            onClick={onMenu}
            className="rounded-lg p-2 text-stone-500 hover:bg-stone-200/60 lg:hidden"
            aria-label="Open menu"
          >
            <MenuIcon size={20} />
          </button>
          <div>
            <h1 className="font-display text-xl font-semibold text-ink sm:text-2xl">{title}</h1>
            <p className="hidden text-xs text-stone-400 sm:block">{date}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-stone-500 ring-1 ring-stone-200 sm:block">
            {roleLabel(user?.role)}
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">
            {initials(user?.name)}
          </div>
        </div>
      </div>
    </header>
  );
}
