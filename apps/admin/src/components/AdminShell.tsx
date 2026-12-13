'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  Building2,
  CalendarCheck2,
  ChevronRight,
  LayoutDashboard,
  Lock,
  MapPin,
  Menu,
  MessageSquareWarning,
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

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/destinations', label: 'Destinations', icon: MapPin },
  { href: '/providers', label: 'Providers & Services', icon: Building2 },
  { href: '/bookings', label: 'Booking Requests', icon: CalendarCheck2, badgeKey: 'bookings' as const },
  { href: '/reviews', label: 'Reviews', icon: MessageSquareWarning, badgeKey: 'reviews' as const },
  { href: '/users', label: 'Users & Roles', icon: Users },
  { href: '/audit-log', label: 'Audit Log', icon: ShieldCheck },
  { href: '/settings', label: 'Settings', icon: Settings },
];

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/destinations': 'Destinations',
  '/providers': 'Providers & Services',
  '/bookings': 'Booking Requests Queue',
  '/reviews': 'Review Moderation',
  '/users': 'Users & Roles',
  '/audit-log': 'Audit Log',
  '/settings': 'Settings & Security',
};

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { state, currentAdmin, syncMode, syncing, refreshState, switchAdmin, verifyMfaCode, setMfaLocked } =
    useAdminStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [totpError, setTotpError] = useState('');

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
      if (b.code.toLowerCase().includes(q) || b.userName.toLowerCase().includes(q) || b.serviceName.toLowerCase().includes(q)) {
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

  const handleMfaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyMfaCode(totpCode)) {
      setTotpCode('');
      setTotpError('');
    } else {
      setTotpError('Enter a valid 6-digit TOTP authenticator code (e.g. 123456).');
    }
  };

  const navContent = (
    <div className="flex h-full flex-col bg-navy-700 text-white">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <Link href="/" className="flex items-center gap-3" onClick={() => setSidebarOpen(false)}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface p-0.5 shadow-sm">
            <img
              src="/brand/nu-engobgn-mark.png"
              alt="Nu Engobgn logo"
              className="h-full w-full rounded-full object-contain"
            />
          </span>
          <div>
            <div className="text-sm font-bold tracking-wide text-white">NU ENGOBGN</div>
            <div className="text-[11px] font-medium text-navy-300">ኑ እንጎብኝ • Admin v2.0</div>
          </div>
        </Link>
        <button
          type="button"
          className="rounded-lg p-1 text-navy-300 hover:bg-white/10 hover:text-white lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
        {NAV_ITEMS.map((item) => {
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
              className={`flex items-center justify-between rounded-full px-3.5 py-2.5 text-sm font-medium transition ${
                active
                  ? 'bg-brand-500 text-white shadow-sm ring-1 ring-white/20'
                  : 'text-navy-50/80 hover:bg-navy-800 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className={`h-4 w-4 ${active ? 'text-white' : 'text-navy-300'}`} />
                {item.label}
              </span>
              {badge > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    item.badgeKey === 'bookings' && overdueBookings.length > 0
                      ? 'bg-accent-500 text-white'
                      : 'bg-white/15 text-white'
                  }`}
                >
                  {badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Current Admin Footer */}
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3 rounded-lg bg-navy-800/80 p-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white">
            {currentAdmin.name
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-white">{currentAdmin.name}</div>
            <div className="truncate text-[11px] text-navy-300">
              {currentAdmin.role.replace('_', ' ')} • TOTP Active
            </div>
          </div>
          <button
            type="button"
            onClick={setMfaLocked}
            title="Lock session (Test TOTP MFA gate R-6)"
            className="rounded-md p-1.5 text-navy-300 transition hover:bg-white/10 hover:text-white"
          >
            <Lock className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-ink/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-50 w-64 max-w-[80vw]">{navContent}</div>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface/85 px-4 backdrop-blur-md lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-ink lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-1.5 text-sm">
              <span className="hidden font-medium text-muted sm:inline">Nu Engobgn</span>
              <ChevronRight className="hidden h-4 w-4 text-hint sm:inline" />
              <span className="font-semibold text-ink">{pageTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => void refreshState()}
              title={
                syncMode === 'live'
                  ? 'Connected to shared mock API — click to refresh data from mobile'
                  : 'Shared mock API offline — using local browser fallback'
              }
              className={`hidden items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition md:inline-flex ${
                syncMode === 'live'
                  ? 'border-brand-100 bg-brand-50 text-brand-700 hover:bg-brand-100/60'
                  : 'border-amberBrand-300/60 bg-amberBrand-50 text-amberBrand-800 hover:bg-amberBrand-50/80'
              }`}
            >
              <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} />
              {syncMode === 'live' ? 'Synced with Mobile' : 'Local Fallback'}
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-muted transition hover:border-brand-500 hover:text-ink"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Quick search...</span>
            </button>

            {/* SLA Bell */}
            <div className="relative">
            <button
              type="button"
              onClick={() => setBellOpen((o) => !o)}
              className="relative rounded-full border border-line bg-surface p-2 text-muted transition hover:bg-brand-50 hover:text-brand-700"
              aria-label="SLA alerts"
            >
                <Bell className="h-4 w-4" />
                {overdueBookings.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white">
                    {overdueBookings.length}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-line bg-surface p-3 shadow-lg">
                  <div className="flex items-center justify-between border-b border-line pb-2">
                    <span className="text-xs font-bold text-ink">Operational Alerts</span>
                    <span className="text-[11px] font-semibold text-accent-700">
                      {overdueBookings.length} overdue (&gt;24h)
                    </span>
                  </div>
                  <div className="mt-2 max-h-60 space-y-2 overflow-y-auto">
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
                          className="block rounded-lg border border-accent-300/40 bg-accent-50/60 p-2.5 text-xs transition hover:bg-accent-50"
                        >
                          <div className="flex items-center justify-between font-semibold text-ink">
                            <span>{b.code} • {b.userName}</span>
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

            {/* Active Admin Switcher */}
            <div className="hidden items-center gap-2 rounded-lg border border-line bg-canvas px-2.5 py-1 sm:flex">
              <RoleBadge role={currentAdmin.role} />
              <select
                aria-label="Switch acting admin"
                value={currentAdmin.id}
                onChange={(e) => switchAdmin(e.target.value)}
                className="bg-transparent text-xs font-semibold text-ink focus:outline-none"
              >
                {adminUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 lg:p-6">{children}</main>
      </div>

      {/* Quick Search Modal */}
      <Modal
        open={searchOpen}
        title="Quick Search"
        subtitle="Jump to a destination, provider, or booking request"
        onClose={() => setSearchOpen(false)}
      >
        <input
          type="search"
          autoFocus
          value={globalQuery}
          onChange={(e) => setGlobalQuery(e.target.value)}
          placeholder="Search Lalibela, BK-2041, Abay Heritage..."
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
        />
        <div className="mt-3 space-y-1.5">
          {globalQuery.trim() === '' ? (
            <p className="py-4 text-center text-xs text-muted">
              Type a destination name, region, booking code, or provider.
            </p>
          ) : searchResults.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted">No matching records found.</p>
          ) : (
            searchResults.map((item, idx) => (
              <Link
                key={idx}
                href={item.href}
                onClick={() => {
                  setSearchOpen(false);
                  setGlobalQuery('');
                }}
                className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm transition hover:border-brand-500 hover:bg-brand-50/40"
              >
                <div>
                  <div className="font-semibold text-ink">{item.title}</div>
                  <div className="text-xs text-muted">{item.subtitle}</div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted" />
              </Link>
            ))
          )}
        </div>
      </Modal>

      {/* Admin TOTP MFA Gate (Rule R-6) */}
      <Modal
        open={!state.mfaVerified}
        title="Admin MFA Verification Required (R-6)"
        subtitle={`Verify TOTP code for ${currentAdmin.email}`}
        onClose={() => {}}
      >
        <form onSubmit={handleMfaSubmit} className="space-y-4">
          <div className="flex justify-center">
            <img
              src="/brand/nu-engobgn-logo.jpg"
              alt="Nu Engobgn — Explore Ethiopia"
              className="h-28 w-28 rounded-xl border border-line object-contain bg-surface p-1"
            />
          </div>
          <div className="rounded-lg border border-navy-300/40 bg-navy-50 p-3 text-xs text-navy-700">
            Admin portal sessions require 6-digit TOTP verification. Enter any 6-digit code (e.g.{' '}
            <span className="font-mono font-bold">123456</span>) to unlock this preview session.
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink">Authenticator Code</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value)}
              placeholder="123456"
              className="mt-1 w-full rounded-lg border border-line px-3 py-2 font-mono text-base tracking-widest text-ink focus:border-brand-500 focus:outline-none"
            />
            {totpError && <p className="mt-1 text-xs font-medium text-danger-700">{totpError}</p>}
          </div>
          <button
            type="submit"
            className="w-full rounded-full bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            Verify & Unlock Portal
          </button>
        </form>
      </Modal>
    </div>
  );
}

