import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import {
  Activity,
  BarChart3,
  BookOpenCheck,
  Building2,
  CalendarDays,
  CheckSquare,
  ClipboardCheck,
  FileSpreadsheet,
  FileText,
  KanbanSquare,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Moon,
  QrCode,
  ReceiptText,
  Scale,
  Search,
  Shield,
  Sun,
  Users,
  Wallet,
  X,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { useOps } from '@/context/OpsContext';
import { OpsBadge, OpsButton, OpsCard, cn } from '@/components/OpsPrimitives';

interface NavGroup {
  label: string;
  items: Array<{ to: string; label: string; icon: React.FC<{ className?: string }>; minRole?: string }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Command',
    items: [
      { to: '/', label: 'Overview', icon: LayoutDashboard },
      { to: '/analytics', label: 'Analytics', icon: BarChart3 },
      { to: '/board', label: 'Task Board', icon: KanbanSquare },
      { to: '/calendar', label: 'Calendar', icon: CalendarDays },
    ],
  },
  {
    label: 'Exams & Marking',
    items: [
      { to: '/exams', label: 'Exam Studio', icon: BookOpenCheck },
      { to: '/marking', label: 'Marking Queue', icon: ClipboardCheck },
      { to: '/regrades', label: 'Regrades', icon: Scale },
      { to: '/payroll', label: 'Marker Payroll', icon: Wallet },
    ],
  },
  {
    label: 'Operations',
    items: [
      { to: '/scanner', label: 'Hall Scanner', icon: QrCode },
      { to: '/centers', label: 'Exam Centers', icon: Building2 },
      { to: '/contacts', label: 'Students & IDs', icon: Users },
      { to: '/forms', label: 'Form Studio', icon: FileSpreadsheet },
    ],
  },
  {
    label: 'Finance & Desk',
    items: [
      { to: '/finance', label: 'Bank Slips', icon: CheckSquare },
      { to: '/invoices', label: 'Invoice Builder', icon: ReceiptText },
      { to: '/comms', label: 'Email & Chat', icon: Mail },
      { to: '/governance', label: 'Roles & Audit', icon: Shield },
    ],
  },
];

const QUICK_ROUTES = NAV_GROUPS.flatMap((g) => g.items);

export function OpsShell({ children }: { children: React.ReactNode }) {
  const { user, authLoading, staff, staffError, openExternalUrl, theme, toggleTheme, signIn, signOut, overview, studentAppUrl } = useOps();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] text-[var(--ink)]">
        <div className="flex items-center gap-3 text-sm text-[var(--ink-muted)]">
          <Activity className="h-4 w-4 animate-pulse text-[var(--mint)]" />
          Checking staff session...
        </div>
      </div>
    );
  }

  // Staff Sign-In Gate (28_SignIn)
  if (!user || !staff) {
    return (
      <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)]">
        <header className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)] bg-[var(--rail)]/90 backdrop-blur">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-[var(--cta-bg)] text-[var(--cta-ink)] flex items-center justify-center font-bold text-sm tracking-tight">
              M
            </div>
            <div>
              <div className="text-sm font-semibold leading-tight">Meridian Ops</div>
              <div className="ops-caption">Staff Operations Suite</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {studentAppUrl && (
              <a
                href={studentAppUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border)] px-3 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
              >
                Student Portal <ExternalLink className="h-3 w-3" />
              </a>
            )}
            <OpsButton variant="outline" size="icon" onClick={toggleTheme} aria-label="Toggle color theme">
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </OpsButton>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <OpsCard className="w-full max-w-md p-7 synetica-aurora space-y-6">
            <div className="space-y-2">
              <OpsBadge tone="mint">Restricted Staff Access</OpsBadge>
              <h1 className="text-2xl font-bold tracking-tight">Sign in to Meridian Ops</h1>
              <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                Authorized directors, coordinators, subject leads, marking panelists, and hall invigilators may continue with their academy Google account.
              </p>
            </div>

            {staffError && (
              <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{staffError}</span>
                </div>
                {openExternalUrl && (
                  <a
                    href={openExternalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold underline"
                  >
                    Open in new browser tab <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}

            <div className="space-y-3">
              {!user ? (
                <OpsButton onClick={signIn} className="w-full h-11 text-sm rounded-xl">
                  Continue with Google
                </OpsButton>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-xs space-y-1">
                    <div>Signed in as <span className="font-semibold">{user.email}</span></div>
                    <div className="text-[var(--ink-muted)]">Sign in with your academy owner or assigned staff Google account to continue.</div>
                  </div>
                  <OpsButton variant="outline" onClick={signOut} className="w-full h-10 rounded-xl">
                    <LogOut className="h-4 w-4" /> Switch Google account
                  </OpsButton>
                </div>
              )}
              <a
                href="/docs/Meridian_Academy_Documentation.pdf"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-1.5 text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] pt-1"
              >
                <FileText className="h-3.5 w-3.5" /> Read Academy Handbook (PDF)
              </a>
            </div>
          </OpsCard>
        </main>
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-4 border-b border-[var(--border)]">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-[var(--cta-bg)] text-[var(--cta-ink)] flex items-center justify-center font-bold text-sm">
            M
          </div>
          <div>
            <div className="text-sm font-semibold leading-none">Meridian Ops</div>
            <div className="ops-caption mt-1">{staff.role.replace(/_/g, ' ')}</div>
          </div>
        </div>
        <button
          type="button"
          className="lg:hidden p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)]"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            <div className="ops-caption px-2.5 pb-1">{group.label}</div>
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setDrawerOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition',
                      isActive
                        ? 'bg-[var(--mint-active-bg)] text-[var(--mint-active-ink)]'
                        : 'text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]'
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                  {item.to === '/finance' && (overview?.kpis.slipsPending || 0) > 0 && (
                    <span className="ml-auto rounded-full bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] text-amber-700 dark:text-[#D98A3C]">
                      {overview?.kpis.slipsPending}
                    </span>
                  )}
                  {item.to === '/contacts' && (overview?.kpis.pendingNic || 0) > 0 && (
                    <span className="ml-auto rounded-full bg-[#76FB91]/30 px-1.5 py-0.5 font-mono text-[10px] text-emerald-900 dark:text-[#53F2C4]">
                      {overview?.kpis.pendingNic}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-[var(--border)] space-y-2">
        <div className="rounded-xl bg-[var(--surface-muted)] p-2.5">
          <div className="text-xs font-semibold truncate">{staff.displayName || user.displayName || 'Staff Member'}</div>
          <div className="text-[11px] text-[var(--ink-muted)] truncate">{user.email}</div>
        </div>
        <div className="flex items-center gap-2">
          <OpsButton variant="outline" size="sm" onClick={toggleTheme} className="flex-1">
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            {theme === 'dark' ? 'Synetica Light' : 'Obsidian Dark'}
          </OpsButton>
          <OpsButton variant="ghost" size="icon" onClick={signOut} aria-label="Sign out">
            <LogOut className="h-4 w-4" />
          </OpsButton>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg)] text-[var(--ink)]">
      {/* Desktop Sticky Rail */}
      <aside className="hidden lg:block w-[240px] shrink-0 border-r border-[var(--border)] bg-[var(--rail)] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} />
          <aside className="relative w-[260px] max-w-[82vw] bg-[var(--rail)] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Synetica Pill Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--rail)]/90 backdrop-blur px-4 lg:px-6 h-14">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)]"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 h-9 text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] w-48 sm:w-72"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="truncate">Jump to module...</span>
              <span className="ml-auto font-mono text-[10px] opacity-70 hidden sm:inline">Ctrl+K</span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <OpsBadge tone="mint" className="hidden sm:inline-flex">
              {overview ? `${overview.kpis.activeCenters} Centers` : 'Ready'}
            </OpsBadge>
            <a
              href="/docs/Meridian_Academy_Documentation.pdf"
              target="_blank"
              rel="noreferrer"
              className="hidden md:inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border)] px-3 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              <FileText className="h-3.5 w-3.5" /> Docs
            </a>
            {studentAppUrl && (
              <a
                href={studentAppUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 items-center gap-1 rounded-full bg-[var(--cta-bg)] px-3 text-xs font-semibold text-[var(--cta-ink)] hover:opacity-90"
              >
                Portal <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto space-y-6">
          {children}
        </main>
      </div>

      {/* Command Palette */}
      {paletteOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/50 p-4" onClick={() => setPaletteOpen(false)}>
          <div className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <Command>
              <div className="flex items-center border-b border-[var(--border)] px-4">
                <Search className="h-4 w-4 text-[var(--ink-muted)]" />
                <Command.Input
                  autoFocus
                  placeholder="Search Meridian Ops pages..."
                  className="w-full bg-transparent px-3 py-3 text-sm outline-none"
                />
                <button type="button" onClick={() => setPaletteOpen(false)} className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <Command.List className="max-h-72 overflow-y-auto p-2">
                <Command.Empty className="py-6 text-center text-xs text-[var(--ink-muted)]">No matching page found.</Command.Empty>
                {QUICK_ROUTES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Command.Item
                      key={item.to}
                      value={item.label}
                      onSelect={() => {
                        navigate(item.to);
                        setPaletteOpen(false);
                      }}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm cursor-pointer aria-selected:bg-[var(--surface-muted)]"
                    >
                      <Icon className="h-4 w-4 text-[var(--ink-muted)]" />
                      {item.label}
                    </Command.Item>
                  );
                })}
              </Command.List>
            </Command>
          </div>
        </div>
      )}
    </div>
  );
}
