'use client';

import React, { useMemo, useState } from 'react';
import { Check, EyeOff, Flag, Info, Search, Trash2 } from 'lucide-react';
import type { ReviewStatus } from '@nu/shared';
import { Modal } from '@/components/Modal';
import { StarRating } from '@/components/StarRating';
import { Pill, ReviewStatusBadge } from '@/components/StatusBadge';
import { useAdminStore } from '@/data/adminStore';
import type { AdminReview } from '@/types/admin';

type ReviewTab = 'ALL' | ReviewStatus | 'FLAGGED';

const TABS: { key: ReviewTab; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'PUBLISHED', label: 'Published' },
  { key: 'HIDDEN', label: 'Hidden' },
  { key: 'REMOVED', label: 'Removed' },
  { key: 'FLAGGED', label: 'Flagged' },
];

export default function ReviewsPage() {
  const { state, moderateReview, dismissReviewReports } = useAdminStore();
  const [tab, setTab] = useState<ReviewTab>('PENDING');
  const [query, setQuery] = useState('');
  const [hideTarget, setHideTarget] = useState<AdminReview | null>(null);
  const [reason, setReason] = useState('');

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      ALL: state.reviews.length,
      FLAGGED: state.reviews.filter((r) => r.reports.some((rep) => rep.status === 'OPEN')).length,
    };
    for (const s of ['PENDING', 'PUBLISHED', 'HIDDEN', 'REMOVED'] as ReviewStatus[]) {
      map[s] = state.reviews.filter((r) => r.status === s).length;
    }
    return map;
  }, [state.reviews]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.reviews.filter((r) => {
      if (tab === 'FLAGGED') {
        if (!r.reports.some((rep) => rep.status === 'OPEN')) return false;
      } else if (tab !== 'ALL' && r.status !== tab) {
        return false;
      }
      if (
        q &&
        !r.destinationName.toLowerCase().includes(q) &&
        !r.authorName.toLowerCase().includes(q) &&
        !(r.comment ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.reviews, tab, query]);

  const handleHideSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hideTarget) return;
    moderateReview(hideTarget.id, 'HIDDEN', reason.trim() || 'Hidden by moderator.');
    setHideTarget(null);
    setReason('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-ink">Review Moderation Queue</h1>
          <p className="mt-0.5 text-sm text-muted">
            Publishing or hiding a review immediately recalculates destination avgRating and reviewCount.
          </p>
        </div>
      </div>

      {/* Policy Banner */}
      <div className="flex items-start gap-2.5 rounded-xl border border-navy-300/40 bg-navy-50/70 px-4 py-3 text-xs text-navy-700">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Only <strong>PUBLISHED</strong> reviews contribute to public destination ratings. Flagged reviews show traveler report reasons below.
        </span>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex flex-wrap gap-1 rounded-xl border border-line bg-surface p-1 shadow-card">
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active ? 'bg-navy-700 text-white' : 'text-muted hover:bg-subtle hover:text-ink'
                }`}
              >
                {t.label} ({counts[t.key] ?? 0})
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
            placeholder="Search destination, author, text..."
            className="w-full rounded-lg border border-line bg-surface py-2 pl-9 pr-3 text-xs text-ink focus:border-brand-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Reviews Table */}
      <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-canvas text-[11px] font-semibold uppercase tracking-wide text-muted">
                <th className="px-4 py-3">Destination</th>
                <th className="px-4 py-3">Reviewer</th>
                <th className="px-4 py-3">Rating</th>
                <th className="px-4 py-3">Review</th>
                <th className="px-4 py-3">Reports</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-muted">
                    No reviews in this queue.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => {
                  const openReports = r.reports.filter((rep) => rep.status === 'OPEN');
                  return (
                    <tr key={r.id} className="align-top hover:bg-canvas">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={r.destinationImage ?? 'https://picsum.photos/seed/dest/100/70'}
                            alt={r.destinationName}
                            className="h-9 w-12 shrink-0 rounded-md border border-line object-cover"
                          />
                          <div className="font-semibold text-ink">{r.destinationName}</div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-ink">{r.authorName}</div>
                        <div className="text-[11px] text-muted">{r.authorEmail}</div>
                      </td>
                      <td className="px-4 py-3">
                        <StarRating rating={r.rating} />
                      </td>
                      <td className="max-w-xs px-4 py-3 text-ink">
                        <p>{r.comment ?? <span className="italic text-muted">No comment</span>}</p>
                        {r.moderationReason && (
                          <div className="mt-1 text-[11px] text-accent-700">
                            Moderation note: {r.moderationReason}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {openReports.length > 0 ? (
                          <div className="space-y-1">
                            <Pill variant="red">
                              <Flag className="h-3 w-3" />
                              {openReports.length} open
                            </Pill>
                            <div className="text-[11px] text-muted">
                              {openReports[0]?.reason}
                            </div>
                          </div>
                        ) : (
                          <span className="text-hint">0</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <ReviewStatusBadge status={r.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {r.status !== 'PUBLISHED' && (
                            <button
                              type="button"
                              onClick={() => moderateReview(r.id, 'PUBLISHED')}
                              className="inline-flex items-center gap-1 rounded-md bg-brand-500 px-2.5 py-1.5 font-semibold text-white hover:bg-brand-700"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Publish
                            </button>
                          )}
                          {r.status !== 'HIDDEN' && (
                            <button
                              type="button"
                              onClick={() => {
                                setHideTarget(r);
                                setReason('');
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-accent-300 bg-accent-50 px-2.5 py-1.5 font-semibold text-accent-700 hover:bg-accent-50/80"
                            >
                              <EyeOff className="h-3.5 w-3.5" />
                              Hide
                            </button>
                          )}
                          {openReports.length > 0 && (
                            <button
                              type="button"
                              onClick={() => dismissReviewReports(r.id)}
                              className="rounded-md border border-line bg-surface px-2.5 py-1.5 font-semibold text-ink hover:bg-subtle"
                            >
                              Dismiss Flags
                            </button>
                          )}
                          {r.status !== 'REMOVED' && (
                            <button
                              type="button"
                              onClick={() =>
                                moderateReview(r.id, 'REMOVED', 'Removed for policy violation.')
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-danger-400/40 bg-danger-50 px-2 py-1.5 font-semibold text-danger-700"
                              title="Remove review"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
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

      {/* Hide Reason Modal */}
      <Modal
        open={Boolean(hideTarget)}
        title="Hide Review"
        subtitle={hideTarget ? `By ${hideTarget.authorName} on ${hideTarget.destinationName}` : ''}
        onClose={() => setHideTarget(null)}
      >
        {hideTarget && (
          <form onSubmit={handleHideSubmit} className="space-y-4 text-xs">
            <div>
              <label className="font-semibold text-ink">Moderation Reason</label>
              <textarea
                rows={3}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Promotional spam or off-topic solicitation."
                className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-ink focus:border-brand-500 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setHideTarget(null)}
                className="rounded-lg border border-line px-4 py-2 font-semibold text-muted hover:bg-subtle"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-accent-700 px-4 py-2 font-semibold text-white hover:opacity-90"
              >
                Hide Review
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

