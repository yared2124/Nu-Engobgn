'use client';

import React, { useMemo, useState } from 'react';
import { BadgeCheck, Check, EyeOff, Flag, Search, ThumbsUp, Trash2 } from 'lucide-react';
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
      {/* Tabs + Search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex flex-wrap gap-1 rounded-full border border-line bg-surface p-1 shadow-card">
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'text-muted hover:bg-subtle hover:text-ink'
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
      <div className="overflow-hidden rounded-[20px] border border-line bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-subtle/45 text-[11px] font-semibold uppercase tracking-[0.06em] text-hint">
                <th className="px-4 py-3.5 text-left">Destination</th>
                <th className="px-4 py-3.5 text-left">Reviewer</th>
                <th className="px-4 py-3.5 text-center">Rating</th>
                <th className="px-4 py-3.5 text-left">Review</th>
                <th className="px-4 py-3.5 text-center">Reports</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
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
                    <tr key={r.id} className="transition-colors hover:bg-subtle/45">
                      <td className="px-4 py-3.5 align-middle">
                        <div className="flex items-center gap-3">
                          <img
                            src={r.destinationImage ?? 'https://picsum.photos/seed/dest/100/70'}
                            alt={r.destinationName}
                            className="h-9 w-12 shrink-0 rounded-lg border border-line object-cover"
                          />
                          <div className="font-semibold text-ink">{r.destinationName}</div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 align-middle">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-ink">{r.authorName}</span>
                          {r.verifiedStay && (
                            <span
                              title="Verified traveler (confirmed/completed booking)"
                              className="inline-flex items-center gap-0.5 rounded-full bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700"
                            >
                              <BadgeCheck className="h-3 w-3" />
                              Verified
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-muted">{r.authorEmail}</div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-center align-middle">
                        <div className="inline-flex justify-center">
                          <StarRating rating={r.rating} />
                        </div>
                      </td>
                      <td className="max-w-xs px-4 py-3.5 align-middle leading-relaxed text-ink">
                        <p>{r.comment ?? <span className="italic text-muted">No comment</span>}</p>
                        {(r.photos?.length ?? 0) > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {r.photos!.map((photoUrl, idx) => (
                              <a
                                key={`${photoUrl}-${idx}`}
                                href={photoUrl}
                                target="_blank"
                                rel="noreferrer"
                                title="View full review photo"
                              >
                                <img
                                  src={photoUrl}
                                  alt={`${r.authorName} photo ${idx + 1}`}
                                  className="h-10 w-14 rounded-lg border border-line object-cover transition hover:opacity-80"
                                />
                              </a>
                            ))}
                          </div>
                        )}
                        {(r.helpfulCount ?? 0) > 0 && (
                          <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-muted">
                            <ThumbsUp className="h-3 w-3 text-brand-500" />
                            <span className="tabular-nums">{r.helpfulCount} helpful</span>
                          </div>
                        )}
                        {r.moderationReason && (
                          <div className="mt-1 text-[11px] text-accent-700">
                            Moderation note: {r.moderationReason}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-center align-middle">
                        {openReports.length > 0 ? (
                          <div className="inline-flex flex-col items-center gap-1">
                            <Pill variant="red">
                              <Flag className="h-3 w-3" />
                              {openReports.length} open
                            </Pill>
                            <div className="max-w-[140px] truncate text-[11px] text-muted">
                              {openReports[0]?.reason}
                            </div>
                          </div>
                        ) : (
                          <span className="tabular-nums text-hint">0</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-center align-middle">
                        <ReviewStatusBadge status={r.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right align-middle">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {r.status !== 'PUBLISHED' && (
                            <button
                              type="button"
                              onClick={() => moderateReview(r.id, 'PUBLISHED')}
                              className="inline-flex items-center gap-1 rounded-full bg-brand-500 px-3 py-1.5 font-semibold text-white transition hover:bg-brand-700"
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
                              className="inline-flex items-center gap-1 rounded-full border border-accent-300/60 bg-accent-50 px-3 py-1.5 font-semibold text-accent-700 transition hover:bg-accent-50/80"
                            >
                              <EyeOff className="h-3.5 w-3.5" />
                              Hide
                            </button>
                          )}
                          {openReports.length > 0 && (
                            <button
                              type="button"
                              onClick={() => dismissReviewReports(r.id)}
                              className="rounded-full border border-line bg-surface px-3 py-1.5 font-semibold text-ink transition hover:bg-subtle"
                            >
                              Dismiss
                            </button>
                          )}
                          {r.status !== 'REMOVED' && (
                            <button
                              type="button"
                              onClick={() =>
                                moderateReview(r.id, 'REMOVED', 'Removed for policy violation.')
                              }
                              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-danger-400/40 bg-danger-50 text-danger-700 transition hover:opacity-90"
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
