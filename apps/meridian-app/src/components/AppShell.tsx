import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import {
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  ClipboardList,
  Compass,
  ExternalLink,
  FileText,
  GraduationCap,
  IdCard,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Moon,
  Search,
  Shield,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { t } from '@meridian/shared';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { to: '/dashboard', key: 'nav_dashboard', icon: Compass },
  { to: '/courses', key: 'nav_courses', icon: BookOpen },
  { to: '/papers', key: 'nav_papers', icon: FileText },
  { to: '/reports', key: 'nav_reports', icon: BarChart3 },
  { to: '/schedule', key: 'nav_schedule', icon: CalendarDays },
  { to: '/centers', key: 'nav_centers', icon: MapPin },
  { to: '/teachers', key: 'nav_teachers', icon: Users },
  { to: '/messages', key: 'nav_messages', icon: MessageSquare },
  { to: '/forms', key: 'nav_forms', icon: ClipboardList },
  { to: '/id-card', key: 'nav_profile', icon: IdCard },
];

export function MeridianLogo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5 group shrink-0">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#76FB91] text-black shadow-sm transition-transform group-hover:scale-105">
        <GraduationCap className="h-4 w-4 stroke-[2.2]" />
      </span>
      {!compact && (
        <span className="font-display text-base font-bold tracking-tight text-[var(--ink)]">
          Meridian
        </span>
      )}
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, profile, isStaff, opsAppUrl, locale, setLocale, theme, toggleTheme, login, logout, authFallbackUrl } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[var(--bg)] text-[var(--ink)]">
      {/* Desktop slim left rail (Lighthouse / Growly inspired) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 border-r border-[var(--border)] bg-[var(--surface)] sticky top-0 h-screen px-3.5 py-5">
        <div className="px-2 pb-5 flex items-center justify-between">
          <MeridianLogo />
          <span className="font-mono text-[10px] rounded-full border border-[var(--border)] px-2 py-0.5 text-[var(--ink-muted)]">
            {profile?.batchYear || '2027'}
          </span>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ to, key, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                  isActive
                    ? 'bg-black text-white dark:bg-[#143338] dark:text-[#65FFDA] dark:border dark:border-[#1E454C]'
                    : 'text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]'
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{t(locale, key)}</span>
            </NavLink>
          ))}
        </nav>

        <div className="pt-4 border-t border-[var(--border)] space-y-2">
          <Link
            to="/rewards"
            className="flex items-center justify-between rounded-xl bg-[var(--surface-muted)] px-3 py-2 text-xs hover:opacity-90"
          >
            <span className="inline-flex items-center gap-2 font-medium">
              <Award className="h-3.5 w-3.5 text-[#D97706]" />
              {t(locale, 'rewards_title')}
            </span>
            <span className="font-mono font-semibold tabular-nums">{profile?.rewardPoints || 0}</span>
          </Link>
          {isStaff && opsAppUrl && (
            <a
              href={opsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl bg-[#76FB91]/20 border border-[#76FB91]/50 dark:bg-[#143338] dark:border-[#1E454C] px-3 py-2 text-xs font-semibold text-emerald-950 dark:text-[#65FFDA] hover:opacity-90"
            >
              <span className="inline-flex items-center gap-2">
                <Shield className="h-3.5 w-3.5" />
                Staff Console
              </span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
          <a
            href="/docs/Meridian_Academy_Documentation.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-xl px-3 py-1.5 text-xs text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            <span>Handbook PDF</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-16 border-b border-[var(--border)] bg-[var(--surface)]/92 backdrop-blur-md px-4 lg:px-7 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)]"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="lg:hidden">
              <MeridianLogo />
            </div>
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden sm:flex items-center gap-2.5 h-9 w-64 xl:w-80 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 text-xs text-[var(--ink-muted)] hover:border-slate-400 transition"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="flex-1 text-left">Search papers, courses, centers...</span>
              <kbd className="font-mono text-[10px] rounded bg-[var(--surface)] border border-[var(--border)] px-1.5 py-0.5">
                Cmd+K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface-muted)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={cn(
                  'rounded-full px-2.5 py-1 font-medium transition',
                  locale === 'en' ? 'bg-black text-white dark:bg-[#53F2C4] dark:text-[#071916]' : 'text-[var(--ink-muted)]'
                )}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale('si')}
                className={cn(
                  'rounded-full px-2.5 py-1 font-medium transition',
                  locale === 'si' ? 'bg-black text-white dark:bg-[#53F2C4] dark:text-[#071916]' : 'text-[var(--ink-muted)]'
                )}
              >
                සිං
              </button>
            </div>

            <Button variant="outline" size="icon" onClick={toggleTheme} aria-label="Toggle light or dark mode">
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            {user ? (
              <div className="flex items-center gap-2">
                <Link to="/id-card" className="hidden sm:flex items-center gap-2 rounded-full border border-[var(--border)] pl-1 pr-3 py-1 hover:bg-[var(--surface-muted)]">
                  <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-blue-600 text-xs font-semibold text-white">
                    {user.photoURL ? (
                      <img src={user.photoURL} alt={user.displayName || 'Student'} className="h-full w-full object-cover" />
                    ) : (
                      (user.displayName || user.email || 'M').slice(0, 1).toUpperCase()
                    )}
                  </span>
                  <span className="max-w-[120px] truncate text-xs font-medium">{profile?.displayName || user.displayName}</span>
                </Link>
                <Button variant="ghost" size="icon" onClick={logout} aria-label="Sign out">
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <Button variant="dark" size="sm" onClick={login}>
                {t(locale, 'nav_sign_in')}
              </Button>
            )}
          </div>
        </header>

        {authFallbackUrl && (
          <div className="bg-amber-50 dark:bg-amber-500/15 border-b border-amber-200 dark:border-amber-500/30 px-4 py-2 text-center text-xs">
            Sign-in popup blocked inside preview.{' '}
            <a href={authFallbackUrl} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
              Open in Browser to Sign In
            </a>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      {/* Mobile Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} />
          <div className="relative z-10 w-72 bg-[var(--surface)] h-full p-5 flex flex-col border-r border-[var(--border)]">
            <div className="flex items-center justify-between mb-6">
              <MeridianLogo />
              <button type="button" onClick={() => setDrawerOpen(false)} className="h-8 w-8 rounded-full border border-[var(--border)] flex items-center justify-center">
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="space-y-1 flex-1 overflow-y-auto">
              {NAV_ITEMS.map(({ to, key, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setDrawerOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium',
                      isActive ? 'bg-black text-white dark:bg-[#53F2C4] dark:text-[#071916]' : 'text-[var(--ink-muted)]'
                    )
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{t(locale, key)}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Command Palette (Cmd+K) */}
      {cmdOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
          <div className="fixed inset-0 bg-black/45 backdrop-blur-sm" onClick={() => setCmdOpen(false)} />
          <Command className="relative z-10 w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden">
            <div className="flex items-center border-b border-[var(--border)] px-4">
              <Search className="h-4 w-4 text-[var(--ink-muted)] mr-2.5" />
              <Command.Input
                autoFocus
                placeholder="Jump to courses, papers, centers, or Student ID..."
                className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-[var(--ink-muted)]"
              />
            </div>
            <Command.List className="max-h-72 overflow-y-auto p-2">
              <Command.Empty className="py-6 text-center text-xs text-[var(--ink-muted)]">Nothing matched.</Command.Empty>
              <Command.Group heading="Pages" className="text-[11px] font-mono uppercase text-[var(--ink-muted)] px-2 py-1">
                {NAV_ITEMS.map(({ to, key, icon: Icon }) => (
                  <Command.Item
                    key={to}
                    onSelect={() => {
                      navigate(to);
                      setCmdOpen(false);
                    }}
                    className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm text-[var(--ink)] aria-selected:bg-[var(--surface-muted)]"
                  >
                    <Icon className="h-4 w-4 text-[var(--ink-muted)]" />
                    <span>{t(locale, key)}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            </Command.List>
          </Command>
        </div>
      )}
    </div>
  );
}
