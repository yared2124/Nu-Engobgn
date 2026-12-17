'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Check, Clock, Download, Eye, Info, Search, X } from 'lucide-react';
import { canTransition, type BookingStatus } from '@nu/shared';
import { Modal } from '@/components/Modal';
import { BookingStatusBadge } from '@/components/StatusBadge';
import { bookingAgeHours, formatEtb, isBookingOverdue, toCsv } from '@/data/adminLogic';
import { useAdminStore } from '@/data/adminStore';
import type { AdminBooking } from '@/types/admin';

const STATUS_TABS: ('ALL' | BookingStatus)[] = [
  'ALL',
  'PENDING',
  'CONFIRMED',
  'REJECTED',
  'EXPIRED',
  'CANCELLED',
  'COMPLETED',
];

export default function BookingsPage() {
  const { state, operationalSettings, decideBooking } = useAdminStore();
  const [statusTab, setStatusTab] = useState<'ALL' | BookingStatus>('PENDING');
  const [query, setQuery] = useState('');
  const [detailBooking, setDetailBooking] = useState<AdminBooking | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<AdminBooking | null>(null);
  const [rejectTarget, setRejectTarget] = useState<AdminBooking | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [shareWithUser, setShareWithUser] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const focusId = new URLSearchParams(window.location.search).get('focus');
    if (!focusId) return;
    const found = state.bookings.find((b) => b.id === focusId);
    if (found) {
      setStatusTab(found.status);
      setDetailBooking(found);
    }
  }, [state.bookings]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { ALL: state.bookings.length };
    for (const s of STATUS_TABS) {
      if (s !== 'ALL') map[s] = state.bookings.filter((b) => b.status === s).length;
    }
    return map;
  }, [state.bookings]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = state.bookings.filter((b) => {
      if (statusTab !== 'ALL' && b.status !== statusTab) return false;
      if (
        q &&
        !b.code.toLowerCase().includes(q) &&
        !b.userName.toLowerCase().includes(q) &&
        !b.serviceName.toLowerCase().includes(q) &&
        !b.providerName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    // Oldest pending first for PENDING queue; newest first otherwise
    return [...list].sort((a, b) => {
      if (a.status === 'PENDING' && b.status !== 'PENDING') return -1;
      if (b.status === 'PENDING' && a.status !== 'PENDING') return 1;
      if (a.status === 'PENDING' && b.status === 'PENDING') {
        return a.createdAt.localeCompare(b.createdAt);
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [state.bookings, statusTab, query]);

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmTarget) return;
    decideBooking(confirmTarget.id, 'CONFIRMED', {
      adminNote: adminNote.trim() || 'Booking confirmed with service provider.',
      shareWithUser,
    });
    setConfirmTarget(null);
    setAdminNote('');
  };

  const handleReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setFormError(null);
    if (rejectReason.trim().length < operationalSettings.rejectionReasonMin) {
      setFormError(`Reason must be at least ${operationalSettings.rejectionReasonMin} characters.`);
      return;
    }
    try {
      decideBooking(rejectTarget.id, 'REJECTED', {
        reason: rejectReason,
        shareWithUser,
      });
      setRejectTarget(null);
      setRejectReason('');
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : `Reason must be at least ${operationalSettings.rejectionReasonMin} characters.`,
      );
    }
  };

  const handleExportCsv = () => {
    const csv = toCsv(
      ['Code', 'User', 'Phone', 'Service', 'Provider', 'Start', 'End', 'Guests', 'Status'],
      filtered.map((b) => [
        b.code,
        b.userName,
        b.contactPhone,
        b.serviceName,
        b.providerName,
        b.startDate,
        b.endDate ?? '',
        b.guestCount,
        b.status,
      ]),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nu-engobgn-bookings.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Actions */}
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink transition hover:bg-subtle"
        >
          <Download className="h-3.5 w-3.5 text-muted" />
          Export CSV
        </button>
      </div>

      {/* SLA Notice */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-amberBrand-300/50 bg-amberBrand-50 px-4 py-3 text-xs text-amberBrand-800">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          <strong>Oldest pending requests appear first.</strong> Pending requests expire
          automatically after {operationalSettings.pendingExpiryDays} days; SLA alerts highlight
          requests waiting more than {operationalSettings.slaAlertHours} hours. No online payment is
          collected.
        </span>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex flex-wrap gap-1 rounded-full border border-line bg-surface p-1 shadow-card">
          {STATUS_TABS.map((s) => {
            const active = statusTab === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStatusTab(s)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'text-muted hover:bg-subtle hover:text-ink'
                }`}
              >
                {s === 'ALL' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase()} ({counts[s] ?? 0})
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-hint" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search BK code, traveler, service..."
            className="w-full rounded-lg border border-line bg-surface py-2 pl-9 pr-3 text-xs text-ink focus:border-brand-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Queue Table */}
      <div className="overflow-hidden rounded-[20px] border border-line bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-subtle/45 text-[11px] font-semibold uppercase tracking-[0.06em] text-hint">
                <th className="px-4 py-3.5 text-left">Booking ID</th>
                <th className="px-4 py-3.5 text-left">Traveler</th>
                <th className="px-4 py-3.5 text-left">Service</th>
                <th className="px-4 py-3.5 text-center">Dates</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-center">Guests</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-muted">
                    No booking requests in this status.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => {
                  const overdue =
                    operationalSettings.emailAlertsOnOverdue &&
                    isBookingOverdue(b, new Date(), operationalSettings.slaAlertHours);
                  const canConfirm = canTransition(b.status, 'CONFIRMED', 'ADMIN');
                  const canReject = canTransition(b.status, 'REJECTED', 'ADMIN');
                  return (
                    <tr key={b.id} className="transition-colors hover:bg-subtle/45">
                      <td className="whitespace-nowrap px-4 py-3.5 align-middle">
                        <div className="font-mono font-bold tabular-nums text-ink">{b.code}</div>
                        {b.status === 'PENDING' && (
                          <div
                            className={`mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium tabular-nums ${
                              overdue ? 'text-accent-700' : 'text-muted'
                            }`}
                          >
                            <Clock className="h-3 w-3 shrink-0" />
                            {Math.round(bookingAgeHours(b))}h {overdue ? '(SLA)' : 'ago'}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 align-middle">
                        <div className="font-semibold text-ink">{b.userName}</div>
                        <div className="mt-0.5 font-mono text-[11px] tabular-nums text-muted">
                          {b.contactPhone}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-middle">
                        <div className="font-semibold text-ink">{b.serviceName}</div>
                        <div className="mt-0.5 text-[11px] tabular-nums text-muted">
                          {b.providerName} • {formatEtb(b.priceFromEtb)}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-center align-middle font-mono text-[11px] tabular-nums text-ink">
                        <div>{b.startDate}</div>
                        {b.endDate && <div className="text-hint">→ {b.endDate}</div>}
                      </td>
                      <td className="px-4 py-3.5 text-center align-middle">
                        <BookingStatusBadge status={b.status} />
                      </td>
                      <td className="px-4 py-3.5 text-center align-middle font-semibold tabular-nums text-ink">
                        {b.guestCount}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right align-middle">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {canConfirm && (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmTarget(b);
                                setAdminNote('');
                                setShareWithUser(true);
                              }}
                              className="inline-flex items-center gap-1 rounded-full bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Confirm
                            </button>
                          )}
                          {canReject && (
                            <button
                              type="button"
                              onClick={() => {
                                setRejectTarget(b);
                                setRejectReason('');
                                setShareWithUser(true);
                                setFormError(null);
                              }}
                              className="inline-flex items-center gap-1 rounded-full bg-danger-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90"
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDetailBooking(b)}
                            className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-subtle"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirm Modal */}
      <Modal
        open={Boolean(confirmTarget)}
        title={`Confirm Request ${confirmTarget?.code ?? ''}`}
        subtitle={confirmTarget ? `${confirmTarget.serviceName} • ${confirmTarget.userName}` : ''}
        onClose={() => setConfirmTarget(null)}
      >
        {confirmTarget && (
          <form onSubmit={handleConfirm} className="space-y-4 text-xs">
            <div>
              <label className="font-semibold text-ink">
                Arrival / Meeting Instructions (Admin Note)
              </label>
              <textarea
                rows={3}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="e.g. Confirmed with lodge reception. Payment arranged directly on arrival."
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
              />
            </div>
            <label className="flex items-center gap-2 text-ink">
              <input
                type="checkbox"
                checked={shareWithUser}
                onChange={(e) => setShareWithUser(e.target.checked)}
                className="rounded border-line text-brand-500 focus:ring-brand-500"
              />
              Share admin note with traveler
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="rounded-lg border border-line px-4 py-2 font-semibold text-muted hover:bg-subtle"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-brand-500 px-4 py-2 font-semibold text-white hover:bg-brand-700"
              >
                Confirm Booking
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Reject Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        title={`Reject Request ${rejectTarget?.code ?? ''}`}
        subtitle={`Minimum ${operationalSettings.rejectionReasonMin} characters required.`}
        onClose={() => setRejectTarget(null)}
      >
        {rejectTarget && (
          <form onSubmit={handleReject} className="space-y-4 text-xs">
            <div>
              <label className="font-semibold text-ink">Rejection Reason *</label>
              <textarea
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Explain clearly why the provider could not accommodate these dates..."
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
              />
              {formError && <p className="mt-1 font-medium text-danger-700">{formError}</p>}
            </div>
            <label className="flex items-center gap-2 text-ink">
              <input
                type="checkbox"
                checked={shareWithUser}
                onChange={(e) => setShareWithUser(e.target.checked)}
                className="rounded border-line text-brand-500"
              />
              Show rejection reason to traveler
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-lg border border-line px-4 py-2 font-semibold text-muted hover:bg-subtle"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-danger-700 px-4 py-2 font-semibold text-white hover:opacity-90"
              >
                Reject Request
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Booking Detail & History Modal */}
      <Modal
        open={Boolean(detailBooking)}
        title={detailBooking ? `Booking ${detailBooking.code}` : ''}
        subtitle={
          detailBooking ? `${detailBooking.serviceName} (${detailBooking.providerName})` : ''
        }
        onClose={() => setDetailBooking(null)}
        maxWidth="max-w-xl"
      >
        {detailBooking && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-line bg-canvas p-3">
              <div>
                <div className="font-semibold text-ink">{detailBooking.userName}</div>
                <div className="text-muted">
                  {detailBooking.userEmail} • {detailBooking.contactPhone}
                </div>
              </div>
              <BookingStatusBadge status={detailBooking.status} />
            </div>

            {detailBooking.userNote && (
              <div className="rounded-lg border border-line p-3">
                <div className="font-semibold text-ink">Traveler Note</div>
                <p className="mt-1 text-muted">{detailBooking.userNote}</p>
              </div>
            )}

            {detailBooking.adminNote && (
              <div className="rounded-lg border border-navy-300/40 bg-navy-50/50 p-3">
                <div className="font-semibold text-navy-700">
                  Admin Note (
                  {detailBooking.adminNoteVisibleToUser ? 'Visible to user' : 'Internal only'})
                </div>
                <p className="mt-1 text-ink">{detailBooking.adminNote}</p>
              </div>
            )}

            <div>
              <h3 className="mb-2 font-bold text-ink">Status History</h3>
              <div className="space-y-2">
                {detailBooking.history.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-line px-3 py-2"
                  >
                    <div>
                      <div className="font-semibold text-ink">
                        {h.fromStatus ? `${h.fromStatus} → ${h.toStatus}` : h.toStatus}
                      </div>
                      <div className="text-[11px] text-muted">
                        By {h.actorName} ({h.actor}){h.reason ? ` — ${h.reason}` : ''}
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-hint">
                      {new Date(h.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {canTransition(detailBooking.status, 'CANCELLED', 'ADMIN') && (
              <div className="flex justify-end border-t border-line pt-3">
                <button
                  type="button"
                  onClick={() => {
                    decideBooking(detailBooking.id, 'CANCELLED', {
                      reason: 'Cancelled by administrator.',
                    });
                    setDetailBooking(null);
                  }}
                  className="rounded-lg border border-danger-400/50 bg-danger-50 px-3.5 py-2 font-semibold text-danger-700 hover:opacity-90"
                >
                  Admin Cancel Booking
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
