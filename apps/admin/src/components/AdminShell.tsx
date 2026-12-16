'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  Building2,
  CalendarCheck2,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquareWarning,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { isBookingOverdue } from '@/data/adminLogic';
import { useAdminStore } from '@/data/adminStore';
import { Modal } from './Modal';
import { RoleBadge } from './StatusBadge';

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: 'bookings' | 'reviews';
};

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'MAIN',
    items: [
      { href: '/', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/bookings', label: 'Reservations', icon: CalendarCheck2, badgeKey: 'bookings' },
      { href: '/destinations', label: 'Destinations', icon: MapPin },
      { href: '/providers', label: 'Providers', icon: Building2 },
    ],
  },
  {
    title: 'OPERATIONS',
    items: [
      { href: '/reviews', label: 'Reviews', icon: MessageSquareWarning, badgeKey: 'reviews' },
      { href: '/users', label: 'Staff & Users', icon: Users },
      { href: '/audit-log', label: 'Audit Log', icon: ShieldCheck },
    ],
  },
  {
    title: 'OTHER',
    items: [{ href: '/settings', label: 'Settings', icon: Settings }],
  },
];

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Overview',
  '/destinations': 'Destinations',
  '/providers': 'Providers & Services',
  '/bookings': 'Reservations',
  '/reviews': 'Reviews',
  '/users': 'Staff & Users',
  '/audit-log': 'Audit Log',
  '/settings': 'Settings',
};

const THEME_STORAGE_KEY = 'nu-admin-theme';

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { state, currentAdmin, authenticated, syncMode, syncing, refreshState, switchAdmin, loginAdmin, logoutAdmin } =
    useAdminStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [darkMode, setDarkMode] = useState(false);
  const [loginEmail, setLoginEmail] = useState(currentAdmin.email);
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark') {
        setDarkMode(true);
        document.documentElement.classList.add('dark');
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const pendingBookings = useMemo(
    () => state.bookings.filter((b) => b.status === 'PENDING'),
    [state.bookings],
  );
  const overdueBookings = useMemo(
    () => pendingBookings.filter((b) => isBookingOverdue(b)),
    [pendingBookings],
  );
  const pendingReviewsCount = useMemo(
    () => state.reviews.filter((r) => r.status === 'PENDING').length,
    [state.reviews],
  );

  const adminUsers = useMemo(
    () => state.users.filter((u) => u.role !== 'TOURIST'),
    [state.users],
  );

  const searchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    const items: { title: string; subtitle: string; href: string }[] = [];
    for (const d of state.destinations) {
      if (d.name.toLowerCase().includes(q) || d.region.toLowerCase().includes(q)) {
        items.push({ title: d.name, subtitle: `Destination • ${d.region}`, href: '/destinations' });
      }
    }
    for (const b of state.bookings) {
      if (
        b.code.toLowerCase().includes(q) ||
        b.userName.toLowerCase().includes(q) ||
        b.serviceName.toLowerCase().includes(q)
      ) {
        items.push({ title: `${b.code} • ${b.serviceName}`, subtitle: `Booking • ${b.userName}`, href: '/bookings' });
      }
    }
    for (const p of state.providers) {
      if (p.name.toLowerCase().includes(q) || p.region.toLowerCase().includes(q)) {
        items.push({ title: p.name, subtitle: `Provider • ${p.region}`, href: '/providers' });
      }
    }
    return items.slice(0, 8);
  }, [globalQuery, state.destinations, state.bookings, state.providers]);

  const pageTitle = ROUTE_TITLES[pathname] ?? 'Portal';

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = loginAdmin(loginEmail, loginPassword);
    if (res.ok) {
      setLoginPassword('');
      setLoginError('');
    } else {
      setLoginError(res.error ?? 'Unable to sign in.');
    }
  };

  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10 text-ink">
        <div className="w-full max-w-md rounded-[24px] border border-line bg-surface p-7 shadow-float sm:p-8">
          <div className="flex flex-col items-center text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500 text-white shadow-sm">
              <Compass className="h-6 w-6" />
            </span>
            <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight text-ink">
              Nu Engobgn Admin
            </h1>
            <p className="mt-1 text-xs text-muted">
              Sign in with your staff account to manage Ethiopia destinations and reservations.
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink">Staff Email</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@nuengobgn.et"
                className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-hint focus:border-brand-500 focus:bg-surface focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink">Password</label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter password"
                className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-hint focus:border-brand-500 focus:bg-surface focus:outline-none"
              />
            </div>

            {loginError && (
              <p className="rounded-xl border border-danger-400/40 bg-danger-50 px-3 py-2 text-xs font-medium text-danger-700">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              className="w-full rounded-full bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
            >
              Sign In
            </button>
          </form>

          <div className="mt-5 border-t border-line pt-4">
            <div className="mb-2 text-[11px] font-medium text-hint">Quick staff demo accounts:</div>
            <div className="flex flex-wrap gap-1.5">
              {adminUsers.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setLoginEmail(u.email);
                    setLoginPassword('admin1234');
                    setLoginError('');
                  }}
                  className="rounded-full border border-line bg-subtle/70 px-3 py-1 text-[11px] font-medium text-ink transition hover:border-brand-300 hover:bg-subtle"
                >
                  {u.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const initials = currentAdmin.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2);

  const navContent = (
    <div className="flex h-full flex-col border-r border-line bg-sidebar text-ink">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 pb-4 pt-5">
        <Link href="/" className="flex items-center gap-3" onClick={() => setSidebarOpen(false)}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white shadow-sm">
            <Compass className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <div className="text-[15px] font-semibold tracking-tight text-ink">Nu Engobgn</div>
            <div className="text-[11px] font-medium text-hint">ኑ እንጎብኝ • Ethiopia</div>
          </div>
        </Link>
        <button
          type="button"
          className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-ink lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Grouped Nav Links */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3.5 py-2" aria-label="Admin navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-hint">
              {group.title}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
                const Icon = item.icon;
                const badge =
                  item.badgeKey === 'bookings'
                    ? pendingBookings.length
                    : item.badgeKey === 'reviews'
                      ? pendingReviewsCount
                      : 0;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-all ${
                      active
                        ? 'bg-brand-500 text-white shadow-sm'
                        : 'text-muted hover:bg-subtle/90 hover:text-ink'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className={`h-[17px] w-[17px] ${active ? 'text-white' : 'text-hint'}`} />
                      {item.label}
                    </span>
                    {badge > 0 && (
                      <span
                        className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${
                          item.badgeKey === 'bookings' && overdueBookings.length > 0
                            ? 'bg-accent-500 text-white'
                            : active
                              ? 'bg-white/20 text-white'
                              : 'bg-subtle text-ink'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </Link>
                );
              })}

              {/* Dark Mode Toggle inside OTHER group (matches reference UI) */}
              {group.title === 'OTHER' && (
                <button
                  type="button"
                  onClick={toggleDarkMode}
                  role="switch"
                  aria-checked={darkMode}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-[13.5px] font-medium text-muted transition hover:bg-subtle/90 hover:text-ink"
                >
                  <span className="flex items-center gap-3">
                    <Moon className="h-[17px] w-[17px] text-hint" />
                    Dark Mode
                  </span>
                  <span
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                      darkMode ? 'bg-brand-500' : 'bg-line'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-surface shadow-sm transition-transform ${
                        darkMode ? 'translate-x-[18px]' : 'translate-x-[3px]'
                      }`}
                    />
                  </span>
                </button>
              )}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Logout */}
      <div className="border-t border-line p-3.5">
        <button
          type="button"
          onClick={() => {
            setSidebarOpen(false);
            setProfileOpen(false);
            setLoginEmail(currentAdmin.email);
            setLoginPassword('');
            setLoginError('');
            logoutAdmin();
          }}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13.5px] font-medium text-muted transition hover:bg-danger-50 hover:text-danger-700"
        >
          <LogOut className="h-[17px] w-[17px]" />
          Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[248px] shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-ink/40 backdrop-blur-[1px]" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-50 w-[260px] max-w-[82vw]">{navContent}</div>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between bg-canvas/90 px-5 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl p-2 text-muted hover:bg-subtle hover:text-ink lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Soft Pill Search Trigger (matches reference top search bar) */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2.5 rounded-full bg-subtle px-4 py-2 text-xs font-medium text-muted transition hover:bg-line/80 hover:text-ink sm:w-52"
            >
              <Search className="h-3.5 w-3.5 shrink-0 text-hint" />
              <span className="hidden truncate sm:inline">Search</span>
            </button>

            {/* Compact Live Sync Status */}
            <button
              type="button"
              onClick={() => void refreshState()}
              title={
                syncMode === 'live'
                  ? 'Connected to shared mock API — click to refresh'
                  : 'Shared mock API offline — local preview'
              }
              className={`hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition md:inline-flex ${
                syncMode === 'live'
                  ? 'border-mint-100 bg-mint-50 text-mint-700 hover:bg-mint-100/70'
                  : 'border-amberBrand-300/60 bg-amberBrand-50 text-amberBrand-800 hover:opacity-90'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  syncMode === 'live' ? 'bg-mint-500' : 'bg-amberBrand-500'
                }`}
              />
              <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} />
              {syncMode === 'live' ? 'Live' : 'Local'}
            </button>

            {/* SLA Alert Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setBellOpen((o) => !o);
                }}
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-muted transition hover:bg-subtle hover:text-ink"
                aria-label="SLA alerts"
              >
                <Bell className="h-4 w-4" />
                {overdueBookings.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white">
                    {overdueBookings.length}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-line bg-surface p-3.5 shadow-float">
                  <div className="flex items-center justify-between border-b border-line pb-2.5">
                    <span className="text-xs font-semibold text-ink">Operational Alerts</span>
                    <span className="rounded-full bg-accent-50 px-2 py-0.5 text-[11px] font-semibold text-accent-700">
                      {overdueBookings.length} overdue (&gt;24h)
                    </span>
                  </div>
                  <div className="mt-2.5 max-h-60 space-y-2 overflow-y-auto">
                    {overdueBookings.length === 0 ? (
                      <p className="py-4 text-center text-xs text-muted">
                        All pending booking requests are within the 24h SLA.
                      </p>
                    ) : (
                      overdueBookings.map((b) => (
                        <Link
                          key={b.id}
                          href="/bookings"
                          onClick={() => setBellOpen(false)}
                          className="block rounded-xl border border-accent-300/40 bg-accent-50/50 p-2.5 text-xs transition hover:bg-accent-50"
                        >
                          <div className="flex items-center justify-between font-semibold text-ink">
                            <span>
                              {b.code} • {b.userName}
                            </span>
                            <span className="text-accent-700">&gt;24h</span>
                          </div>
                          <div className="mt-0.5 truncate text-muted">{b.serviceName}</div>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Primary Slate-Pine Pill CTA (matches "+ Add Activity" in reference) */}
            <Link
              href={pathname === '/bookings' ? '/destinations' : '/bookings'}
              className="hidden items-center gap-1.5 rounded-full bg-brand-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700 sm:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" />
              {pathname === '/bookings' ? 'Add Destination' : 'Review Queue'}
            </Link>

            {/* Top-Right Admin Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setBellOpen(false);
                  setProfileOpen((o) => !o);
                }}
                className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-2.5 text-left transition hover:bg-subtle"
                aria-label="Admin profile menu"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-500 text-[11px] font-semibold text-white">
                  {initials}
                </span>
                <span className="hidden max-w-[110px] truncate text-xs font-semibold text-ink xl:inline">
                  {currentAdmin.name}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-hint" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-line bg-surface p-3 shadow-float">
                  <div className="border-b border-line pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-semibold text-white">
                        {initials}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-ink">
                          {currentAdmin.name}
                        </div>
                        <div className="truncate text-[11px] text-hint">{currentAdmin.email}</div>
                      </div>
                    </div>
                    <div className="mt-2">
                      <RoleBadge role={currentAdmin.role} />
                    </div>
                  </div>

                  {/* Switch Staff Account */}
                  <div className="border-b border-line py-2.5">
                    <div className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-hint">
                      Switch Account
                    </div>
                    <div className="space-y-0.5">
                      {adminUsers.map((u) => {
                        const active = u.id === currentAdmin.id;
                        return (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => {
                              switchAdmin(u.id);
                              setProfileOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs transition ${
                              active
                                ? 'bg-subtle font-semibold text-ink'
                                : 'text-muted hover:bg-subtle/70 hover:text-ink'
                            }`}
                          >
                            <span className="truncate">{u.name}</span>
                            {active && <Check className="h-3.5 w-3.5 shrink-0 text-brand-500" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Settings & Logout */}
                  <div className="mt-2 space-y-0.5">
                    <Link
                      href="/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-muted transition hover:bg-subtle hover:text-ink"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      Settings
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        setLoginEmail(currentAdmin.email);
                        setLoginPassword('');
                        setLoginError('');
                        logoutAdmin();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-danger-700 transition hover:bg-danger-50"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Log out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-5 pb-8 pt-2 lg:px-8">{children}</main>
      </div>

      {/* Quick Search Modal */}
      <Modal
        open={searchOpen}
        title="Quick Search"
        subtitle="Jump to a destination, provider, or reservation"
        onClose={() => setSearchOpen(false)}
      >
        <input
          type="search"
          autoFocus
          value={globalQuery}
          onChange={(e) => setGlobalQuery(e.target.value)}
          placeholder="Search Lalibela, BK-2041, Abay Heritage..."
          className="w-full rounded-xl border border-line bg-subtle/60 px-3.5 py-2.5 text-sm text-ink placeholder:text-hint focus:border-brand-500 focus:bg-surface focus:outline-none"
        />
        <div className="mt-3 space-y-1.5">
          {globalQuery.trim() === '' ? (
            <p className="py-5 text-center text-xs text-muted">
              Type a destination name, region, booking code, or provider.
            </p>
          ) : searchResults.length === 0 ? (
            <p className="py-5 text-center text-xs text-muted">No matching records found.</p>
          ) : (
            searchResults.map((item, idx) => (
              <Link
                key={idx}
                href={item.href}
                onClick={() => {
                  setSearchOpen(false);
                  setGlobalQuery('');
                }}
                className="flex items-center justify-between rounded-xl border border-line px-3.5 py-2.5 text-sm transition hover:border-brand-300 hover:bg-subtle/60"
              >
                <div>
                  <div className="font-semibold text-ink">{item.title}</div>
                  <div className="text-xs text-muted">{item.subtitle}</div>
                </div>
                <ChevronRight className="h-4 w-4 text-hint" />
              </Link>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}
