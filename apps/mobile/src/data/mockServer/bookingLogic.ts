import { ErrorCode, canTransition, type BookingActor, type BookingStatus } from '@nu/shared';
import { todayEat, addDays } from '../../lib/dates';
import type { BookingRow, Db } from './db';
import { conflict } from './errors';
import { notify } from './util';

const COPY: Record<BookingStatus, (name: string) => [string, string]> = {
  PENDING: (n) => [
    'Request received',
    `Your request for ${n} is pending review. Nothing is reserved yet and no payment is needed.`,
  ],
  CONFIRMED: (n) => ['Booking confirmed', `Your request for ${n} was confirmed.`],
  REJECTED: (n) => ['Request declined', `Your request for ${n} was declined.`],
  CANCELLED: (n) => ['Request cancelled', `Your request for ${n} was cancelled.`],
  EXPIRED: (n) => [
    'Request expired',
    `Your request for ${n} did not receive a decision in time. You can send a new request.`,
  ],
  COMPLETED: (n) => [
    'Booking completed',
    `Your booking for ${n} is complete. You can now leave a review of the destination.`,
  ],
};

/** The single place booking status changes (SRS 7.2). Writes history and a notification. */
export function applyTransition(
  db: Db,
  booking: BookingRow,
  to: BookingStatus,
  actor: BookingActor,
  now: Date,
  opts: { reason?: string | null; adminNote?: string | null; noteVisible?: boolean } = {},
): void {
  if (!canTransition(booking.status, to, actor)) {
    throw conflict(
      ErrorCode.BOOKING_INVALID_TRANSITION,
      'This request can no longer be changed that way.',
    );
  }
  booking.status = to;
  booking.version += 1;
  booking.history.push({ status: to, at: now.toISOString(), reason: opts.reason ?? null, actor });
  if (opts.adminNote !== undefined) {
    booking.adminNote = opts.adminNote;
    booking.adminNoteVisibleToUser = opts.noteVisible ?? true;
  }
  const [title, body] = COPY[to](booking.serviceSnapshot.name);
  notify(db, booking.userId, 'BOOKING_STATUS', title, body, { bookingId: booking.id }, now);
}

/** Simulates the scheduled jobs: expire stale PENDING (7 days) and complete past CONFIRMED (FR-BKG-11). */
export function sweep(db: Db, now: Date): void {
  const today = todayEat(now);
  for (const b of db.bookings) {
    if (b.status === 'PENDING' && new Date(b.expiresAt).getTime() < now.getTime())
      applyTransition(db, b, 'EXPIRED', 'SYSTEM', now);
    else if (b.status === 'CONFIRMED' && (b.endDate ?? b.startDate) < addDays(today, 0))
      applyTransition(db, b, 'COMPLETED', 'SYSTEM', now);
  }
}
