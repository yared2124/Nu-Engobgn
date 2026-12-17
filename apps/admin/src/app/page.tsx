'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Building2,
  Calendar,
  CalendarCheck2,
  ChevronRight,
  Compass,
  MapPin,
  ShieldCheck,
  Star,
  Timer,
  Users,
} from 'lucide-react';
import { BookingDonutChart, PastelColumnChart, type ColumnPoint } from '@/components/Charts';
import { KpiCard } from '@/components/KpiCard';
import { BookingStatusBadge } from '@/components/StatusBadge';
import { bookingAgeHours, computeAvgDecisionHours, isBookingOverdue } from '@/data/adminLogic';
import { useAdminStore } from '@/data/adminStore';
import { colors } from '@/theme/colors';

const MONTHLY_BOOKING_SERIES: ColumnPoint[] = [
  { label: 'Jan', value: 28, formatted: '28 req', tint: 'mint' },
  { label: 'Feb', value: 34, formatted: '34 req', tint: 'neutral' },
  { label: 'Mar', value: 41, formatted: '41 req', tint: 'neutral' },
  { label: 'Apr', value: 37, formatted: '37 req', tint: 'sky' },
  { label: 'May', value: 45, formatted: '45 req', tint: 'neutral' },
  { label: 'Jun', value: 32, formatted: '32 req', tint: 'mint' },
  { label: 'Jul', value: 49, formatted: '49 req', tint: 'neutral' },
];

const WEEKLY_BOOKING_SERIES: ColumnPoint[] = [
  { label: 'Mon', value: 12, formatted: '12', tint: 'mint' },
  { label: 'Tue', value: 19, formatted: '19', tint: 'neutral' },
  { label: 'Wed', value: 16, formatted: '16', tint: 'neutral' },
  { label: 'Thu', value: 24, formatted: '24', tint: 'sky' },
  { label: 'Fri', value: 28, formatted: '28', tint: 'neutral' },
  { label: 'Sat', value: 35, formatted: '35', tint: 'mint' },
  { label: 'Sun', value: 31, formatted: '31', tint: 'neutral' },
];

export default function DashboardPage() {
  const { state, syncMode, operationalSettings } = useAdminStore();
  const slaHours = operationalSettings.slaAlertHours;
  const [period, setPeriod] = useState<'week' | 'year'>('week');
  const [chartTab, setChartTab] = useState<'volume' | 'status'>('volume');
  const [tableFilter, setTableFilter] = useState<'all' | 'overdue' | 'pending'>('all');
  const [spotlightIndex, setSpotlightIndex] = useState(0);

  const metrics = useMemo(() => {
    const totalBookings = state.bookings.length;
    const pending = state.bookings.filter((b) => b.status === 'PENDING');
    const overdue = pending
      .filter((b) => isBookingOverdue(b, new Date(), slaHours))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const publishedDestinations = state.destinations.filter((d) => d.status === 'PUBLISHED');
    const verifiedProviders = state.providers.filter((p) => p.isVerified).length;
    const activeUsers = state.users.filter((u) => u.status === 'ACTIVE').length;
    const avgDecisionHours = computeAvgDecisionHours(state.bookings);

    const statusCounts = {
      CONFIRMED: state.bookings.filter((b) => b.status === 'CONFIRMED').length,
      PENDING: pending.length,
      REJECTED: state.bookings.filter((b) => b.status === 'REJECTED').length,
      COMPLETED: state.bookings.filter((b) => b.status === 'COMPLETED').length,
      EXPIRED: state.bookings.filter((b) => b.status === 'EXPIRED').length,
      CANCELLED: state.bookings.filter((b) => b.status === 'CANCELLED').length,
    };

    const confirmedOrDone = statusCounts.CONFIRMED + statusCounts.COMPLETED;
    const slaHealthyCount = Math.max(0, pending.length - overdue.length);
    const slaRate =
      pending.length === 0 ? 100 : Math.round((slaHealthyCount / pending.length) * 100);

    const publishedReviews = state.reviews.filter((r) => r.status === 'PUBLISHED');
    const avgRating =
      publishedReviews.length > 0
        ? (
            publishedReviews.reduce((sum, r) => sum + r.rating, 0) / publishedReviews.length
          ).toFixed(1)
        : '4.8';

    // Top providers with live request counts for the capacity chip bar
    const providerChips = state.providers.slice(0, 4).map((p) => {
      const reqCount = state.bookings.filter((b) => b.providerName === p.name).length;
      return {
        id: p.id,
        name: p.name.split(' ').slice(0, 2).join(' '),
        initials: p.name
          .split(' ')
          .map((w) => w[0])
          .join('')
          .slice(0, 2)
          .toUpperCase(),
        count: reqCount || p.services.length,
        unit: reqCount > 0 ? (reqCount === 1 ? 'Booking' : 'Bookings') : 'Services',
      };
    });

    return {
      totalBookings,
      pendingCount: pending.length,
      overdue,
      publishedDestinations,
      verifiedProviders,
      activeUsers,
      avgDecisionHours,
      statusCounts,
      confirmedOrDone,
      slaRate,
      avgRating,
      publishedReviewsCount: publishedReviews.length,
      providerChips,
    };
  }, [state, slaHours]);

  const donutSlices = [
    { label: 'Confirmed', value: metrics.statusCounts.CONFIRMED, color: colors.mintStrong },
    { label: 'Pending', value: metrics.statusCounts.PENDING, color: colors.highlight },
    { label: 'Completed', value: metrics.statusCounts.COMPLETED, color: colors.skyStrong },
    { label: 'Rejected', value: metrics.statusCounts.REJECTED, color: colors.blushStrong },
    {
      label: 'Expired / Cancelled',
      value: metrics.statusCounts.EXPIRED + metrics.statusCounts.CANCELLED,
      color: colors.textMuted,
    },
  ];

  const tableRows = useMemo(() => {
    const base =
      tableFilter === 'overdue'
        ? metrics.overdue
        : tableFilter === 'pending'
          ? state.bookings.filter((b) => b.status === 'PENDING')
          : [...state.bookings].sort((a, b) => {
              // Surface overdue/pending first, then newest
              const aPriority =
                a.status === 'PENDING' ? (isBookingOverdue(a, new Date(), slaHours) ? 0 : 1) : 2;
              const bPriority =
                b.status === 'PENDING' ? (isBookingOverdue(b, new Date(), slaHours) ? 0 : 1) : 2;
              if (aPriority !== bPriority) return aPriority - bPriority;
              return b.createdAt.localeCompare(a.createdAt);
            });
    return base.slice(0, 5);
  }, [state.bookings, metrics.overdue, tableFilter, slaHours]);

  const spotlightList =
    metrics.publishedDestinations.length > 0 ? metrics.publishedDestinations : state.destinations;
  const spotlight = spotlightList[spotlightIndex % Math.max(spotlightList.length, 1)];
  const spotlightImage =
    spotlight?.images.find((i) => i.isCover)?.url ??
    spotlight?.images[0]?.url ??
    'https://picsum.photos/seed/lalibela-1/800/540';

  const destPct =
    state.destinations.length > 0
      ? Math.round((metrics.publishedDestinations.length / state.destinations.length) * 100)
      : 0;
  const confirmedPct =
    metrics.totalBookings > 0
      ? Math.round((metrics.confirmedOrDone / metrics.totalBookings) * 100)
      : 0;
  const providerPct =
    state.providers.length > 0
      ? Math.round((metrics.verifiedProviders / state.providers.length) * 100)
      : 0;

  return (
    <div className="space-y-5">
      {/* Row 1: Full-width Operations Capacity Card (Yow Island "Activity Capacity" inspired) */}
      <section className="rounded-[20px] border border-line bg-surface p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold text-ink">Operations Capacity</h2>
          <button
            type="button"
            onClick={() => setPeriod((p) => (p === 'week' ? 'year' : 'week'))}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-ink transition hover:bg-subtle"
          >
            <Calendar className="h-3.5 w-3.5 text-muted" />
            {period === 'week' ? 'This Week' : 'This Season'}
          </button>
        </div>

        {/* Partner / Provider Chips + Editorial Total */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {metrics.providerChips.map((chip) => (
              <Link
                key={chip.id}
                href="/providers"
                className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-2.5 py-1 text-xs transition hover:border-brand-300"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-500 text-[9px] font-bold text-white">
                  {chip.initials}
                </span>
                <span className="font-medium text-ink">{chip.name}</span>
                <span className="font-semibold text-mint-700">
                  {chip.count} {chip.unit}
                </span>
              </Link>
            ))}
          </div>

          <div className="font-display text-lg font-semibold tracking-tight text-ink">
            {metrics.totalBookings} Requests
          </div>
        </div>

        {/* 3 Signature Diagonal-Striped Pastel Capacity Bars */}
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Blush: Destinations */}
          <div>
            <div className="h-8 w-full overflow-hidden rounded-xl bg-subtle">
              <div
                className="h-full rounded-xl bg-blush-300 bg-hatch transition-all duration-500"
                style={{ width: `${Math.max(destPct, 14)}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="font-medium text-ink">Published Destinations</span>
              <span className="tabular-nums text-muted">
                <strong className="font-semibold text-ink">
                  {metrics.publishedDestinations.length}
                </strong>{' '}
                / {state.destinations.length} Sites
              </span>
            </div>
          </div>

          {/* Mint: Confirmed Bookings */}
          <div>
            <div className="h-8 w-full overflow-hidden rounded-xl bg-subtle">
              <div
                className="h-full rounded-xl bg-mint-300 bg-hatch transition-all duration-500"
                style={{ width: `${Math.max(confirmedPct, 14)}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="font-medium text-ink">Fulfilled Bookings</span>
              <span className="tabular-nums text-muted">
                <strong className="font-semibold text-ink">{metrics.confirmedOrDone}</strong> /{' '}
                {metrics.totalBookings} Requests
              </span>
            </div>
          </div>

          {/* Glacier Sky: Verified Providers */}
          <div>
            <div className="h-8 w-full overflow-hidden rounded-xl bg-subtle">
              <div
                className="h-full rounded-xl bg-skyBrand-300 bg-hatch transition-all duration-500"
                style={{ width: `${Math.max(providerPct, 14)}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="font-medium text-ink">Verified Partners</span>
              <span className="tabular-nums text-muted">
                <strong className="font-semibold text-ink">{metrics.verifiedProviders}</strong> /{' '}
                {state.providers.length} Providers
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Row 2: 2x2 KPI Grid (Left) + Pastel Column Chart / Status Mix (Right) */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="grid grid-cols-2 gap-4 xl:col-span-5">
          <KpiCard
            label="Active Providers"
            value={metrics.verifiedProviders}
            sublabel={`${state.providers.length} total partners`}
            icon={<Building2 className="h-4 w-4" />}
          />
          <KpiCard
            label="Active Accounts"
            value={metrics.activeUsers}
            sublabel="Verified travelers & staff"
            icon={<Users className="h-4 w-4" />}
            featured
          />
          <KpiCard
            label="SLA Health"
            value={`${metrics.slaRate}%`}
            sublabel={
              metrics.overdue.length > 0
                ? `${metrics.overdue.length} pending > ${slaHours}h`
                : `Avg ${metrics.avgDecisionHours}h decision`
            }
            tone={metrics.overdue.length > 0 ? 'warning' : 'success'}
            icon={<Timer className="h-4 w-4" />}
          />
          <KpiCard
            label="Guest Satisfaction"
            value={metrics.avgRating}
            sublabel={`${metrics.publishedReviewsCount} published reviews`}
            icon={<Star className="h-4 w-4" />}
          />
        </div>

        <div className="flex flex-col justify-between rounded-[20px] border border-line bg-surface p-5 shadow-card sm:p-6 xl:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-ink">Booking Throughput</h2>
              <p className="text-xs text-hint">
                {chartTab === 'volume'
                  ? 'Click any bar to inspect peak request volume'
                  : 'Live distribution across booking workflow states'}
              </p>
            </div>
            <div className="inline-flex rounded-full bg-subtle p-1">
              <button
                type="button"
                onClick={() => setChartTab('volume')}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  chartTab === 'volume'
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                Volume
              </button>
              <button
                type="button"
                onClick={() => setChartTab('status')}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  chartTab === 'status'
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                Status Mix
              </button>
            </div>
          </div>

          {chartTab === 'volume' ? (
            <PastelColumnChart
              points={period === 'week' ? WEEKLY_BOOKING_SERIES : MONTHLY_BOOKING_SERIES}
              defaultActiveIndex={3}
            />
          ) : (
            <BookingDonutChart slices={donutSlices} total={metrics.totalBookings} />
          )}
        </div>
      </section>

      {/* Row 3: Recent & Priority Reservations Table (Left) + Atmospheric Destination Spotlight (Right) */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="overflow-hidden rounded-[20px] border border-line bg-surface p-5 shadow-card sm:p-6 xl:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[15px] font-semibold text-ink">Booking Queue Activity</h2>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'pending', label: `Pending (${metrics.pendingCount})` },
                  { id: 'overdue', label: `Overdue (${metrics.overdue.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTableFilter(tab.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    tableFilter === tab.id
                      ? 'bg-brand-500 text-white'
                      : 'bg-subtle text-muted hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              <Link
                href="/bookings"
                className="ml-1 inline-flex items-center gap-0.5 text-xs font-semibold text-ink hover:underline"
              >
                View all
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-line text-[11px] font-semibold uppercase tracking-[0.05em] text-hint">
                  <th className="pb-3 pr-2 text-left">Service</th>
                  <th className="pb-3 pr-2 text-left">Traveler</th>
                  <th className="pb-3 pr-2 text-left">Provider</th>
                  <th className="pb-3 pr-2 text-center">Guests</th>
                  <th className="pb-3 pr-2 text-center">Status</th>
                  <th className="pb-3 text-right" aria-label="Action" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {tableRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-xs text-muted">
                      No matching booking requests in this view.
                    </td>
                  </tr>
                ) : (
                  tableRows.map((b, idx) => {
                    const overdue = isBookingOverdue(b, new Date(), slaHours);
                    const bubbleTone =
                      idx % 3 === 0
                        ? 'bg-blush-50 text-blush-700'
                        : idx % 3 === 1
                          ? 'bg-skyBrand-50 text-skyBrand-700'
                          : 'bg-mint-50 text-mint-700';
                    const providerInitials = b.providerName
                      .split(' ')
                      .map((w) => w[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase();

                    return (
                      <tr key={b.id} className="group transition hover:bg-subtle/40">
                        <td className="py-3.5 pr-2">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${bubbleTone}`}
                            >
                              <CalendarCheck2 className="h-3.5 w-3.5" />
                            </span>
                            <div className="min-w-0">
                              <div className="max-w-[140px] truncate font-semibold text-ink">
                                {b.serviceName}
                              </div>
                              <div className="font-mono text-[11px] text-hint">{b.code}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 pr-2 whitespace-nowrap font-medium text-ink">
                          {b.userName}
                        </td>
                        <td className="py-3.5 pr-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-subtle px-2 py-1 text-[11px] font-medium text-ink">
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand-500 text-[8px] font-bold text-white">
                              {providerInitials}
                            </span>
                            <span className="max-w-[100px] truncate">{b.providerName}</span>
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-3.5 pr-2 text-center align-middle tabular-nums text-muted">
                          <div>
                            {b.guestCount} {b.guestCount === 1 ? 'Guest' : 'Guests'}
                          </div>
                          {b.status === 'PENDING' && (
                            <div
                              className={`text-[10px] ${
                                overdue ? 'font-semibold text-accent-700' : 'text-hint'
                              }`}
                            >
                              {Math.round(bookingAgeHours(b))}h wait
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 pr-2 text-center align-middle">
                          <BookingStatusBadge status={b.status} />
                        </td>
                        <td className="py-3.5 text-right">
                          <Link
                            href={`/bookings?focus=${b.id}`}
                            aria-label={`Review ${b.code}`}
                            title={`Review ${b.code}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-line bg-surface text-muted transition hover:border-brand-500 hover:bg-brand-500 hover:text-white"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Atmospheric Ethiopia Spotlight Card (matches Yow Island scenic corner card) */}
        <div className="relative flex min-h-[290px] flex-col justify-between overflow-hidden rounded-[20px] border border-line bg-navy-900 p-5 text-white shadow-card xl:col-span-4">
          <img
            src={spotlightImage}
            alt={spotlight?.name ?? 'Ethiopia Highlands'}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-navy-900/95 via-navy-900/45 to-navy-900/55" />

          {/* Top Row */}
          <div className="relative z-10 flex items-start justify-between gap-2">
            <div>
              <div className="text-sm font-semibold tracking-tight text-white">
                {spotlight?.city ?? 'Lalibela'}, {spotlight?.region ?? 'Amhara'}
              </div>
              <div className="mt-0.5 text-[11px] text-white/75">
                {syncMode === 'live' ? 'Synced live with mobile' : 'Catalog spotlight'} • Ethiopia
              </div>
            </div>
            {spotlightList.length > 1 && (
              <button
                type="button"
                onClick={() => setSpotlightIndex((i) => i + 1)}
                className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-md transition hover:bg-white/25"
              >
                Next site
              </button>
            )}
          </div>

          {/* Middle Highlight Stat */}
          <div className="relative z-10 my-6">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-4xl font-semibold tracking-tight text-white">
                {spotlight?.avgRating ? spotlight.avgRating.toFixed(1) : metrics.avgRating}★
              </span>
              <span className="text-xs font-medium text-white/80">
                {metrics.publishedDestinations.length} live sites
              </span>
            </div>
            <div className="mt-1.5 line-clamp-1 text-sm font-semibold text-white">
              {spotlight?.name ?? 'Rock-Hewn Churches of Lalibela'}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/75">
              <MapPin className="h-3 w-3 shrink-0" />
              <span className="truncate">{spotlight?.bestSeason ?? 'Oct – Mar (Dry Season)'}</span>
            </div>
          </div>

          {/* Bottom Frosted Status Pill */}
          <Link
            href="/bookings"
            className="relative z-10 flex items-center justify-between gap-2 rounded-xl border border-white/20 bg-white/15 px-3.5 py-2.5 text-xs font-medium text-white backdrop-blur-md transition hover:bg-white/25"
          >
            <span className="flex items-center gap-2 truncate">
              {metrics.overdue.length > 0 ? (
                <Compass className="h-3.5 w-3.5 shrink-0 text-amberBrand-300" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-mint-300" />
              )}
              <span className="truncate">
                {metrics.overdue.length > 0
                  ? `${metrics.overdue.length} requests waiting >${slaHours}h SLA`
                  : 'All booking requests on schedule'}
              </span>
            </span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-80" />
          </Link>
        </div>
      </section>
    </div>
  );
}
