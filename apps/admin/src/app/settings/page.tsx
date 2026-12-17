'use client';

import React, { useEffect, useState } from 'react';
import { Bell, Check, Eye, EyeOff, KeyRound, RefreshCw, RotateCcw, Save, Sliders, User } from 'lucide-react';
import { RoleBadge } from '@/components/StatusBadge';
import { useAdminStore } from '@/data/adminStore';

function SettingToggle({
  label,
  description,
  checked,
  onToggle,
}: {
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-canvas px-4 py-3">
      <div className="min-w-0">
        <div className="text-xs font-semibold text-ink">{label}</div>
        <div className="mt-0.5 text-[11px] text-muted">{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onToggle}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-brand-500' : 'bg-line'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-surface shadow-sm transition-transform ${
            checked ? 'translate-x-[18px]' : 'translate-x-[3px]'
          }`}
        />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const {
    currentAdmin,
    operationalSettings,
    updateCurrentAdminProfile,
    changeCurrentAdminPassword,
    updateOperationalSettings,
    resetOperationalSettings,
    resetDemoData,
  } = useAdminStore();

  // 1. Editable Admin Profile state
  const [name, setName] = useState(currentAdmin.name);
  const [email, setEmail] = useState(currentAdmin.email);
  const [phone, setPhone] = useState(currentAdmin.phone ?? '');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);

  // Sync form when switching acting admin from the top-right profile menu
  useEffect(() => {
    setName(currentAdmin.name);
    setEmail(currentAdmin.email);
    setPhone(currentAdmin.phone ?? '');
    setProfileError(null);
  }, [currentAdmin.id, currentAdmin.name, currentAdmin.email, currentAdmin.phone]);

  // 2. Change Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSaved, setPasswordSaved] = useState(false);

  // 3. Editable Operational SLA state
  const [slaAlertHours, setSlaAlertHours] = useState(String(operationalSettings.slaAlertHours));
  const [pendingExpiryDays, setPendingExpiryDays] = useState(String(operationalSettings.pendingExpiryDays));
  const [rejectionReasonMin, setRejectionReasonMin] = useState(String(operationalSettings.rejectionReasonMin));
  const [bookingLeadMonthsMax, setBookingLeadMonthsMax] = useState(
    String(operationalSettings.bookingLeadMonthsMax),
  );
  const [slaError, setSlaError] = useState<string | null>(null);
  const [slaSaved, setSlaSaved] = useState(false);

  useEffect(() => {
    setSlaAlertHours(String(operationalSettings.slaAlertHours));
    setPendingExpiryDays(String(operationalSettings.pendingExpiryDays));
    setRejectionReasonMin(String(operationalSettings.rejectionReasonMin));
    setBookingLeadMonthsMax(String(operationalSettings.bookingLeadMonthsMax));
  }, [
    operationalSettings.slaAlertHours,
    operationalSettings.pendingExpiryDays,
    operationalSettings.rejectionReasonMin,
    operationalSettings.bookingLeadMonthsMax,
  ]);

  const [resetDone, setResetDone] = useState(false);

  const initials = currentAdmin.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    try {
      updateCurrentAdminProfile({ name, email, phone: phone || null });
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to save profile.');
    }
  };

  const handlePasswordSave = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }
    const res = changeCurrentAdminPassword({ currentPassword, newPassword });
    if (!res.ok) {
      setPasswordError(res.error ?? 'Unable to update password.');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordSaved(true);
    setTimeout(() => setPasswordSaved(false), 3000);
  };

  const handleSlaSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSlaError(null);
    const hours = Number(slaAlertHours);
    const expiry = Number(pendingExpiryDays);
    const minChars = Number(rejectionReasonMin);
    const maxMonths = Number(bookingLeadMonthsMax);

    if (!Number.isFinite(hours) || hours < 1 || hours > 168) {
      setSlaError('Admin SLA Alert must be between 1 and 168 hours.');
      return;
    }
    if (!Number.isFinite(expiry) || expiry < 1 || expiry > 30) {
      setSlaError('Pending Auto-Expiry must be between 1 and 30 days.');
      return;
    }
    if (!Number.isFinite(minChars) || minChars < 3 || minChars > 200) {
      setSlaError('Min Rejection Reason must be between 3 and 200 characters.');
      return;
    }
    if (!Number.isFinite(maxMonths) || maxMonths < 1 || maxMonths > 36) {
      setSlaError('Max Booking Lead must be between 1 and 36 months.');
      return;
    }

    updateOperationalSettings({
      slaAlertHours: hours,
      pendingExpiryDays: expiry,
      rejectionReasonMin: minChars,
      bookingLeadMonthsMax: maxMonths,
    });
    setSlaSaved(true);
    setTimeout(() => setSlaSaved(false), 3000);
  };

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted">
        Update your admin profile, password, operational SLA thresholds, and alert preferences.
      </p>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Card 1: Editable Admin Profile */}
        <form
          onSubmit={handleProfileSave}
          className="flex flex-col justify-between rounded-[20px] border border-line bg-surface p-6 shadow-card"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-semibold text-white">
                  {initials}
                </span>
                <div>
                  <h2 className="flex items-center gap-1.5 text-sm font-bold text-ink">
                    <User className="h-4 w-4 text-hint" />
                    Admin Profile
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">
                    Edit your display name, email, and contact phone.
                  </p>
                </div>
              </div>
              <RoleBadge role={currentAdmin.role} />
            </div>

            <div className="mt-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-ink">Full Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Meron Girma"
                  className="mt-1 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-xs text-ink focus:border-brand-500 focus:bg-surface focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-ink">Work Email *</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@nuengobgn.et"
                  className="mt-1 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 font-mono text-xs text-ink focus:border-brand-500 focus:bg-surface focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-ink">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+251 911 000 000"
                  className="mt-1 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 font-mono text-xs text-ink focus:border-brand-500 focus:bg-surface focus:outline-none"
                />
              </div>

              {profileError && (
                <p className="rounded-xl border border-danger-400/40 bg-danger-50 px-3 py-2 text-xs font-medium text-danger-700">
                  {profileError}
                </p>
              )}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
            <div className="text-xs">
              {profileSaved && (
                <span className="inline-flex items-center gap-1 font-semibold text-mint-700">
                  <Check className="h-3.5 w-3.5" />
                  Profile updated
                </span>
              )}
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
            >
              <Save className="h-3.5 w-3.5" />
              Save Profile
            </button>
          </div>
        </form>

        {/* Card 2: Change Password */}
        <form
          onSubmit={handlePasswordSave}
          className="flex flex-col justify-between rounded-[20px] border border-line bg-surface p-6 shadow-card"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-1.5 text-sm font-bold text-ink">
                  <KeyRound className="h-4 w-4 text-hint" />
                  Change Password
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  Update your staff sign-in password (minimum 8 characters).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswords((v) => !v)}
                className="inline-flex items-center gap-1 rounded-full border border-line bg-canvas px-2.5 py-1 text-[11px] font-medium text-muted transition hover:bg-subtle hover:text-ink"
              >
                {showPasswords ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                {showPasswords ? 'Hide' : 'Show'}
              </button>
            </div>

            <div className="mt-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-ink">Current Password *</label>
                <input
                  required
                  type={showPasswords ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="mt-1 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-xs text-ink focus:border-brand-500 focus:bg-surface focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-ink">New Password *</label>
                <input
                  required
                  type={showPasswords ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="mt-1 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-xs text-ink focus:border-brand-500 focus:bg-surface focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-ink">Confirm New Password *</label>
                <input
                  required
                  type={showPasswords ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="mt-1 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-xs text-ink focus:border-brand-500 focus:bg-surface focus:outline-none"
                />
              </div>

              {passwordError && (
                <p className="rounded-xl border border-danger-400/40 bg-danger-50 px-3 py-2 text-xs font-medium text-danger-700">
                  {passwordError}
                </p>
              )}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
            <div className="text-xs">
              {passwordSaved && (
                <span className="inline-flex items-center gap-1 font-semibold text-mint-700">
                  <Check className="h-3.5 w-3.5" />
                  Password updated
                </span>
              )}
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Update Password
            </button>
          </div>
        </form>

        {/* Card 3: Editable Operational SLA Thresholds */}
        <form
          onSubmit={handleSlaSave}
          className="flex flex-col justify-between rounded-[20px] border border-line bg-surface p-6 shadow-card"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-1.5 text-sm font-bold text-ink">
                  <Sliders className="h-4 w-4 text-hint" />
                  Operational SLA &amp; Booking Limits
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  Customize booking queue alert windows and validation limits.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetOperationalSettings();
                  setSlaError(null);
                  setSlaSaved(true);
                  setTimeout(() => setSlaSaved(false), 2500);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-line bg-canvas px-2.5 py-1 text-[11px] font-medium text-muted transition hover:bg-subtle hover:text-ink"
              >
                <RotateCcw className="h-3 w-3" />
                Defaults
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3.5 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-line bg-canvas p-3">
                <label className="block font-medium text-muted">Admin SLA Alert (hours)</label>
                <input
                  type="number"
                  min={1}
                  max={168}
                  required
                  value={slaAlertHours}
                  onChange={(e) => setSlaAlertHours(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-bold tabular-nums text-ink focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="rounded-xl border border-line bg-canvas p-3">
                <label className="block font-medium text-muted">Pending Auto-Expiry (days)</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  required
                  value={pendingExpiryDays}
                  onChange={(e) => setPendingExpiryDays(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-bold tabular-nums text-ink focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="rounded-xl border border-line bg-canvas p-3">
                <label className="block font-medium text-muted">Min Rejection Reason (chars)</label>
                <input
                  type="number"
                  min={3}
                  max={200}
                  required
                  value={rejectionReasonMin}
                  onChange={(e) => setRejectionReasonMin(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-bold tabular-nums text-ink focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="rounded-xl border border-line bg-canvas p-3">
                <label className="block font-medium text-muted">Max Booking Lead (months)</label>
                <input
                  type="number"
                  min={1}
                  max={36}
                  required
                  value={bookingLeadMonthsMax}
                  onChange={(e) => setBookingLeadMonthsMax(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-bold tabular-nums text-ink focus:border-brand-500 focus:outline-none"
                />
              </div>
            </div>

            {slaError && (
              <p className="mt-3 rounded-xl border border-danger-400/40 bg-danger-50 px-3 py-2 text-xs font-medium text-danger-700">
                {slaError}
              </p>
            )}
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
            <div className="text-xs">
              {slaSaved && (
                <span className="inline-flex items-center gap-1 font-semibold text-mint-700">
                  <Check className="h-3.5 w-3.5" />
                  SLA settings saved
                </span>
              )}
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
            >
              <Save className="h-3.5 w-3.5" />
              Save Limits
            </button>
          </div>
        </form>

        {/* Card 4: Alert & Sync Preferences */}
        <div className="flex flex-col justify-between rounded-[20px] border border-line bg-surface p-6 shadow-card">
          <div>
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-ink">
              <Bell className="h-4 w-4 text-hint" />
              Notifications &amp; Sync Preferences
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Control automated admin alerts and live background synchronization.
            </p>

            <div className="mt-5 space-y-3">
              <SettingToggle
                label="Overdue Booking SLA Alerts"
                description={`Highlight and notify staff when pending requests pass ${operationalSettings.slaAlertHours}h.`}
                checked={operationalSettings.emailAlertsOnOverdue}
                onToggle={() =>
                  updateOperationalSettings({
                    emailAlertsOnOverdue: !operationalSettings.emailAlertsOnOverdue,
                  })
                }
              />

              <SettingToggle
                label="Flagged Review Moderation Alerts"
                description="Surface alerts when travelers flag a destination review for inspection."
                checked={operationalSettings.emailAlertsOnFlaggedReview}
                onToggle={() =>
                  updateOperationalSettings({
                    emailAlertsOnFlaggedReview: !operationalSettings.emailAlertsOnFlaggedReview,
                  })
                }
              />

              <SettingToggle
                label="Auto-Refresh on Window Focus"
                description="Automatically sync new mobile bookings and reviews when you return to this tab."
                checked={operationalSettings.autoRefreshOnFocus}
                onToggle={() =>
                  updateOperationalSettings({
                    autoRefreshOnFocus: !operationalSettings.autoRefreshOnFocus,
                  })
                }
              />
            </div>
          </div>
        </div>

        {/* Card 5: Workspace Maintenance */}
        <div className="rounded-[20px] border border-line bg-surface p-6 shadow-card lg:col-span-2">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <img
                src="/brand/nu-engobgn-logo.png"
                alt="Nu Engobgn — Explore Ethiopia"
                className="h-14 w-14 shrink-0 rounded-2xl object-cover shadow-sm"
              />
              <div>
                <h2 className="text-sm font-bold text-ink">Nu Engobgn Workspace</h2>
                <p className="mt-0.5 text-xs text-muted">
                  Restore initial Ethiopian destinations, providers, bookings, reviews, and audit logs.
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
