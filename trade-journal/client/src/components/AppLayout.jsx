import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BookOpen, Plus, TrendingUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { Button } from './ui.jsx';
import { cn } from '../lib/cn.js';

// Only pages that exist are listed. More arrive in later phases.
const NAV = [{ to: '/', label: 'Journal', icon: BookOpen, end: true }];

export default function AppLayout() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-app-gradient">
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-slate-950/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <NavLink to="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 shadow-glow">
              <TrendingUp className="h-4.5 w-4.5 text-slate-950" />
            </span>
            <span className="hidden sm:block">
              <span className="block text-sm font-semibold leading-none text-white">Trade Journal</span>
              <span className="mt-1 block text-[11px] leading-none text-slate-500">Personal trading log</span>
            </span>
          </NavLink>

          <nav className="flex items-center gap-1">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition',
                    isActive ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-slate-100'
                  )
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <Button size="sm" icon={Plus} onClick={() => navigate('/trades/new')}>
              New Trade
            </Button>
            {user?.name && (
              <div className="hidden text-right md:block">
                <p className="text-xs font-medium text-slate-200">{user.name}</p>
                <p className="text-[10px] uppercase tracking-wider text-slate-500">{user.role}</p>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl animate-fade-in px-4 py-8 pb-32 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
