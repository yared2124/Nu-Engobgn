'use client';

import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { LIMITS } from '@nu/shared';
import { RoleBadge } from '@/components/StatusBadge';
import { useAdminStore } from '@/data/adminStore';

export default function SettingsPage() {
  const { currentAdmin, resetDemoData } = useAdminStore();
  const [resetDone, setResetDone] = useState(false);

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted">
        Active admin session details, operational SLA limits from @nu/shared, and workspace controls.
      </p>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Active Account Card */}
        <div className="rounded-[20px] border border-line bg-surface p-6 shadow-card">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-ink">Active Admin Session</h2>
              <p className="mt-1 text-xs text-muted">
                Currently acting staff account for catalog edits, booking decisions, and audit attribution.
              </p>
            </div>
            <RoleBadge role={currentAdmin.role} />
          </div>

          <div className="mt-4 rounded-xl border border-line bg-canvas p-3.5 text-xs space-y-1.5">
            <div>
              <span className="text-muted">Signed in as:</span>{' '}
              <span className="font-semibold text-ink">{currentAdmin.name}</span>
            </div>
            <div>
              <span className="text-muted">Email:</span>{' '}
              <span className="font-mono text-ink">{currentAdmin.email}</span>
            </div>
            <div>
              <span className="text-muted">Role:</span>{' '}
              <span className="font-semibold text-ink">{currentAdmin.role}</span>
            </div>
          </div>
        </div>

        {/* Operational Limits Card */}
        <div className="rounded-[20px] border border-line bg-surface p-6 shadow-card">
          <h2 className="text-sm font-bold text-ink">Operational SLA &amp; Shared Limits</h2>
          <p className="mt-1 text-xs text-muted">
            Values synchronized directly from <code className="rounded bg-subtle px-1">@nu/shared</code>.
          </p>

          <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-line bg-canvas p-3">
              <dt className="text-muted">Admin SLA Alert</dt>
              <dd className="mt-0.5 text-base font-bold text-ink">
                {LIMITS.BOOKING_ADMIN_ALERT_HOURS} hours
              </dd>
            </div>
            <div className="rounded-xl border border-line bg-canvas p-3">
              <dt className="text-muted">Pending Auto-Expiry</dt>
              <dd className="mt-0.5 text-base font-bold text-ink">
                {LIMITS.BOOKING_PENDING_EXPIRY_DAYS} days
              </dd>
            </div>
            <div className="rounded-xl border border-line bg-canvas p-3">
              <dt className="text-muted">Min Rejection Reason</dt>
              <dd className="mt-0.5 text-base font-bold text-ink">
                {LIMITS.REJECTION_REASON_MIN} chars
              </dd>
            </div>
            <div className="rounded-xl border border-line bg-canvas p-3">
              <dt className="text-muted">Max Booking Lead</dt>
              <dd className="mt-0.5 text-base font-bold text-ink">
                {LIMITS.BOOKING_LEAD_MONTHS_MAX} months
              </dd>
            </div>
          </dl>
        </div>

        {/* Reset Mock Store */}
        <div className="rounded-[20px] border border-line bg-surface p-6 shadow-card lg:col-span-2">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <img
                src="/brand/nu-engobgn-logo.jpg"
                alt="Nu Engobgn — Explore Ethiopia"
                className="h-16 w-16 shrink-0 rounded-xl border border-line bg-surface object-contain p-1"
              />
              <div>
                <h2 className="text-sm font-bold text-ink">Nu Engobgn Brand &amp; Mock Workspace</h2>
                <p className="mt-0.5 text-xs text-muted">
                  Restore initial Ethiopian destinations, providers, bookings, reviews, and audit logs in browser storage.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {resetDone && (
                <span className="text-xs font-semibold text-mint-700">Demo dataset restored.</span>
              )}
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setResetDone(true);
                  setTimeout(() => setResetDone(false), 3000);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas px-4 py-2 text-xs font-semibold text-ink transition hover:bg-subtle"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reset Demo Data
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
