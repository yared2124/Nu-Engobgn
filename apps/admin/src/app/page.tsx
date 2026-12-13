'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarCheck2,
  Clock,
  MapPin,
  Timer,
  Users,
} from 'lucide-react';
import { BookingDonutChart, WeeklyTrendChart } from '@/components/Charts';
import { KpiCard } from '@/components/KpiCard';
import { BookingStatusBadge } from '@/components/StatusBadge';
import { bookingAgeHours, computeAvgDecisionHours, isBookingOverdue } from '@/data/adminLogic';
import { useAdminStore } from '@/data/adminStore';
import { colors } from '@/theme/colors';

const WEEKLY_SERIES = [
  { label: 'Mon', requests: 12 },
  { label: 'Tue', requests: 19 },
  { label: 'Wed', requests: 16 },
  { label: 'Thu', requests: 24 },
  { label: 'Fri', requests: 28 },
  { label: 'Sat', requests: 35 },
  { label: 'Sun', requests: 31 },
];

export default function DashboardPage() {
  const { state } = useAdminStore();

  const metrics = useMemo(() => {
    const totalBookings = state.bookings.length;
    const pending = state.bookings.filter((b) => b.status === 'PENDING');
    const overdue = pending
      .filter((b) => isBookingOverdue(b))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const publishedDestinations = state.destinations.filter((d) => d.status === 'PUBLISHED').length;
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

    return {
      totalBookings,
      pendingCount: pending.length,
      overdue,
      publishedDestinations,
      verifiedProviders,
      activeUsers,
      avgDecisionHours,
      statusCounts,
    };
  }, [state]);

  const donutSlices = [
    { label: 'Confirmed', value: metrics.statusCounts.CONFIRMED, color: colors.primary },
    { label: 'Pending', value: metrics.statusCounts.PENDING, color: colors.highlight },
    { label: 'Rejected', value: metrics.statusCounts.REJECTED, color: colors.danger },
    { label: 'Completed', value: metrics.statusCounts.COMPLETED, color: colors.navy },
    {
      label: 'Expired / Cancelled',
      value: metrics.statusCounts.EXPIRED + metrics.statusCounts.CANCELLED,
      color: colors.textMuted,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-ink">Nu Engobgn Admin Portal • Overview</h1>
          <p className="mt-0.5 text-sm text-muted">
            Operational SLA, catalog readiness, and booking request throughput.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/bookings"
            className="inline-flex items-center gap-2 rounded-full bg-brand-500 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
          >
            Review Queue
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          label="Total Bookings"
          value={metrics.totalBookings}
          sublabel="All-time booking requests tracked"
          icon={<CalendarCheck2 className="h-4 w-4" />}
        />
        <KpiCard
          label="Pending Requests"
          value={metrics.pendingCount}
          sublabel={
            metrics.overdue.length > 0
              ? `${metrics.overdue.length} overdue (> 24h SLA)`
              : 'All pending requests within 24h SLA'
          }
          tone={metrics.overdue.length > 0 ? 'warning' : 'default'}
          icon={<Clock className="h-4 w-4" />}
        />
        <KpiCard
          label="Published Destinations"
          value={`${metrics.publishedDestinations} / ${state.destinations.length}`}
          sublabel="Live in mobile catalog"
          tone="success"
          icon={<MapPin className="h-4 w-4" />}
        />
        <KpiCard
          label="Verified Providers"
          value={`${metrics.verifiedProviders} / ${state.providers.length}`}
          sublabel="Vetted lodges, guides & operators"
          icon={<Building2 className="h-4 w-4" />}
        />
        <KpiCard
          label="Active Users"
          value={metrics.activeUsers}
          sublabel="Verified travelers & staff accounts"
          icon={<Users className="h-4 w-4" />}
        />
        <KpiCard
          label="Avg Decision Time"
          value={`${metrics.avgDecisionHours} hrs`}
          sublabel={metrics.avgDecisionHours <= 24 ? 'Within 24h SLA target' : 'Exceeds 24h SLA target'}
          tone={metrics.avgDecisionHours <= 24 ? 'success' : 'warning'}
          icon={<Timer className="h-4 w-4" />}
        />
      </section>

      {/* Charts + Overdue Action List */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-line bg-surface p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink">Booking Status</h2>
            <span className="text-xs text-muted">Live breakdown</span>
          </div>
          <BookingDonutChart slices={donutSlices} total={metrics.totalBookings} />
        </div>

        <div className="rounded-xl border border-line bg-surface p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink">Weekly Trend</h2>
            <span className="text-xs font-semibold text-brand-600">+14% vs prior week</span>
          </div>
          <WeeklyTrendChart points={WEEKLY_SERIES} />
        </div>

        <div className="rounded-xl border border-line bg-surface p-5 shadow-card">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-accent-500" />
              <h2 className="text-sm font-bold text-ink">Pending &gt; 24 Hours Action List</h2>
            </div>
            <Link href="/bookings" className="text-xs font-semibold text-brand-500 hover:underline">
              View all
            </Link>
          </div>

          <div className="space-y-2.5">
            {metrics.overdue.length === 0 ? (
              <div className="rounded-lg border border-dashed border-line p-6 text-center text-xs text-muted">
                No pending booking requests have exceeded the 24-hour SLA.
              </div>
            ) : (
              metrics.overdue.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-accent-300/40 bg-accent-50/40 p-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-ink">{b.code}</span>
                      <BookingStatusBadge status={b.status} />
                    </div>
                    <div className="mt-1 truncate text-xs font-semibold text-ink">
                      {b.serviceName}
                    </div>
                    <div className="text-[11px] text-accent-700">
                      {b.userName} • Waiting {Math.round(bookingAgeHours(b))}h
                    </div>
                  </div>
                  <Link
                    href={`/bookings?focus=${b.id}`}
                    className="shrink-0 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700"
                  >
                    Decide
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

