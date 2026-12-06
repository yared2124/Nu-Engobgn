'use client';

import React, { useState } from 'react';
import { Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import { LIMITS } from '@nu/shared';
import { Pill } from '@/components/StatusBadge';
import { useAdminStore } from '@/data/adminStore';

export default function SettingsPage() {
  const { currentAdmin, setMfaLocked, resetDemoData } = useAdminStore();
  const [resetDone, setResetDone] = useState(false);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-ink">Settings &amp; Security</h1>
        <p className="mt-0.5 text-sm text-muted">
          Admin security policies, SLA thresholds from @nu/shared, and mock workspace controls.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* MFA Card */}
        <div className="rounded-xl border border-line bg-surface p-5 shadow-card">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-ink">Admin MFA Enforcement (R-6)</h2>
              <p className="mt-1 text-xs text-muted">
                All staff accounts require TOTP two-factor authentication before accessing admin mutations.
              </p>
            </div>
            <Pill variant="green">
              <ShieldCheck className="h-3.5 w-3.5" />
              Active
            </Pill>
          </div>

          <div className="mt-4 rounded-lg border border-line bg-canvas p-3 text-xs">
            <div>
              <span className="text-muted">Signed in as:</span>{' '}
              <span className="font-semibold text-ink">{currentAdmin.name}</span> ({currentAdmin.email})
            </div>
            <div className="mt-1">
              <span className="text-muted">Role:</span>{' '}
              <span className="font-semibold text-ink">{currentAdmin.role}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={setMfaLocked}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-navy-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-navy-800"
          >
            <Lock className="h-4 w-4" />
            Test TOTP MFA Lock Screen
          </button>
        </div>

        {/* Operational Limits Card */}
        <div className="rounded-xl border border-line bg-surface p-5 shadow-card">
          <h2 className="text-sm font-bold text-ink">Operational SLA &amp; Shared Limits</h2>
          <p className="mt-1 text-xs text-muted">
            Values synchronized directly from <code className="rounded bg-subtle px-1">@nu/shared</code>.
          </p>

          <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-line bg-canvas p-3">
              <dt className="text-muted">Admin SLA Alert</dt>
              <dd className="mt-0.5 text-base font-bold text-ink">
                {LIMITS.BOOKING_ADMIN_ALERT_HOURS} hours
              </dd>
            </div>
            <div className="rounded-lg border border-line bg-canvas p-3">
              <dt className="text-muted">Pending Auto-Expiry</dt>
              <dd className="mt-0.5 text-base font-bold text-ink">
                {LIMITS.BOOKING_PENDING_EXPIRY_DAYS} days
              </dd>
            </div>
            <div className="rounded-lg border border-line bg-canvas p-3">
              <dt className="text-muted">Min Rejection Reason</dt>
              <dd className="mt-0.5 text-base font-bold text-ink">
                {LIMITS.REJECTION_REASON_MIN} chars
              </dd>
            </div>
            <div className="rounded-lg border border-line bg-canvas p-3">
              <dt className="text-muted">Max Booking Lead</dt>
              <dd className="mt-0.5 text-base font-bold text-ink">
                {LIMITS.BOOKING_LEAD_MONTHS_MAX} months
              </dd>
            </div>
          </dl>
        </div>

        {/* Reset Mock Store */}
        <div className="rounded-xl border border-line bg-surface p-5 shadow-card lg:col-span-2">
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
                <span className="text-xs font-semibold text-brand-600">Demo dataset restored.</span>
              )}
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setResetDone(true);
                  setTimeout(() => setResetDone(false), 3000);
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-line bg-canvas px-4 py-2 text-xs font-semibold text-ink transition hover:bg-subtle"
              >
                <RefreshCw className="h-4 w-4" />
                Reset Demo Data
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

